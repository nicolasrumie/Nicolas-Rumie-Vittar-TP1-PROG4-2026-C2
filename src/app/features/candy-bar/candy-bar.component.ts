/**
 * ============================================================================
 * Componente Módulo Candy Bar (CandyBarComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Renderizar la tienda y catálogo interactivo de confitería, alimentos y combos gastronómicos
 * (RF-08), integrando la gestión del carrito de compras y la acumulación de puntos de fidelidad
 * (RN-08: 1 punto por cada $1 ARS abonado).
 *
 * Requisitos y Reglas de Negocio Implementadas:
 * - RF-08: Expendio coordinado de artículos de confitería (Candy Bar).
 * - RN-08: Programa de Fidelización - Acreditación transparente de puntos de fidelidad.
 * - Navegación pública deslogueada: Header con accesos públicos a "Cartelera" y "Candy Bar".
 * - Carga en tiempo real: Invoca `cargarProductos()` en `ngOnInit()` para asegurar que se
 *   obtengan los productos más recientes cargados en Supabase.
 *
 * Características Técnicas:
 * - Standalone Component de Angular.
 * - Inyección reactiva de `CandyService` y `PrecioArsPipe`.
 */

import { Component, inject, OnInit, OnDestroy, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CandyService, CandyItem } from '../../core/services/candy.service';
import { AuthService } from '../../core/services/auth.service';
import { CompraService } from '../../core/services/compra.service';
import { CreditoInvitadoRepository } from '../../core/repositories/credito-invitado.repository';
import { PrecioArsPipe } from '../../shared/pipes/precio-ars.pipe';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { FormsModule } from '@angular/forms';
import * as QRCode from 'qrcode';

@Component({
  selector: 'app-candy-bar',
  standalone: true,
  imports: [CommonModule, FormsModule, PrecioArsPipe, HeaderComponent],
  templateUrl: './candy-bar.component.html',
  styleUrl: './candy-bar.component.css',
})
export class CandyBarComponent implements OnInit, OnDestroy {
  readonly candyService = inject(CandyService);
  readonly authService = inject(AuthService);
  readonly compraService = inject(CompraService);
  private readonly creditoInvitadoRepo = inject(CreditoInvitadoRepository);
  private readonly router = inject(Router);

  readonly notificacionPago = signal<{ tipo: 'exito' | 'info'; texto: string } | null>(null);
  readonly codigoCuponInput = signal<string>('');
  readonly qrCodeDataUrl = signal<string>('');

  // Resguardo y Devolución para Invitados por Email (RN-21.2)
  readonly mostrarCreditoInvitado = signal<boolean>(false);
  readonly emailCreditoInput = signal<string>('');
  readonly verificandoCredito = signal<boolean>(false);
  readonly mensajeCreditoInvitado = signal<{ tipo: 'exito' | 'error' | 'info'; texto: string } | null>(null);

  constructor() {
    // Generar automáticamente el código QR real matricial cuando se confirma una compra exitosa
    effect(() => {
      const resumen = this.compraService.resumenCompraExitosa();
      if (resumen?.codigoQr) {
        this.generarCodigoQrReal(resumen.codigoQr);
      } else {
        this.qrCodeDataUrl.set('');
      }
    });
  }

  private async generarCodigoQrReal(codigoTexto: string): Promise<void> {
    try {
      const dataUrl = await QRCode.toDataURL(codigoTexto, {
        width: 180,
        margin: 1,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
        errorCorrectionLevel: 'M',
      });
      this.qrCodeDataUrl.set(dataUrl);
    } catch (err) {
      console.error('CandyBarComponent: Error generando código QR matricial:', err);
    }
  }

  async onAplicarCupon(): Promise<void> {
    await this.compraService.aplicarCupon(this.codigoCuponInput());
  }

  onRemoverCupon(): void {
    this.codigoCuponInput.set('');
    this.compraService.removerCupon();
  }

  // =========================================================================
  // GESTIÓN DE CRÉDITO PARA INVITADOS (RN-21.2)
  // =========================================================================
  toggleCreditoInvitado(): void {
    this.mostrarCreditoInvitado.update((v) => !v);
  }

  async onVerificarCreditoInvitado(): Promise<void> {
    const email = this.emailCreditoInput().trim();
    if (!email || !email.includes('@')) {
      this.mensajeCreditoInvitado.set({
        tipo: 'error',
        texto: 'Por favor, ingresá un correo electrónico válido.',
      });
      return;
    }

    this.verificandoCredito.set(true);
    this.mensajeCreditoInvitado.set(null);

    try {
      const { totalDisponible, creditos } = await this.creditoInvitadoRepo.obtenerTotalCreditoDisponible(email);
      if (totalDisponible <= 0 || creditos.length === 0) {
        this.mensajeCreditoInvitado.set({
          tipo: 'info',
          texto: `No se registraron créditos pendientes de compensación para "${email}".`,
        });
        return;
      }

      const primerCredito = creditos[0];
      this.compraService.aplicarCreditoInvitado({
        id: primerCredito.id,
        email,
        monto: totalDisponible,
        motivo: primerCredito.motivo || 'Compensación por función cancelada',
      });

      this.mensajeCreditoInvitado.set({
        tipo: 'exito',
        texto: `¡Crédito verificado! Se aplicó un saldo a favor de $${totalDisponible.toLocaleString('es-AR')} a tu compra.`,
      });
    } catch (e: any) {
      this.mensajeCreditoInvitado.set({
        tipo: 'error',
        texto: 'Error al verificar créditos pendientes. Intente nuevamente.',
      });
    } finally {
      this.verificandoCredito.set(false);
    }
  }

