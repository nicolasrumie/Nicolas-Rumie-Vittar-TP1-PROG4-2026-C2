/**
 * ============================================================================
 * Componente de Perfil y Billetera de Puntos (PerfilComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Desplegar la información del perfil del usuario autenticado, mostrando el estado
 * del programa de fidelidad (RN-08: puntos acumulados por consumos), saldo en ARS,
 * historial de canjes/acreditaciones y la tienda de beneficios canjeables por puntos
 * cargada dinámicamente desde la base de datos Supabase (sin arreglos hardcodeados).
 */

import { Component, inject, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { CompraService } from '../../../core/services/compra.service';
import { UsuarioRepository, HistorialPuntoItem } from '../../../core/repositories/usuario.repository';
import { CompraRepository, CompraUsuarioItem } from '../../../core/repositories/compra.repository';
import { PrecioArsPipe } from '../../../shared/pipes/precio-ars.pipe';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { PropuestaRepository } from '../../../core/repositories/propuesta.repository';
import { PropuestaPelicula } from '../../../core/models/propuesta.model';
import { ListaEsperaRepository } from '../../../core/repositories/lista-espera.repository';
import { InscripcionListaEspera } from '../../../core/models/lista-espera.model';
import { NotificacionService } from '../../../core/services/notificacion.service';
import * as QRCode from 'qrcode';
import { jsPDF } from 'jspdf';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PrecioArsPipe, HeaderComponent],
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.css',
})
export class PerfilComponent implements OnInit, OnDestroy {
  readonly authService = inject(AuthService);
  private readonly usuarioRepository = inject(UsuarioRepository);
  private readonly compraRepository = inject(CompraRepository);
  private readonly compraService = inject(CompraService);
  private readonly propuestaRepository = inject(PropuestaRepository);
  private readonly listaEsperaRepo = inject(ListaEsperaRepository);
  private readonly notificacionService = inject(NotificacionService);
  private readonly route = inject(ActivatedRoute);

  historialPuntos = signal<HistorialPuntoItem[]>([]);
  cargandoHistorial = signal<boolean>(false);
  limiteHistorialVisible = signal<number>(10);
  readonly incrementoHistorial = 5;

  readonly historialMostrado = computed(() => {
    return this.historialPuntos().slice(0, this.limiteHistorialVisible());
  });

  readonly tieneMasHistorial = computed(() => {
    return this.limiteHistorialVisible() < this.historialPuntos().length;
  });

  cargarMasHistorial(): void {
    this.limiteHistorialVisible.update((prev) => prev + this.incrementoHistorial);
  }

  mensajeOperacion = signal<{ tipo: 'exito' | 'error'; texto: string } | null>(null);

  // Estados de "Mis Compras y Entradas Adquiridas" (con filtro y paginación progresiva de a 4)
  pestanaPerfil = signal<'compras' | 'historial' | 'billetera' | 'propuestas' | 'espera'>('compras');

  // --- ESTADOS DE LISTA DE ESPERA DEL CLIENTE (RF-20 / RN-20.5) ---
  listasEsperaUsuario = signal<InscripcionListaEspera[]>([]);
  cargandoListasEspera = signal<boolean>(false);
  procesandoBajaEsperaId = signal<string | null>(null);
  relojActualMs = signal<number>(Date.now());
  private timerEsperaPerfilRef: ReturnType<typeof setInterval> | null = null;
  private tickSyncEsperaPerfil = 0;

  readonly conteoListasEsperaActivas = computed(() => {
    return this.listasEsperaUsuario().filter(
      (i) => i.estado === 'en_espera' || i.estado === 'notificado'
    ).length;
  });

  // --- ESTADOS Y FORMULARIO DE PROPUESTA DE PELÍCULAS (RF-18 / RN-18) ---
  propuestasUsuario = signal<PropuestaPelicula[]>([]);
  cargandoPropuestas = signal<boolean>(false);
  readonly propuestaPendiente = computed<PropuestaPelicula | null>(() => {
    return this.propuestasUsuario().find((p) => p.estado === 'pendiente') || null;
  });

  formularioPropuesta = signal<{ titulo: string; sinopsis: string; justificacion: string }>({
    titulo: '',
    sinopsis: '',
    justificacion: '',
  });
  enviandoPropuesta = signal<boolean>(false);
  errorPropuesta = signal<string | null>(null);
  exitoPropuesta = signal<string | null>(null);

