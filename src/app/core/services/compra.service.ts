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
import { CompraRepository } from '../repositories/compra.repository';
import { FuncionRepository, FuncionItem } from '../repositories/funcion.repository';
import { CuponRepository, CuponBeneficio } from '../repositories/cupon.repository';
import { UsuarioRepository } from '../repositories/usuario.repository';
import { PeliculaService, PeliculaCompleta } from './pelicula.service';
import { AuthService } from './auth.service';
import { CandyService } from './candy.service';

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
  private readonly compraRepository = inject(CompraRepository);
  private readonly funcionRepository = inject(FuncionRepository);
  private readonly cuponRepository = inject(CuponRepository);
  private readonly usuarioRepository = inject(UsuarioRepository);
  private readonly peliculaService = inject(PeliculaService);
  private readonly authService = inject(AuthService);
  private readonly candyService = inject(CandyService);

  constructor() {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const keysAEliminar: string[] = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const key = window.localStorage.key(i);
          if (
            key &&
            (key.startsWith('lumina_') ||
              key.includes('reserva') ||
              key.includes('butaca') ||
              key.includes('orden'))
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
    const maxPuntosUsuario = usr?.puntosFidelidad || 0;
    const montoPendiente = Math.max(0, this.subtotalSinDescuentoArs() - this.montoDescuentoCupon());
    return Math.min(maxPuntosUsuario, montoPendiente);
  });

  readonly montoDescuentoPuntos = computed(() => {
    const pts = this.puntosUsados();
    if (pts <= 0) return 0;
    const maxCanjeable = this.maxPuntosCanjeables();
    return Math.min(pts, maxCanjeable);
  });

  readonly totalDescuentoArs = computed(() => {
    return this.montoDescuentoCupon() + this.montoDescuentoPuntos();
  });

  readonly totalCompraArs = computed(() => {
    return Math.max(0, this.subtotalSinDescuentoArs() - this.totalDescuentoArs());
  });

  readonly totalPuntosFidelidad = computed(() => {
    // RN-08: Cada $1 ARS abonado en efectivo/tarjeta genera 1 punto
    return Math.round(this.totalCompraArs());
  });

  /**
   * Valida y aplica un código de descuento/cupón.
   */
  async aplicarCupon(codigoIngresado: string): Promise<boolean> {
    const cod = (codigoIngresado || '').trim().toUpperCase();
    this.cuponMensaje.set(null);

    if (!cod) {
      this.cuponMensaje.set({ tipo: 'error', texto: 'Ingresá un código de descuento válido.' });
      return false;
    }

    // 1. Buscar en la base de datos Supabase cupones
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

    // 2. Códigos predeterminados de la plataforma
    const codigosFijos: Record<string, { porcentaje: number; desc: string }> = {
      LUMINA10: { porcentaje: 10, desc: 'Descuento 10% en tu compra' },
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
   * Carga la función seleccionada y su película asociada.
   */
  async iniciarSeleccionFuncion(funcionId: string): Promise<void> {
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
        precioUnitario: c.producto.precioArs,
      }));

      const usuario = this.authService.usuario();
      const perfilId = usuario?.id || null;
      const esInvitado = !this.authService.estaAutenticado();

      const totalArs = this.totalCompraArs();
      const ptsUsados = this.puntosUsados();
      const puntosOtorgados = esInvitado ? 0 : this.totalPuntosFidelidad();
      const esBilletera = this.medioPagoSeleccionado() === 'billetera';

      // Si se selecciona pago con Billetera Virtual (saldo_credito), verificar saldo
      const saldoDisponible = usuario?.saldoCredito ?? usuario?.saldoBilletera ?? 0;
      if (esBilletera && totalArs > 0 && usuario) {
        if (saldoDisponible < totalArs) {
          console.warn('Saldo insuficiente en Billetera Virtual (saldo_credito)');
          return false;
        }
      }

      const nombreMedioPago = ptsUsados > 0 && totalArs === 0
        ? 'Puntos de Fidelidad'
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
      });

      if (res.exito) {
        // Descontar saldo de Billetera Virtual (saldo_credito) si corresponde
        if (esBilletera && totalArs > 0 && usuario) {
          const resSaldo = await this.usuarioRepository.descontarSaldo(usuario.id, saldoDisponible, totalArs);
          if (resSaldo.exito) {
            this.authService.usuario.update((prev) => 
              prev ? { ...prev, saldoCredito: resSaldo.nuevoSaldo, saldoBilletera: resSaldo.nuevoSaldo } : null
            );
          }
        }

        // Actualizar balance de puntos en la sesión reactiva del usuario logueado
        if (!esInvitado && usuario) {
          const nuevosPuntos = Math.max(0, (usuario.puntosFidelidad || 0) - ptsUsados + puntosOtorgados);
          this.authService.actualizarPuntosUsuarioLocal(nuevosPuntos);
          if (ptsUsados > 0) {
            await this.usuarioRepository.canjearPuntos(
              usuario.id,
              usuario.puntosFidelidad || 0,
              ptsUsados,
              `Canje en Compra de Entradas / Candy`
            );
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
          cuponCodigo: this.cuponAplicado()?.codigo,
          puntosUsados: ptsUsados,
          montoTotal: totalArs,
          puntosAcreditados: puntosOtorgados,
          esInvitado,
        };

        this.resumenCompraExitosa.set(resumen);
        this.cerrarModalConfirmacion();

        // Limpiar estado del carrito y cupones
        this.candyService.vaciarCarrito();
        this.removerCupon();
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

  /**
   * Cierra el Modal de Éxito de Compra y resetea la sesión.
   */
  cerrarResumenExito(): void {
    this.resumenCompraExitosa.set(null);
    this.butacasSeleccionadas.set([]);
    this.funcionActiva.set(null);
    this.peliculaActiva.set(null);
    this.cuponAplicado.set(null);
    this.cuponMensaje.set(null);
    this.puntosUsados.set(0);
  }
}

