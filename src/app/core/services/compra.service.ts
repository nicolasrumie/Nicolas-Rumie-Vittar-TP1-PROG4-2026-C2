/**
 * ============================================================================
 * Servicio de Gestión de Compras y Reserva (CompraService) - Capa de Servicio
 * ============================================================================
 *
 * Propósito:
 * Coordinar el flujo completo de compra multicanal de Lumina Cine:
 * 1. Selección de Función y Película (Cartelera / Ver Funciones).
 * 2. Selección de Butacas e inspección de asientos ocupados en tiempo real (ComprarComponent).
 * 3. Incorporación de ítems del Candy Bar (CandyBarComponent).
 * 4. Consolidación de Subtotales y Puntos de Fidelidad (1 ARS = 1 Punto según RN-08).
 * 5. Modal de Confirmación de Compra y Ejecución de Transacción ACID.
 * 6. Actualización instantánea de Butacas Reservadas (Asientos cambian a rojo ocupado).
 */

import { Injectable, inject, signal, computed } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import { CompraRepository } from '../repositories/compra.repository';
import { FuncionRepository, FuncionItem } from '../repositories/funcion.repository';
import { CuponRepository, CuponBeneficio } from '../repositories/cupon.repository';
import { UsuarioRepository } from '../repositories/usuario.repository';
import { CreditoInvitadoRepository } from '../repositories/credito-invitado.repository';
import { ListaEsperaRepository } from '../repositories/lista-espera.repository';
import { PeliculaService, PeliculaCompleta } from './pelicula.service';
import { AuthService } from './auth.service';
import { CandyService } from './candy.service';
import { SupabaseService } from './supabase.service';

export interface SeatSelection {
  id: string;
  codigo: string; // Ej: "A1", "J10", "R15"
  fila: string;
  numero: number;
  tipo: 'estandar' | 'accesible' | 'vip';
  precio: number;
}

