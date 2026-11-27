/**
 * ============================================================================
 * Componente Raíz de la Aplicación (App / AppComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Actuar como el contenedor principal de la arquitectura de la aplicación,
 * orquestando el árbol de vistas mediante el sistema de enrutamiento y sirviendo
 * de punto de anclaje para la PWA.
 *
 * Características Técnicas (SRS Sección 8):
 * 1. Standalone Component: No depende de ningún NgModule, agilizando el renderizado
 *    y la optimización del bundle.
 * 2. RouterOutlet: Directiva importada directamente que renderiza dinámicamente
 *    las vistas hijas definidas en `app.routes.ts`.
 * 3. Angular Signals: Utiliza la función reactiva `signal()` para propiedades de estado.
 */

import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class App implements OnInit {
  /**
   * Inyección temprana de AuthService en la raíz para procesar tokens OAuth (#access_token / ?code)
   * antes de que el Router ejecute redirecciones iniciales.
   */
  private readonly authService = inject(AuthService);

  /**
   * Título institucional de la aplicación administrado reactivamente mediante Signals.
   */
  readonly title = signal('Lumina Cine');

  ngOnInit(): void {}
}
