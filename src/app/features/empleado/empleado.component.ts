/**
 * ============================================================================
 * Componente de Módulo de Empleado (EmpleadoComponent) - Escáner Operaciones
 * ============================================================================
 *
 * Propósito:
 * Desplegar el panel operativo para el rol Empleado (ACT-03), permitiendo el
 * escaneo y validación de entradas digitales por código QR, control de acceso a salas
 * y despacho en confitería Candy Bar.
 */

import { Component, inject, signal, ElementRef, ViewChild, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { CompraRepository } from '../../core/repositories/compra.repository';
import { NotificacionService } from '../../core/services/notificacion.service';
import jsQR from 'jsqr';

@Component({
  selector: 'app-empleado',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent],
  templateUrl: './empleado.component.html',
  styleUrl: './empleado.component.css',
})
export class EmpleadoComponent implements OnDestroy {
  readonly authService = inject(AuthService);
  private readonly compraRepository = inject(CompraRepository);
  private readonly notificacionService = inject(NotificacionService);

  @ViewChild('videoPlayer') videoElement?: ElementRef<HTMLVideoElement>;
  @ViewChild('scannerCanvas') canvasElement?: ElementRef<HTMLCanvasElement>;

  codigoQrInput = signal<string>('');
  cargando = signal<boolean>(false);
  camaraActiva = signal<boolean>(false);
  camaraError = signal<string | null>(null);

  private stream: MediaStream | null = null;
  private animFrameId: number | null = null;

  resultadoEscaneo = signal<{
    valido: boolean;
    yaEscaneado?: boolean;
    estadoQr?: string;
    mensaje: string;
    codigoQr?: string;
    compraId?: string;
    medioPago?: string;
    montoTotal?: number;
    peliculaTitulo?: string;
    salaNombre?: string;
    horario?: string;
    entradas: { id?: string; codigoButaca: string; precio: number }[];
    cantidadEntradas: number;
    itemsCandy?: { producto: string; cantidad: number }[];
  } | null>(null);

  async onEscanear(): Promise<void> {
    const cod = this.codigoQrInput().trim();
    if (!cod) return;

    this.cargando.set(true);
    try {
      const res = await this.compraRepository.buscarEntradasPorCodigo(cod);
      this.resultadoEscaneo.set(res);

      // Disparador de Notificación de Ingreso a Sala (RF-12 / RNF-09)
      if (res.valido && !res.yaEscaneado && res.usuarioId) {
        await this.notificacionService.crearNotificacion({
          usuarioId: res.usuarioId,
          tipo: 'ingreso_sala',
          titulo: '🎟️ ¡Ingreso a Sala Confirmado!',
          mensaje: `Tu entrada para "${res.peliculaTitulo}" en ${res.salaNombre} fue validada con éxito. ¡Que disfrutes la función!`,
          enlace: '/perfil?tab=compras',
          datosAdicionales: {
            compraId: res.compraId,
            peliculaTitulo: res.peliculaTitulo,
            salaNombre: res.salaNombre,
            horario: res.horario,
            codigoQr: res.codigoQr,
          },
        });
      }
    } catch (e) {
      this.resultadoEscaneo.set({
        valido: false,
        mensaje: 'Ocurrió un error al verificar la entrada. Por favor, reintente.',
        entradas: [],
        cantidadEntradas: 0,
      });
    } finally {
      this.cargando.set(false);
    }
  }

  /**
   * Inicia la captura óptica mediante la cámara del dispositivo para escanear tickets QR.
   */
  async iniciarEscanerCamara(): Promise<void> {
    this.camaraError.set(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.camaraError.set('Tu navegador o dispositivo no soporta acceso a la cámara.');
      return;
    }

    this.camaraActiva.set(true);

    try {
      // 1. Priorizar cámara trasera (environment) y fallback a cualquier cámara
      let streamObj: MediaStream;
      try {
        streamObj = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
        });
      } catch {
        streamObj = await navigator.mediaDevices.getUserMedia({ video: true });
      }

      this.stream = streamObj;

      // Esperar un ciclo para que el elemento video esté presente en el DOM
      setTimeout(() => {
        if (this.videoElement?.nativeElement) {
          const video = this.videoElement.nativeElement;
          video.srcObject = this.stream;
          video.setAttribute('playsinline', 'true');
          video.play();
          this.escanearFrame();
        }
      }, 150);
    } catch (err: any) {
      console.error('EmpleadoComponent: Error al acceder a la cámara:', err);
      this.camaraError.set('No se pudo acceder a la cámara. Verificá los permisos del navegador.');
      this.camaraActiva.set(false);
    }
  }

  /**
   * Analiza continuamente los fotogramas del video en busca de un patrón QR con jsQR.
   */
  private escanearFrame(): void {
    if (!this.camaraActiva() || !this.videoElement?.nativeElement) return;

    const video = this.videoElement.nativeElement;

    if (video.readyState === HTMLMediaElement.HAVE_ENOUGH_DATA) {
      let canvas: HTMLCanvasElement;
      if (this.canvasElement?.nativeElement) {
        canvas = this.canvasElement.nativeElement;
      } else {
        canvas = document.createElement('canvas');
      }

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const codigoQrDetectado = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });

        if (codigoQrDetectado && codigoQrDetectado.data) {
          console.log('EmpleadoComponent: ¡Código QR detectado con éxito!', codigoQrDetectado.data);
          this.codigoQrInput.set(codigoQrDetectado.data);
          this.detenerEscanerCamara();
          this.onEscanear();
          return;
        }
      }
    }

    this.animFrameId = requestAnimationFrame(() => this.escanearFrame());
  }

  /**
   * Detiene el flujo de la cámara y libera los recursos del hardware.
   */
  detenerEscanerCamara(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }

    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }

    this.camaraActiva.set(false);
  }

  onLimpiar(): void {
    this.codigoQrInput.set('');
    this.resultadoEscaneo.set(null);
  }

  ngOnDestroy(): void {
    this.detenerEscanerCamara();
  }
}