  comprasUsuario = signal<CompraUsuarioItem[]>([]);
  filtroCompras = signal<'todas' | 'activas' | 'canceladas'>('todas');
  cargandoCompras = signal<boolean>(false);
  limiteComprasVisibles = signal<number>(4);
  readonly incrementoCompras = 4;

  readonly comprasFiltradas = computed(() => {
    const f = this.filtroCompras();
    const todas = this.comprasUsuario();
    if (f === 'activas') {
      return todas.filter((c) => c.estadoQr !== 'cancelada');
    }
    if (f === 'canceladas') {
      return todas.filter((c) => c.estadoQr === 'cancelada');
    }
    return todas;
  });

  readonly comprasMostradas = computed(() => {
    return this.comprasFiltradas().slice(0, this.limiteComprasVisibles());
  });

  readonly tieneMasCompras = computed(() => {
    return this.limiteComprasVisibles() < this.comprasFiltradas().length;
  });

  cambiarFiltroCompras(filtro: 'todas' | 'activas' | 'canceladas'): void {
    this.filtroCompras.set(filtro);
    this.limiteComprasVisibles.set(4);
  }

  cargarMasCompras(): void {
    this.limiteComprasVisibles.update((prev) => prev + this.incrementoCompras);
  }
  ticketModalActivo = signal<CompraUsuarioItem | null>(null);
  ticketQrDataUrl = signal<string>('');
  cancelandoCompraId = signal<string | null>(null);
  compraParaCancelar = signal<CompraUsuarioItem | null>(null);

  // Estados reactivos para la edición de la Ficha Personal y Médica (RF-02)
  editandoFicha = signal<boolean>(false);
  guardandoFicha = signal<boolean>(false);

  grupoSanguineoInput = signal<string>('0+');
  colorOjosInput = signal<string>('Castaño');
  diasVacacionesInput = signal<number>(14);

  ngOnInit(): void {
    this.refrescarDatosUsuario();
    this.cargarHistorial();
    this.cargarComprasUsuario();
    this.cargarPropuestas();
    this.cargarListasEspera();
    this.iniciarRelojListasEspera();

    this.route.queryParamMap.subscribe((params) => {
      const tab = params.get('tab');
      if (tab === 'propuestas') {
        this.pestanaPerfil.set('propuestas');
      } else if (tab === 'espera') {
        this.pestanaPerfil.set('espera');
        this.cargarListasEspera();
      } else if (tab === 'historial' || tab === 'billetera' || tab === 'compras') {
        this.pestanaPerfil.set(tab);
      }
    });
  }

  ngOnDestroy(): void {
    if (this.timerEsperaPerfilRef) {
      clearInterval(this.timerEsperaPerfilRef);
      this.timerEsperaPerfilRef = null;
    }
  }

  // =========================================================================
  // RF-20 / RN-20.5: MÉTODOS DE MIS LISTAS DE ESPERA EN PERFIL
  // =========================================================================

  async cargarListasEspera(): Promise<void> {
    const usr = this.authService.usuario();
    if (!usr) return;
    this.cargandoListasEspera.set(true);
    try {
      const data = await this.listaEsperaRepo.obtenerPorUsuario(usr.id);
      this.listasEsperaUsuario.set(data);
    } finally {
      this.cargandoListasEspera.set(false);
    }
  }

  private iniciarRelojListasEspera(): void {
    if (this.timerEsperaPerfilRef) {
      clearInterval(this.timerEsperaPerfilRef);
    }
    this.timerEsperaPerfilRef = setInterval(async () => {
      const ahora = Date.now();
      this.relojActualMs.set(ahora);

      const algunTurnoVencio = this.listasEsperaUsuario().some(
        (item) =>
          item.estado === 'notificado' &&
          item.expiraEn &&
          new Date(item.expiraEn).getTime() <= ahora
      );

      this.tickSyncEsperaPerfil++;
      if (algunTurnoVencio || this.tickSyncEsperaPerfil >= 10) {
        this.tickSyncEsperaPerfil = 0;
        const usr = this.authService.usuario();
        if (usr) {
          const data = await this.listaEsperaRepo.obtenerPorUsuario(usr.id);
          this.listasEsperaUsuario.set(data);
        }
      }
    }, 1000);
  }

