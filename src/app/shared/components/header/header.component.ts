/**
 * ============================================================================
 * Componente Encabezado Global (HeaderComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Renderizar la barra de navegación principal reactiva con soporte para
 * Centro de Notificaciones al Usuario (RF-12) y Web Push (RNF-09).
 */

import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { NotificacionUsuario } from '../../../core/models/notificacion.model';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  readonly authService = inject(AuthService);
  readonly notificacionService = inject(NotificacionService);
  private readonly router = inject(Router);

  onCerrarSesion(): void {
    this.authService.logout();
  }

  toggleNotificaciones(): void {
    this.notificacionService.togglePanel();
  }

  cerrarNotificaciones(): void {
    this.notificacionService.cerrarPanel();
  }

  async marcarTodasLeidas(): Promise<void> {
    await this.notificacionService.marcarTodasComoLeidas();
  }

  async clickNotificacion(notif: NotificacionUsuario): Promise<void> {
    if (!notif.leida) {
      await this.notificacionService.marcarComoLeida(notif.id);
    }
    this.notificacionService.cerrarPanel();
    if (notif.enlace) {
      this.router.navigateByUrl(notif.enlace);
    }
  }

  async activarPush(): Promise<void> {
    await this.notificacionService.solicitarPermisoPush();
  }

  obtenerIconoNotificacion(tipo: string): string {
    switch (tipo) {
      case 'recordatorio_24h':
        return '📅';
      case 'recordatorio_2h':
        return '⏰';
      case 'ingreso_sala':
        return '🎟️';
      case 'cancelacion_cine':
        return '⚠️';
      case 'espera_turno':
        return '⏳';
      default:
        return '🔔';
    }
  }
}
