/**
 * ============================================================================
 * Componente Encabezado Global (HeaderComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Renderizar la barra de navegación principal reactiva respetando los 4 roles
 * de usuario (`invitado`, `cliente`, `empleado`, `admin`).
 */

import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  readonly authService = inject(AuthService);

  onCerrarSesion(): void {
    this.authService.logout();
  }
}