  obtenerCuentaRegresivaItem(item: InscripcionListaEspera): string {
    if (!item.expiraEn) return '00:00';
    const diffSeg = Math.max(
      0,
      Math.floor((new Date(item.expiraEn).getTime() - this.relojActualMs()) / 1000)
    );
    const min = String(Math.floor(diffSeg / 60)).padStart(2, '0');
    const seg = String(diffSeg % 60).padStart(2, '0');
    return `${min}:${seg}`;
  }

  async onSalirListaEspera(item: InscripcionListaEspera): Promise<void> {
    const usr = this.authService.usuario();
    if (!usr) return;

    this.procesandoBajaEsperaId.set(item.id);
    try {
      const res = await this.listaEsperaRepo.cancelarInscripcion(item.id, usr.id);
      this.mensajeOperacion.set({
        tipo: res.exito ? 'exito' : 'error',
        texto: res.mensaje,
      });
      await this.cargarListasEspera();
    } finally {
      this.procesandoBajaEsperaId.set(null);
    }
  }

  async cargarPropuestas(): Promise<void> {
    const usr = this.authService.usuario();
    if (!usr) return;
    this.cargandoPropuestas.set(true);
    try {
      const lista = await this.propuestaRepository.obtenerPorUsuario(usr.id);
      this.propuestasUsuario.set(lista);
    } finally {
      this.cargandoPropuestas.set(false);
    }
  }

  async onEnviarPropuesta(): Promise<void> {
    const usr = this.authService.usuario();
    if (!usr) return;

    this.errorPropuesta.set(null);
    this.exitoPropuesta.set(null);

    const f = this.formularioPropuesta();
    const titulo = f.titulo.trim();
    const sinopsis = f.sinopsis.trim();
    const justificacion = f.justificacion.trim();

    if (titulo.length < 2 || titulo.length > 120) {
      this.errorPropuesta.set('El título debe tener entre 2 y 120 caracteres.');
      return;
    }
    if (sinopsis.length < 10 || sinopsis.length > 600) {
      this.errorPropuesta.set('La sinopsis debe tener entre 10 y 600 caracteres.');
      return;
    }
    if (justificacion.length < 10 || justificacion.length > 600) {
      this.errorPropuesta.set('El motivo o justificación debe tener entre 10 y 600 caracteres.');
      return;
    }

    this.enviandoPropuesta.set(true);
    try {
      const res = await this.propuestaRepository.crearPropuesta({
        usuarioId: usr.id,
        usuarioNombre: `${usr.nombre || 'Usuario'} ${usr.apellido || ''}`.trim(),
        usuarioEmail: usr.email,
        titulo,
        sinopsis,
        justificacion,
      });

      if (res.exito) {
        this.exitoPropuesta.set(res.mensaje);
        this.formularioPropuesta.set({ titulo: '', sinopsis: '', justificacion: '' });
        await this.cargarPropuestas();
      } else {
        this.errorPropuesta.set(res.mensaje);
      }
    } finally {
      this.enviandoPropuesta.set(false);
    }
  }

  async refrescarDatosUsuario(): Promise<void> {
    const usr = this.authService.usuario();
    if (!usr) return;
    const actualizado = await this.usuarioRepository.obtenerPorId(usr.id);
    if (actualizado) {
      this.authService.usuario.set(actualizado);
    }
  }

  onAbrirEdicionFicha(): void {
    const usr = this.authService.usuario();
    if (!usr) return;
    this.grupoSanguineoInput.set(usr.grupoSanguineo || '0+');
    this.colorOjosInput.set(usr.colorOjos || 'Castaño');
    this.diasVacacionesInput.set(usr.diasVacacionesAnuales ?? 14);
    this.editandoFicha.set(true);
  }

  onCancelarEdicionFicha(): void {
    this.editandoFicha.set(false);
  }