export interface ResumenCompra {
  compraId: string;
  codigoQr: string;
  peliculaTitulo: string;
  salaNombre: string;
  fechaHora: string;
  formato: string;
  idioma: string;
  butacasCodigos: string[];
  montoEntradas: number;
  itemsCandyCount: number;
  montoCandy: number;
  subtotalSinDescuento: number;
  montoDescuentoCupon: number;
  montoDescuentoPuntos: number;
  montoDescuentoCreditoInvitado?: number;
  cuponCodigo?: string;
  puntosUsados: number;
  montoTotal: number;
  puntosAcreditados: number;
  esInvitado: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class CompraService {
  private readonly supabaseService = inject(SupabaseService);
  private readonly compraRepository = inject(CompraRepository);
  private readonly funcionRepository = inject(FuncionRepository);
  private readonly cuponRepository = inject(CuponRepository);
  private readonly usuarioRepository = inject(UsuarioRepository);
  private readonly creditoInvitadoRepo = inject(CreditoInvitadoRepository);
  private readonly listaEsperaRepo = inject(ListaEsperaRepository);
  private readonly peliculaService = inject(PeliculaService);
  private readonly authService = inject(AuthService);
  private readonly candyService = inject(CandyService);

  /**
   * Identificador único de sesión por pestaña / ventana de navegador (Session Storage).
   * Permite distinguir múltiples clientes concurrentes en la misma máquina.
   */
  readonly clientSessionId: string = typeof window !== 'undefined' && window.sessionStorage
    ? (() => {
        let id = window.sessionStorage.getItem('lumina_client_session_id');
        if (!id) {
          id = 'session_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
          window.sessionStorage.setItem('lumina_client_session_id', id);
        }
        return id;
      })()
    : 'session_' + Math.random().toString(36).substring(2, 9);

  // Canal Realtime de Supabase (Presence + Broadcast + Postgres Changes)
  private realtimeChannel: RealtimeChannel | null = null;
  private canalFuncionId: string | null = null;

  // Butacas bloqueadas temporalmente por otros usuarios en tiempo real (RF-07 / RN-11)
  readonly butacasBloqueadasPorOtros = signal<Set<string>>(new Set());

  // Butacas ocupadas confirmadas en tiempo real vía postgres_changes
  readonly butacasOcupadasRealtime = signal<Set<string>>(new Set());

  constructor() {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const keysAEliminar: string[] = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const key = window.localStorage.key(i);
          if (
            key &&
            !key.endsWith('_db') &&
            !key.endsWith('_local') &&
            !key.endsWith('_canceladas') &&
            !key.startsWith('lumina_user_rol_admin_') &&
            (key.startsWith('lumina_mock_') ||
              key.includes('reserva_temp') ||
              key.includes('butaca_temp') ||
              key.includes('orden_temp'))
          ) {
            keysAEliminar.push(key);
          }
        }
        for (const k of keysAEliminar) {
          window.localStorage.removeItem(k);
        }
      } catch (e) {
        // Ignorar si el navegador restringe acceso a localStorage
      }
    }
  }

  // Estados Reactivos de la Sesión de Compra
  readonly funcionActiva = signal<FuncionItem | null>(null);
  readonly peliculaActiva = signal<PeliculaCompleta | null>(null);
  readonly butacasSeleccionadas = signal<SeatSelection[]>([]);

  // Estados de Descuentos y Canje de Puntos
  readonly cuponAplicado = signal<{ id?: string; codigo: string; descripcion: string; porcentajeDescuento: number } | null>(null);
  readonly cuponMensaje = signal<{ tipo: 'exito' | 'error'; texto: string } | null>(null);
  readonly puntosUsados = signal<number>(0);

  // Modales de Confirmación y Éxito
  readonly medioPagoSeleccionado = signal<'tarjeta' | 'billetera'>('tarjeta');
  readonly modalConfirmacionAbierto = signal<boolean>(false);
  readonly resumenCompraExitosa = signal<ResumenCompra | null>(null);
  readonly procesandoPago = signal<boolean>(false);

  // COMPUTED PROPERTIES
  readonly subtotalButacasArs = computed(() => {
    return this.butacasSeleccionadas().reduce((sum, s) => sum + s.precio, 0);
  });

  readonly subtotalCandyArs = computed(() => {
    return this.candyService.totalCarritoArs();
  });

  readonly subtotalSinDescuentoArs = computed(() => {
    return this.subtotalButacasArs() + this.subtotalCandyArs();
  });

  readonly montoDescuentoCupon = computed(() => {
    const cupon = this.cuponAplicado();
    if (!cupon) return 0;
    return Math.round(this.subtotalSinDescuentoArs() * (cupon.porcentajeDescuento / 100));
  });

  readonly maxPuntosCanjeables = computed(() => {
    const usr = this.authService.usuario();
    return usr?.puntosFidelidad || 0;
  });

  /**
   * Puntos totales requeridos por los ítems del Candy Bar canjeados por catálogo (RN-08 Corregido).
   */
  readonly totalPuntosCanjeados = computed(() => {
    return this.candyService.totalPuntosCanjeRequeridos();
  });

  /**
   * Valor monetario bonificado por los ítems canjeados mediante puntos del catálogo.
   */
  readonly montoDescuentoPuntos = computed(() => {
    return this.candyService.carrito()
      .filter((i) => i.esCanjePuntos)
      .reduce((sum, i) => sum + i.producto.precioArs * i.cantidad, 0);
  });

  /**
   * Crédito resguardado por cancelación de funciones para compradores invitados (RN-21.2).
   */
  readonly creditoInvitadoAplicado = signal<{
    id?: string;
    email: string;
    monto: number;
    motivo: string;
  } | null>(null);

  /**
   * Importe del crédito de invitado efectivamente aplicado a la orden (topeado al total restante).
   */
  readonly montoDescuentoCreditoInvitado = computed(() => {
    const cred = this.creditoInvitadoAplicado();
    if (!cred) return 0;
    const subtotalRestante = Math.max(0, this.subtotalSinDescuentoArs() - this.montoDescuentoCupon());
    return Math.min(cred.monto, subtotalRestante);
  });

  readonly totalDescuentoArs = computed(() => {
    return this.montoDescuentoCupon() + this.montoDescuentoCreditoInvitado();
  });

  readonly totalCompraArs = computed(() => {
    return Math.max(0, this.subtotalSinDescuentoArs() - this.totalDescuentoArs());
  });

  /**
   * Aplica un crédito pendiente por función cancelada para compradores invitados (RN-21.2).
   */
  aplicarCreditoInvitado(credito: { id?: string; email: string; monto: number; motivo: string }): void {
    this.creditoInvitadoAplicado.set(credito);
  }

  /**
   * Remueve el crédito de invitado previamente aplicado.
   */
  quitarCreditoInvitado(): void {
    this.creditoInvitadoAplicado.set(null);
  }

  readonly totalPuntosFidelidad = computed(() => {
    // RN-08: Cada $1 ARS abonado en efectivo/tarjeta genera 1 punto
    return Math.round(this.totalCompraArs());
  });

  /**
   * Valida y aplica un código de descuento/cupón.
   */
  /**
   * Valida y aplica un código de descuento/cupón cumpliendo con las reglas de negocio docentes:
   * 1. 'PRIMERACOMPRA': Valida que el usuario tenga 0 compras previas registradas.
   * 2. 'MAS50' / 'SENIOR50': Valida que el usuario tenga 50+ años (fechaNacimiento) o compra > $50.000 ARS.
   * 3. Cupones de catálogo leídos desde la tabla 'cupones' de Supabase DB.
   */
  async aplicarCupon(codigoIngresado: string): Promise<boolean> {
    const cod = (codigoIngresado || '').trim().toUpperCase();
    this.cuponMensaje.set(null);

    if (!cod) {
      this.cuponMensaje.set({ tipo: 'error', texto: 'Ingresá un código de descuento válido.' });
      return false;
    }

    const usr = this.authService.usuario();

    // 1. REGLA: Cupón de Primera Compra ('PRIMERACOMPRA' - 30% off)
    if (cod === 'PRIMERACOMPRA') {
      if (!usr) {
        this.cuponMensaje.set({
          tipo: 'error',
          texto: 'Debés iniciar sesión con tu cuenta para validar el cupón PRIMERACOMPRA.',
        });
        return false;
      }

      try {
        const { count, error } = await this.supabaseService.clientInstance
          .from('compras')
          .select('id', { count: 'exact', head: true })
          .eq('usuario_id', usr.id);

        if (!error && count && count > 0) {
          this.cuponMensaje.set({
            tipo: 'error',
            texto: 'El cupón PRIMERACOMPRA es exclusivo para nuevos clientes que realizan su primera compra.',
          });
          return false;
        }
      } catch (err) {
        console.warn('CompraService: Error al verificar historial de compras para PRIMERACOMPRA:', err);
      }

      this.cuponAplicado.set({
        codigo: 'PRIMERACOMPRA',
        descripcion: 'Descuento 30% de Bienvenida - Primera Compra',
        porcentajeDescuento: 30,
      });
      this.cuponMensaje.set({
        tipo: 'exito',
        texto: '¡Cupón PRIMERACOMPRA aplicado! 30% de descuento en tu primera compra en Lúmina Cine.',
      });
      return true;
    }

    // 2. REGLA: Cupón +50 Años o Compras Mayores a $50.000 ARS ('MAS50' o 'SENIOR50' - 25% off)
    if (cod === 'MAS50' || cod === 'SENIOR50') {
      let cumpleEdad = false;
      let edadCalculada = 0;

      if (usr?.fechaNacimiento) {
        const fn = new Date(usr.fechaNacimiento);
        if (!isNaN(fn.getTime())) {
          const hoy = new Date();
          edadCalculada = hoy.getFullYear() - fn.getFullYear();
          const m = hoy.getMonth() - fn.getMonth();
          if (m < 0 || (m === 0 && hoy.getDate() < fn.getDate())) {
            edadCalculada--;
          }
          cumpleEdad = edadCalculada >= 50;
        }
      }

      const montoActual = this.subtotalSinDescuentoArs();
      const cumpleMonto = montoActual >= 50000;

      if (!cumpleEdad && !cumpleMonto) {
        this.cuponMensaje.set({
          tipo: 'error',
          texto: `El cupón ${cod} requiere tener 50 años o más (según tu fecha de nacimiento) o un monto de compra superior a $50.000 ARS. Subtotal actual: $${montoActual.toLocaleString('es-AR')}.`,
        });
        return false;
      }

      const motivo = cumpleEdad ? `Beneficio Senior (${edadCalculada} años)` : `Beneficio Compra Mayor a $50.000 ARS ($${montoActual.toLocaleString('es-AR')})`;
      this.cuponAplicado.set({
        codigo: cod,
        descripcion: `Descuento 25% Especial: ${motivo}`,
        porcentajeDescuento: 25,
      });
      this.cuponMensaje.set({
        tipo: 'exito',
        texto: `¡Cupón ${cod} aplicado exitosamente! 25% de descuento (${motivo}).`,
      });
      return true;
    }

    // 3. Buscar en la base de datos Supabase cupones
    try {
      const cuponesDB = await this.cuponRepository.obtenerTodos();
      const encontradoDB = cuponesDB.find((c) => c.codigo.toUpperCase() === cod && c.activo);

      if (encontradoDB) {
        this.cuponAplicado.set({
          id: encontradoDB.id,
          codigo: encontradoDB.codigo,
          descripcion: encontradoDB.descripcion,
          porcentajeDescuento: encontradoDB.porcentajeDescuento,
        });
        this.cuponMensaje.set({
          tipo: 'exito',
          texto: `¡Cupón ${encontradoDB.codigo} aplicado! ${encontradoDB.porcentajeDescuento}% de descuento.`,
        });
        return true;
      }
    } catch (dbErr) {
      console.warn('CompraService: Error consultando cupones en Supabase DB:', dbErr);
    }

    // 4. Códigos predeterminados de la plataforma
    const codigosFijos: Record<string, { porcentaje: number; desc: string }> = {
      LUMINA10: { porcentaje: 10, desc: 'Descuento 10% en tu compra general' },
      ESTRENO20: { porcentaje: 20, desc: 'Descuento 20% Especial Estrenos' },
      VIP50: { porcentaje: 50, desc: 'Descuento 50% Especial VIP' },
      CANDY30: { porcentaje: 30, desc: 'Descuento 30% Combo Candy' },
      PROMO15: { porcentaje: 15, desc: 'Descuento 15% Promocional' },
      DESCUENTO25: { porcentaje: 25, desc: 'Descuento 25% Exclusivo' },
    };

    if (codigosFijos[cod]) {
      const info = codigosFijos[cod];
      this.cuponAplicado.set({
        codigo: cod,
        descripcion: info.desc,
        porcentajeDescuento: info.porcentaje,
      });
      this.cuponMensaje.set({
        tipo: 'exito',
        texto: `¡Cupón ${cod} aplicado exitosamente! Descuento del ${info.porcentaje}%.`,
      });
      return true;
    }

    this.cuponMensaje.set({
      tipo: 'error',
      texto: `El código "${cod}" no es válido o ha expirado.`,
    });
    return false;
  }

  /**
   * Remueve el cupón de descuento actualmente aplicado.
   */
  removerCupon(): void {
    this.cuponAplicado.set(null);
    this.cuponMensaje.set(null);
  }

  /**
   * Establece o actualiza la cantidad de puntos de fidelidad a canjear.
   */
  setPuntosUsados(puntos: number): void {
    const maxCanjeable = this.maxPuntosCanjeables();
    const puntosValidos = Math.max(0, Math.min(puntos, maxCanjeable));
    this.puntosUsados.set(puntosValidos);
  }

  /**
   * Carga la función seleccionada y su película asociada, reiniciando estados volátiles en tiempo real.
   */
  async iniciarSeleccionFuncion(funcionId: string): Promise<void> {
    this.butacasOcupadasRealtime.set(new Set());
    const funciones = await this.funcionRepository.obtenerFunciones();
    const fn = funciones.find((f) => f.id === funcionId);

    if (fn) {
      this.funcionActiva.set(fn);
      const pelis = this.peliculaService.peliculas();
      const peli = pelis.find((p) => p.id === fn.peliculaId);
      if (peli) this.peliculaActiva.set(peli);
    }
  }

  /**
   * Desaloja códigos de butacas del estado reactivo en tiempo real (útil tras cancelación de reserva).
   */
  desalojarButacas(codigos: string[]): void {
    if (!codigos || codigos.length === 0) return;
    const codigosNorm = new Set<string>();
    for (const c of codigos) {
      if (c && typeof c === 'string') {
        const tr = c.trim().toUpperCase();
        codigosNorm.add(tr);
        codigosNorm.add(tr.replace(/\s+/g, ''));
      }
    }

    this.butacasOcupadasRealtime.update((prev) => {
      const nuevo = new Set(prev);
      for (const item of Array.from(nuevo)) {
        const itemNorm = item.trim().toUpperCase();
        if (codigosNorm.has(itemNorm) || codigosNorm.has(itemNorm.replace(/\s+/g, ''))) {
          nuevo.delete(item);
        }
      }
      return nuevo;
    });

    for (const [sessId, seats] of this.sesionesBloqueos.entries()) {
      this.sesionesBloqueos.set(
        sessId,
        seats.filter((s) => !codigosNorm.has(s.trim().toUpperCase()))
      );
    }
    this.recalcularButacasBloqueadas();
  }

  /**
   * Obtiene la lista de butacas ya reservadas en la base de datos para la función activa.
   */
  async obtenerButacasReservadas(funcionId: string): Promise<string[]> {
    return await this.compraRepository.obtenerButacasReservadasPorFuncion(funcionId);
  }

  /**
   * Establece las butacas seleccionadas por el usuario.
   */
  setButacasSeleccionadas(asientos: SeatSelection[]): void {
    this.butacasSeleccionadas.set(asientos);
  }

  /**
   * Abre el Modal de Confirmación de Compra.
   */
  abrirModalConfirmacion(): void {
    if (this.butacasSeleccionadas().length === 0) return;
    this.modalConfirmacionAbierto.set(true);
  }

  /**
   * Cierra el Modal de Confirmación de Compra.
   */
  cerrarModalConfirmacion(): void {
    this.modalConfirmacionAbierto.set(false);
  }

  /**
   * Confirma y ejecuta la transacción de compra en Supabase DB.
   */
  async confirmarYProcesarCompra(): Promise<boolean> {
    this.procesandoPago.set(true);

    try {
      const fn = this.funcionActiva();
      const peli = this.peliculaActiva();
      const butacas = this.butacasSeleccionadas();
      const itemsCandy = this.candyService.carrito().map((c) => ({
        productoId: c.producto.id,
        cantidad: c.cantidad,
        precioUnitario: c.esCanjePuntos ? 0 : c.producto.precioArs,
      }));

      const usuario = this.authService.usuario();
      const perfilId = usuario?.id || null;
      const esInvitado = !this.authService.estaAutenticado();

      const totalArs = this.totalCompraArs();
      const ptsUsados = this.totalPuntosCanjeados();
      const puntosOtorgados = esInvitado ? 0 : this.totalPuntosFidelidad();
      const esBilletera = this.medioPagoSeleccionado() === 'billetera';

      // Validación estricta de puntos para canje por catálogo (RN-08)
      if (ptsUsados > 0 && usuario) {
        const saldoPuntos = usuario.puntosFidelidad ?? 0;
        if (saldoPuntos < ptsUsados) {
          console.warn('Puntos insuficientes para completar los canjes del catálogo');
          return false;
        }
      }

      // Si se selecciona pago con Billetera Virtual (saldo_credito), verificar saldo
      const saldoDisponible = usuario?.saldoCredito ?? usuario?.saldoBilletera ?? 0;
      if (esBilletera && totalArs > 0 && usuario) {
        if (saldoDisponible < totalArs) {
          console.warn('Saldo insuficiente en Billetera Virtual (saldo_credito)');
          return false;
        }
      }

      const nombreMedioPago = ptsUsados > 0 && totalArs === 0
        ? 'Puntos de Fidelidad (Canje Catálogo)'
        : esBilletera
        ? 'Billetera Virtual Lumina'
        : 'MercadoPago / Tarjeta';

      // Transacción en Supabase DB (compras, entradas, detalles_compra_candy, historial_puntos, perfiles)
      const res = await this.compraRepository.registrarCompra({
        perfilId,
        funcionId: fn?.id || 'fn-demo',
        salaId: fn?.salaId || null,
        butacas: butacas.map((b) => ({ codigo: b.codigo, precio: b.precio, tipo: b.tipo })),
        itemsCandy,
        montoTotal: totalArs,
        puntosOtorgados,
        puntosUsados: ptsUsados,
        medioPago: nombreMedioPago,
        emailInvitado: this.creditoInvitadoAplicado()?.email || undefined,
      });

      if (res.exito) {
        // Canjear y asentar crédito de invitado si fue aplicado (RN-21.2)
        const credInvitado = this.creditoInvitadoAplicado();
        if (credInvitado) {
          try {
            if (credInvitado.id) {
              await this.creditoInvitadoRepo.canjearCredito(credInvitado.id, res.compraId);
            } else {
              await this.creditoInvitadoRepo.canjearCreditosPorMonto(
                credInvitado.email,
                this.montoDescuentoCreditoInvitado(),
                res.compraId
              );
            }
          } catch (eCred) {
            console.warn('CompraService: Error al canjear crédito de invitado:', eCred);
          }
          this.creditoInvitadoAplicado.set(null);
        }

        // Descontar saldo de Billetera Virtual (saldo_credito) si corresponde
        if (esBilletera && totalArs > 0 && usuario) {
          const resSaldo = await this.usuarioRepository.descontarSaldo(usuario.id, saldoDisponible, totalArs);
          if (resSaldo.exito) {
            this.authService.usuario.update((prev) => 
              prev ? { ...prev, saldoCredito: resSaldo.nuevoSaldo, saldoBilletera: resSaldo.nuevoSaldo } : null
            );
          }
        }

        // Actualizar balance de puntos en la base de datos y en la sesión reactiva del usuario
        if (!esInvitado && usuario) {
          const puntosPrevios = usuario.puntosFidelidad ?? 0;
          const nuevosPuntos = Math.max(0, puntosPrevios - ptsUsados + puntosOtorgados);

          // 1. Persistir directamente en la tabla perfiles de Supabase DB
          await this.usuarioRepository.actualizarPuntosUsuario(usuario.id, nuevosPuntos);

          // 2. Registrar movimientos contables en historial_puntos
          if (puntosOtorgados > 0) {
            await this.usuarioRepository.registrarMovimientoPuntos(
              usuario.id,
              'acreditacion',
              puntosOtorgados,
              `Compra de Entradas (${butacas.length}) y Candy Bar`
            );
          }
          if (ptsUsados > 0) {
            await this.usuarioRepository.registrarMovimientoPuntos(
              usuario.id,
              'canje',
              ptsUsados,
              `Canje de Puntos en Compra de Entradas / Candy`
            );
          }

          // 3. Actualizar la sesión reactiva del usuario logueado
          this.authService.actualizarPuntosUsuarioLocal(nuevosPuntos);

          // 4. RN-20.4: Si el usuario tenía turno activo o inscripción en Lista de Espera, marcar como 'comprado'
          if (fn?.id) {
            try {
              await this.listaEsperaRepo.marcarComoComprado(fn.id, usuario.id);
            } catch (eEsp) {
              console.warn('CompraService: Error al actualizar estado en lista de espera:', eEsp);
            }
          }
        }

        // Generar Resumen de Compra Exitosa
        const resumen: ResumenCompra = {
          compraId: res.compraId || crypto.randomUUID(),
          codigoQr: res.codigoQr || `LUMINA-QR-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
          peliculaTitulo: peli?.titulo || fn?.peliculaTitulo || 'Película Lumina Cine',
          salaNombre: fn?.salaNombre || 'Sala de Proyección',
          fechaHora: fn?.fechaHora || new Date().toISOString(),
          formato: fn?.formato || '2D',
          idioma: fn?.idioma || 'subtitulada',
          butacasCodigos: butacas.map((b) => `${b.codigo} (${(b.tipo || 'estandar').toUpperCase()})`),
          montoEntradas: this.subtotalButacasArs(),
          itemsCandyCount: this.candyService.totalUnidadesCarrito(),
          montoCandy: this.subtotalCandyArs(),
          subtotalSinDescuento: this.subtotalSinDescuentoArs(),
          montoDescuentoCupon: this.montoDescuentoCupon(),
          montoDescuentoPuntos: this.montoDescuentoPuntos(),
          montoDescuentoCreditoInvitado: this.montoDescuentoCreditoInvitado(),
          cuponCodigo: this.cuponAplicado()?.codigo,
          puntosUsados: ptsUsados,
          montoTotal: totalArs,
          puntosAcreditados: puntosOtorgados,
          esInvitado,
        };

        this.resumenCompraExitosa.set(resumen);
        this.cerrarModalConfirmacion();

        // Limpiar estado del carrito, cupones y créditos
        this.candyService.vaciarCarrito();
        this.removerCupon();
        this.quitarCreditoInvitado();
        this.puntosUsados.set(0);

        return true;
      }

      return false;
    } catch (e) {
      console.error('CompraService: Error al procesar compra:', e);
      return false;
    } finally {
      this.procesandoPago.set(false);
    }
  }

  // Mapeo en memoria de sesiones activas concurrentes y sus butacas bloqueadas
  private readonly sesionesBloqueos = new Map<string, string[]>();

  private recalcularButacasBloqueadas(): void {
    const todos = new Set<string>();
    for (const [sessId, seats] of this.sesionesBloqueos.entries()) {
      if (sessId !== this.clientSessionId && Array.isArray(seats)) {
        for (const s of seats) {
          if (typeof s === 'string') todos.add(s);
        }
      }
    }
    this.butacasBloqueadasPorOtros.set(todos);
  }

  /**
   * Conecta al canal Realtime de Supabase para la función activa (Sincronización en vivo y Presence).
   * RN-07 / RF-07: Sincronización en tiempo real de butacas bloqueadas y ocupadas.
   */
  async conectarRealtimeSala(funcionId: string): Promise<void> {
    if (this.realtimeChannel && this.canalFuncionId === funcionId) {
      return;
    }

    if (this.realtimeChannel) {
      await this.liberarSeleccionYDesconectar();
    }

    this.canalFuncionId = funcionId;
    this.sesionesBloqueos.clear();
    this.butacasBloqueadasPorOtros.set(new Set());

    const nombreCanal = `sala_funcion_${funcionId}`;
    const channel = this.supabaseService.clientInstance.channel(nombreCanal, {
      config: {
        presence: { key: this.clientSessionId },
        broadcast: { self: false },
      },
    });

    const sincronizarPresenceState = () => {
      const state = channel.presenceState();
      const activas = new Set(Object.keys(state));

      // Limpiar sesiones que ya no figuran en presenceState
      for (const k of this.sesionesBloqueos.keys()) {
        if (!activas.has(k) && k !== this.clientSessionId) {
          this.sesionesBloqueos.delete(k);
        }
      }

      for (const [key, presences] of Object.entries(state)) {
        if (key !== this.clientSessionId && Array.isArray(presences) && presences.length > 0) {
          const ultimo = presences[presences.length - 1] as any;
          if (Array.isArray(ultimo?.selectedSeats)) {
            if (ultimo.selectedSeats.length > 0) {
              this.sesionesBloqueos.set(key, ultimo.selectedSeats);
            } else {
              this.sesionesBloqueos.delete(key);
            }
          }
        }
      }

      this.recalcularButacasBloqueadas();
    };

    // 1. Sincronización de Presence (bloqueos temporales en vivo de otros usuarios)
    channel.on('presence', { event: 'sync' }, () => {
      sincronizarPresenceState();
    });

    channel.on('presence', { event: 'join' }, () => {
      sincronizarPresenceState();
    });

    channel.on('presence', { event: 'leave' }, (event: any) => {
      if (event?.key && event.key !== this.clientSessionId) {
        this.sesionesBloqueos.delete(event.key);
      }
      sincronizarPresenceState();
    });

    // 2. Broadcast de selección en tiempo real (instantáneo con 0ms de delay)
    channel.on('broadcast', { event: 'seat_change' }, (event: any) => {
      const payload = event?.payload;
      if (payload && payload.sessionId && payload.sessionId !== this.clientSessionId) {
        if (Array.isArray(payload.selectedSeats) && payload.selectedSeats.length > 0) {
          this.sesionesBloqueos.set(payload.sessionId, payload.selectedSeats);
        } else {
          this.sesionesBloqueos.delete(payload.sessionId);
        }
        this.recalcularButacasBloqueadas();
      }
    });

    // 3. Postgres Changes en tiempo real (cuando se confirman o cancelan compras en DB)
    channel
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'entradas' },
        (payload: any) => {
          const row = payload?.new;
          if (row && (row.funcion_id === funcionId || !row.funcion_id)) {
            const cod = row.codigo_butaca || row.asiento_codigo;
            if (cod) {
              this.butacasOcupadasRealtime.update((prev) => new Set([...prev, cod]));
              for (const [sessId, seats] of this.sesionesBloqueos.entries()) {
                this.sesionesBloqueos.set(sessId, seats.filter((s) => s !== cod));
              }
              this.recalcularButacasBloqueadas();
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'entradas' },
        (payload: any) => {
          const row = payload?.old;
          const cod = row?.codigo_butaca || row?.asiento_codigo;
          if (cod) {
            this.butacasOcupadasRealtime.update((prev) => {
              const nuevo = new Set(prev);
              nuevo.delete(cod);
              return nuevo;
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'butacas' },
        (payload: any) => {
          if (payload.eventType === 'DELETE') {
            const row = payload?.old;
            const cod = row?.codigo || (row?.numero_fila && row?.numero_columna ? `${row.numero_fila}${row.numero_columna}` : null);
            if (cod) {
              this.butacasOcupadasRealtime.update((prev) => {
                const nuevo = new Set(prev);
                nuevo.delete(cod);
                return nuevo;
              });
            }
          } else {
            const row = payload?.new;
            if (row && (row.funcion_id === funcionId || !row.funcion_id)) {
              const cod = row.codigo || (row.numero_fila && row.numero_columna ? `${row.numero_fila}${row.numero_columna}` : null);
              if (cod) {
                if (row.estado === 'ocupada' || (row.reservada && row.estado !== 'libre')) {
                  this.butacasOcupadasRealtime.update((prev) => new Set([...prev, cod]));
                  for (const [sessId, seats] of this.sesionesBloqueos.entries()) {
                    this.sesionesBloqueos.set(sessId, seats.filter((s) => s !== cod));
                  }
                  this.recalcularButacasBloqueadas();
                } else {
                  // Butaca liberada (estado === 'libre' o reservada === false)
                  this.butacasOcupadasRealtime.update((prev) => {
                    const nuevo = new Set(prev);
                    nuevo.delete(cod);
                    return nuevo;
                  });
                }
              }
            }
          }
        }
      );

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        const seleccionActual = this.butacasSeleccionadas().map((b) => b.codigo);
        try {
          await channel.track({
            sessionId: this.clientSessionId,
            selectedSeats: seleccionActual,
          });
        } catch (e) {
          console.warn('Realtime: Error al trackear presencia inicial:', e);
        }
      }
    });

    this.realtimeChannel = channel;
  }

  /**
   * Comunica la selección activa en tiempo real a los demás clientes conectados.
   */
  async sincronizarSeleccionRealtime(asientosCodigos: string[]): Promise<void> {
    if (this.realtimeChannel) {
      try {
        await this.realtimeChannel.track({
          sessionId: this.clientSessionId,
          selectedSeats: asientosCodigos,
        });
        await this.realtimeChannel.send({
          type: 'broadcast',
          event: 'seat_change',
          payload: {
            sessionId: this.clientSessionId,
            selectedSeats: asientosCodigos,
          },
        });
      } catch (e) {
        console.warn('Realtime: Error al sincronizar selección:', e);
      }
    }
  }

  /**
   * Libera de forma inmediata las butacas seleccionadas no compradas y desconecta el canal.
   */
  async liberarSeleccionYDesconectar(): Promise<void> {
    if (this.realtimeChannel) {
      try {
        await this.realtimeChannel.send({
          type: 'broadcast',
          event: 'seat_change',
          payload: {
            sessionId: this.clientSessionId,
            selectedSeats: [],
          },
        });
        await this.realtimeChannel.track({
          sessionId: this.clientSessionId,
          selectedSeats: [],
        });
        this.realtimeChannel.untrack();
        this.supabaseService.clientInstance.removeChannel(this.realtimeChannel);
      } catch (e) {
        // Ignorar
      }
    }
    this.realtimeChannel = null;
    this.canalFuncionId = null;
    this.sesionesBloqueos.clear();
    this.butacasBloqueadasPorOtros.set(new Set());
    this.butacasSeleccionadas.set([]);
    this.puntosUsados.set(0);
    this.removerCupon();
  }

  /**
   * Desconecta del canal Realtime y libera los bloqueos temporales.
   */
  desconectarRealtimeSala(): void {
    if (this.realtimeChannel) {
      try {
        this.realtimeChannel.untrack();
        this.supabaseService.clientInstance.removeChannel(this.realtimeChannel);
      } catch (e) {
        // Ignorar
      }
      this.realtimeChannel = null;
      this.canalFuncionId = null;
      this.sesionesBloqueos.clear();
      this.butacasBloqueadasPorOtros.set(new Set());
    }
  }

  /**
   * Cierra el Modal de Éxito de Compra y resetea la sesión.
   */
  cerrarResumenExito(): void {
    this.desconectarRealtimeSala();
    this.resumenCompraExitosa.set(null);
    this.butacasSeleccionadas.set([]);
    this.funcionActiva.set(null);
    this.peliculaActiva.set(null);
    this.cuponAplicado.set(null);
    this.cuponMensaje.set(null);
    this.puntosUsados.set(0);
  }
}

