/**
 * Componente de Acceso No Autorizado (UnauthorizedComponent)
 */
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-unauthorized',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="unauthorized-page">
      <div class="unauthorized-card">
        <span class="icon">🚫</span>
        <h2>Acceso Restringido</h2>
        <p>No poseés los permisos suficientes o el rol requerido para acceder a esta sección.</p>
        <a routerLink="/cartelera" class="btn-home">Volver a la Cartelera →</a>
      </div>
    </div>
  `,
  styles: [`
    .unauthorized-page {
      min-height: 80vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
    }
    .unauthorized-card {
      background-color: var(--bg-cinema-card);
      border-radius: var(--radius-md);
      padding: 3rem 2rem;
      text-align: center;
      max-width: 450px;
      border: 1px solid rgba(239, 68, 68, 0.3);
    }
    .icon { font-size: 3rem; display: block; margin-bottom: 1rem; }
    h2 { font-size: 1.6rem; color: var(--text-primary); margin-bottom: 0.6rem; }
    p { color: var(--text-secondary); margin-bottom: 1.8rem; font-size: 0.95rem; }
    .btn-home {
      display: inline-block;
      padding: 0.75rem 1.5rem;
      background-color: var(--color-primary);
      color: #ffffff;
      text-decoration: none;
      font-weight: 700;
      border-radius: var(--radius-full);
    }
  `]
})
export class UnauthorizedComponent {}