  async onGuardarFicha(): Promise<void> {
    const usr = this.authService.usuario();
    if (!usr) return;

    this.guardandoFicha.set(true);
    const datos = {
      grupoSanguineo: this.grupoSanguineoInput(),
      colorOjos: this.colorOjosInput().trim() || 'Castaño',
      diasVacacionesAnuales: Number(this.diasVacacionesInput()),
    };

    const res = await this.usuarioRepository.actualizarFichaPersonal(usr.id, usr.email, datos);
    this.guardandoFicha.set(false);

    if (res.exito) {
      this.authService.usuario.update((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          grupoSanguineo: datos.grupoSanguineo as any,
          colorOjos: datos.colorOjos,
          diasVacacionesAnuales: datos.diasVacacionesAnuales,
        };
      });
      this.editandoFicha.set(false);
      this.mensajeOperacion.set({
        tipo: 'exito',
        texto: '¡Ficha personal y médica actualizada y guardada exitosamente en la base de datos!',
      });
    } else {
      this.mensajeOperacion.set({
        tipo: 'error',
        texto: res.mensaje || 'Error al actualizar los datos en la base de datos.',
      });
    }
  }

  /**
   * Carga el historial de movimientos de puntos del usuario actual desde Supabase DB.
   */
  async cargarHistorial(): Promise<void> {
    const usr = this.authService.usuario();
    if (!usr) return;

    this.cargandoHistorial.set(true);
    const items = await this.usuarioRepository.obtenerHistorialPuntos(usr.id);
    this.historialPuntos.set(items);
    this.cargandoHistorial.set(false);
  }

  /**
   * Recarga el saldo en pesos ARS de la billetera virtual del usuario (RN-09).
   */
  async onRecargarSaldo(monto: number): Promise<void> {
    const usr = this.authService.usuario();
    if (!usr) return;

    const saldoActual = usr.saldoCredito ?? usr.saldoBilletera ?? 0;
    const res = await this.usuarioRepository.recargarSaldo(usr.id, saldoActual, monto);
    if (res.exito) {
      this.authService.usuario.update((prev) => {
        if (!prev) return null;
        return { ...prev, saldoCredito: res.nuevoSaldo, saldoBilletera: res.nuevoSaldo };
      });
      this.mensajeOperacion.set({
        tipo: 'exito',
        texto: `¡Recarga exitosa! Se acreditaron $${monto} ARS en tu Billetera Virtual (Saldo Crédito). Saldo actual: $${res.nuevoSaldo}.`,
      });
      await this.cargarHistorial();
    } else {
      this.mensajeOperacion.set({
        tipo: 'error',
        texto: res.mensaje || 'Error al recargar saldo.',
      });
    }
  }

  onCerrarSesion(): void {
    this.authService.logout();
  }

  /**
   * Carga el historial de compras y entradas del usuario desde Supabase DB.
   */
  async cargarComprasUsuario(): Promise<void> {
    const usr = this.authService.usuario();
    if (!usr) return;

    this.cargandoCompras.set(true);
    const compras = await this.compraRepository.obtenerComprasPorUsuario(usr.id);
    this.comprasUsuario.set(compras);
    this.cargandoCompras.set(false);

    // Evaluar y emitir recordatorios preventivos de 24h y 2h (RF-12 / RNF-09)
    this.notificacionService.evaluarRecordatoriosAutomaticos(compras);
  }

  /**
   * Abre el modal de visualización del Ticket Digital con su Código QR real matricial.
   */
  async onVerTicketQr(compra: CompraUsuarioItem): Promise<void> {
    this.ticketModalActivo.set(compra);
    this.ticketQrDataUrl.set('');

    try {
      const qrLib: any = QRCode;
      const fn = qrLib.toDataURL || qrLib.default?.toDataURL;
      const dataUrl = await fn(compra.codigoQr, {
        width: 220,
        margin: 1,
        color: {
          dark: '#000000',
          light: '#ffffff',
        },
      });
      this.ticketQrDataUrl.set(dataUrl);
    } catch (e) {
      console.warn('PerfilComponent: Usando fallback para renderizar QR:', e);
      this.ticketQrDataUrl.set(
        `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(compra.codigoQr)}`
      );
    }
  }

  onCerrarModalTicket(): void {
    this.ticketModalActivo.set(null);
    this.ticketQrDataUrl.set('');
  }

  /**
   * Abre el modal interactivo de confirmación para cancelar una reserva.
   */
  abrirModalCancelacion(compra: CompraUsuarioItem): void {
    this.compraParaCancelar.set(compra);
  }

  cerrarModalCancelacion(): void {
    this.compraParaCancelar.set(null);
  }

  /**
   * Ejecuta la cancelación de la compra confirmada por el usuario en el modal.
   * Libera las butacas en DB y reembolsa el 100% a la billetera virtual (saldo_credito).
   */
  async confirmarCancelacion(): Promise<void> {
    const compra = this.compraParaCancelar();
    const usr = this.authService.usuario();
    if (!compra || !usr) return;

    const codigos = (compra.entradas || []).map((e) => e.codigoButaca);
    this.cancelandoCompraId.set(compra.id);
    const res = await this.compraRepository.cancelarCompra(compra.id, usr.id, {
      funcionId: compra.funcionId,
      peliculaTitulo: compra.peliculaTitulo,
      salaNombre: compra.salaNombre,
      horario: compra.horario,
      butacas: codigos,
    });
    this.cancelandoCompraId.set(null);
    this.cerrarModalCancelacion();

    if (res.exito) {
      if (res.nuevoSaldo !== undefined) {
        const saldoActualizado = res.nuevoSaldo;
        this.authService.usuario.update((prev) =>
          prev ? { ...prev, saldoCredito: saldoActualizado, saldoBilletera: saldoActualizado } : null
        );
      }

      // Desalojar butacas en tiempo real para que queden disponibles inmediatamente
      this.compraService.desalojarButacas(codigos);

      // Emitir notificación de contingencia / cancelación de reserva (RF-12)
      await this.notificacionService.crearNotificacion({
        usuarioId: usr.id,
        tipo: 'cancelacion_cine',
        titulo: `⚠️ Reserva Cancelada: ${compra.peliculaTitulo}`,
        mensaje: `Cancelaste tu reserva para ${compra.peliculaTitulo}. Se reintegraron $${compra.montoTotal} ARS a tu Billetera Virtual como saldo a favor.`,
        enlace: '/perfil?tab=billetera',
        datosAdicionales: {
          compraId: compra.id,
          peliculaTitulo: compra.peliculaTitulo,
          montoReintegrado: compra.montoTotal,
        },
      });

      this.mensajeOperacion.set({
        tipo: 'exito',
        texto: res.mensaje,
      });
      await this.cargarComprasUsuario();
      await this.cargarHistorial();
      await this.cargarListasEspera();
      await this.refrescarDatosUsuario();
    } else {
      this.mensajeOperacion.set({
        tipo: 'error',
        texto: res.mensaje,
      });
    }
  }

  onCancelarCompra(compra: CompraUsuarioItem): void {
    this.abrirModalCancelacion(compra);
  }

  /**
   * Genera y descarga directamente un archivo PDF oficial del Ticket Digital (sin abrir pestaña nueva).
   */
  async onDescargarPdf(compra: CompraUsuarioItem): Promise<void> {
    try {
      // 1. Obtener o generar código QR en Base64
      let qrUrl = this.ticketQrDataUrl();
      if (!qrUrl || !qrUrl.startsWith('data:image')) {
        const qrLib: any = QRCode;
        const fn = qrLib.toDataURL || qrLib.default?.toDataURL;
        qrUrl = await fn(compra.codigoQr, {
          width: 200,
          margin: 1,
          color: { dark: '#000000', light: '#ffffff' },
        });
      }

      // 2. Inicializar documento PDF con dimensiones de Ticket Mobile/Print (105mm x 175mm)
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [105, 175],
      });

      // Fondo oscuro Cinema Black
      doc.setFillColor(15, 23, 42); // #0f172a
      doc.rect(0, 0, 105, 175, 'F');

      // Borde exterior dorado
      doc.setDrawColor(245, 197, 24); // #f5c518
      doc.setLineWidth(0.8);
      doc.roundedRect(4, 4, 97, 167, 3, 3, 'S');

      // Membrete Oficial
      doc.setTextColor(245, 197, 24);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('✦ LUMINA CINE', 52.5, 13, { align: 'center' });

      doc.setTextColor(148, 163, 184); // #94a3b8
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.text('COMPROBANTE OFICIAL DE ENTRADA DIGITAL (RF-06 / RN-10)', 52.5, 18, { align: 'center' });

      // Línea divisoria superior
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(0.2);
      doc.line(10, 21, 95, 21);

      // Marco contenedor blanco para el código QR
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(30, 24, 45, 45, 2, 2, 'F');

      // Insertar imagen del código QR
      if (qrUrl.startsWith('data:image')) {
        doc.addImage(qrUrl, 'PNG', 31, 25, 43, 43);
      }

      // Código alfanumérico debajo del QR
      doc.setTextColor(245, 197, 24);
      doc.setFont('courier', 'bold');
      doc.setFontSize(9.5);
      doc.text(compra.codigoQr, 52.5, 74, { align: 'center' });

      doc.setTextColor(148, 163, 184);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(6.5);
      doc.text('Escanear en la puerta de la sala para acceder', 52.5, 78, { align: 'center' });

      // Cuadro de Detalles del Ticket
      doc.setFillColor(30, 41, 59); // #1e293b
      doc.roundedRect(8, 82, 89, 72, 2, 2, 'F');
      doc.setDrawColor(245, 197, 24);
      doc.setLineWidth(0.3);
      doc.roundedRect(8, 82, 89, 72, 2, 2, 'S');

      let currentY = 88;
      const stepY = 7;

      // Película
      doc.setTextColor(245, 197, 24);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text('PELICULA:', 11, currentY);
      doc.setTextColor(255, 255, 255);
      const tituloCortado = doc.splitTextToSize(compra.peliculaTitulo, 65);
      doc.text(tituloCortado, 32, currentY);

      currentY += stepY;
      // Sala
      doc.setTextColor(245, 197, 24);
      doc.text('SALA:', 11, currentY);
      doc.setTextColor(255, 255, 255);
      doc.text(compra.salaNombre, 32, currentY);

      currentY += stepY;
      // Función
      doc.setTextColor(245, 197, 24);
      doc.text('FUNCION:', 11, currentY);
      doc.setTextColor(255, 255, 255);
      doc.text(compra.horario || 'Programada', 32, currentY);

      currentY += stepY;
      // Butacas
      const butacasTxt = compra.entradas.map((e) => e.codigoButaca).join(', ') || 'N/A';
      doc.setTextColor(245, 197, 24);
      doc.text(`BUTACAS (${compra.entradas.length}):`, 11, currentY);
      doc.setTextColor(52, 211, 153); // #34d399 emerald
      doc.text(doc.splitTextToSize(butacasTxt, 55), 37, currentY);

      currentY += stepY;
      // Candy Bar (si tiene)
      if (compra.itemsCandy && compra.itemsCandy.length > 0) {
        const candyTxt = compra.itemsCandy.map((c) => `${c.cantidad}x ${c.producto}`).join(' | ');
        doc.setTextColor(245, 197, 24);
        doc.text('CANDY BAR:', 11, currentY);
        doc.setTextColor(244, 114, 182); // #f472b6 pink
        doc.text(doc.splitTextToSize(candyTxt, 60), 32, currentY);
        currentY += stepY;
      }

      // Total Abonado
      doc.setTextColor(245, 197, 24);
      doc.text('TOTAL ABONADO:', 11, currentY);
      doc.setTextColor(52, 211, 153);
      doc.text(`$${compra.montoTotal.toLocaleString('es-AR')} ARS (${compra.medioPago})`, 40, currentY);

      currentY += stepY;
      // Estado
      doc.setTextColor(245, 197, 24);
      doc.text('ESTADO:', 11, currentY);
      doc.setTextColor(255, 255, 255);
      doc.text(compra.estadoQr.toUpperCase(), 32, currentY);

      // Pie de Página
      doc.setTextColor(148, 163, 184);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      doc.text('Valido solo para la fecha y horario indicados. Lumina Cine S.A.', 52.5, 162, { align: 'center' });

      // 3. Descarga Directa Automática de Archivo PDF (Sin abrir pestaña nueva)
      doc.save(`Ticket_Lumina_${compra.codigoQr}.pdf`);

      this.mensajeOperacion.set({
        tipo: 'exito',
        texto: `¡Ticket oficial Ticket_Lumina_${compra.codigoQr}.pdf descargado exitosamente!`,
      });
    } catch (e: any) {
      console.error('PerfilComponent: Error al generar PDF con jsPDF:', e);
      alert('Error al generar el archivo PDF. Intente nuevamente.');
    }
  }
}

