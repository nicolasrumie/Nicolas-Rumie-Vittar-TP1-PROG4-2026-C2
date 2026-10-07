/**
 * ============================================================================
 * Componente de Módulo de Administración (AdminComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Panel de control integral para el rol Administrador (ACT-04), con métricas globales,
 * estado de salas, ABM de películas y productos de Candy Bar.
 */

import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { HeaderComponent } from '../../shared/components/header/header.component';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, HeaderComponent],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})
export class AdminComponent {
  readonly authService = inject(AuthService);
}