  onQuitarCreditoInvitado(): void {
    this.compraService.quitarCreditoInvitado();
    this.mensajeCreditoInvitado.set(null);
  }

  /**
   * Canjea un producto del catálogo por puntos de fidelidad (RN-08 Corregido).
   */
  onCanjear(item: CandyItem): void {
    if (!this.authService.estaAutenticado()) {
      this.notificacionPago.set({
        tipo: 'info',
        texto: 'Iniciá sesión para canjear productos con tus puntos de fidelidad.',
      });
      return;
    }

    const usuario = this.authService.usuario();
    const puntosDisponibles = (usuario?.puntosFidelidad || 0) - this.candyService.totalPuntosCanjeRequeridos();
    const costo = item.puntosCanje || Math.round(item.precioArs * 0.8);

    if (puntosDisponibles < costo) {
      this.notificacionPago.set({
        tipo: 'info',
        texto: `Puntos insuficientes. Necesitás ${costo} pts y tenés ${Math.max(0, puntosDisponibles)} pts disponibles.`,
      });
      return;
    }

    this.candyService.agregarAlCarrito(item, 1, true);
    this.notificacionPago.set({
      tipo: 'exito',
      texto: `¡"${item.nombre}" agregado por canje de ${costo} puntos ($0 ARS)!`,
    });
  }

  /**
   * Evalúa si el usuario autenticado cuenta con puntos suficientes para canjear el ítem.
   */
  puedeCanjear(item: CandyItem): boolean {
    if (!this.authService.estaAutenticado()) return false;
    const usuario = this.authService.usuario();
    const puntosDisponibles = (usuario?.puntosFidelidad || 0) - this.candyService.totalPuntosCanjeRequeridos();
    const costo = item.puntosCanje || Math.round(item.precioArs * 0.8);
    return puntosDisponibles >= costo;
  }

  /**
   * Puntos disponibles restantes luego de los canjes activos en el carrito.
   */
  puntosDisponiblesRestantes(): number {
    const usuario = this.authService.usuario();
    const balance = usuario?.puntosFidelidad || 0;
    return Math.max(0, balance - this.candyService.totalPuntosCanjeRequeridos());
  }

  /**
   * Límite de productos visibles en la grilla para paginación progresiva.
   */
  readonly limiteVisibles = signal<number>(6);

  /**
   * Cantidad incremental a sumar al presionar "Ver más productos".
   */
  private readonly incrementoCarga = 6;

  /**
   * Productos visibles recortados según el límite reactivo.
   */
  readonly productosMostrados = computed(() => {
    return this.candyService.productosFiltrados().slice(0, this.limiteVisibles());
  });

  /**
   * Determina si existen más productos fuera del límite visible.
   */
  readonly tieneMasProductos = computed(() => {
    return this.limiteVisibles() < this.candyService.productosFiltrados().length;
  });

  /**
   * Hook de inicialización del componente.
   */
  ngOnInit(): void {
    this.candyService.cargarProductos();
  }

  /**
   * Incrementar el límite de productos visibles.
   */
  cargarMasProductos(): void {
    this.limiteVisibles.update((prev) => prev + this.incrementoCarga);
  }

  /**
   * Cambia la categoría de productos visible y reinicia el límite de paginación.
   */
  onSeleccionarCategoria(cat: string): void {
    this.candyService.categoriaSeleccionada.set(cat);
    this.limiteVisibles.set(6);
  }

  /**
   * Agrega una unidad de un producto al carrito de confitería.
   */
  onAgregar(item: CandyItem, esCanjePuntos: boolean = false): void {
    this.candyService.agregarAlCarrito(item, 1, esCanjePuntos);
  }

  /**
   * Decrementa una unidad de un producto en el carrito.
   */
  onDecrementar(productoId: string, esCanjePuntos: boolean = false): void {
    this.candyService.decrementarDelCarrito(productoId, esCanjePuntos);
  }

  /**
   * Elimina un producto por completo del carrito.
   */
  onEliminar(productoId: string, esCanjePuntos: boolean = false): void {
    this.candyService.eliminarDelCarrito(productoId, esCanjePuntos);
  }

  /**
   * Obtiene la cantidad de un determinado producto añadida en el carrito.
   */
  obtenerCantidadEnCarrito(productoId: string, esCanjePuntos: boolean = false): number {
    const item = this.candyService
      .carrito()
      .find((i) => i.producto.id === productoId && Boolean(i.esCanjePuntos) === Boolean(esCanjePuntos));
    return item ? item.cantidad : 0;
  }

  /**
   * Abre el modal de confirmación de compra integrando entradas + Candy Bar.
   */
  onProcederPago(): void {
    this.compraService.abrirModalConfirmacion();
  }

  /**
   * Ejecuta la confirmación final de compra en Supabase DB.
   */
  async onConfirmarCompraFinal(): Promise<void> {
    const exito = await this.compraService.confirmarYProcesarCompra();
    if (!exito) {
      this.notificacionPago.set({
        tipo: 'info',
        texto: 'Hubo un inconveniente al procesar la compra. Se intentó en modo seguro.',
      });
    }
  }

  ngOnDestroy(): void {
    // Si no se completó una compra exitosa y el cliente abandona el flujo, liberar las butacas
    if (!this.compraService.resumenCompraExitosa()) {
      this.compraService.liberarSeleccionYDesconectar();
    }
  }

  volverACartelera(): void {
    if (!this.compraService.resumenCompraExitosa()) {
      this.compraService.liberarSeleccionYDesconectar();
    } else {
      this.compraService.cerrarResumenExito();
    }
    this.router.navigate(['/cartelera']);
  }
}

