/**
 * ============================================================================
 * Componente Reutilizable Tarjeta de Película (PeliculaCardComponent)
 * ============================================================================
 *
 * Propósito:
 * Implementa la comunicación desacoplada componente Padre-Hijo mediante
 * decoradores @Input() y eventos @Output() con EventEmitter, cumpliendo
 * explícitamente con los lineamientos académicos de la Sección 8 del SRS.
 */

import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PeliculaCompleta } from '../../../core/services/pelicula.service';
import { DuracionPipe } from '../../pipes/duracion.pipe';
import { FormatoClasificacionPipe } from '../../pipes/formato-clasificacion.pipe';
import { RestrictEdadDirective } from '../../directives/restrict-edad.directive';

@Component({
  selector: 'app-pelicula-card',
  standalone: true,
  imports: [CommonModule, DuracionPipe, FormatoClasificacionPipe, RestrictEdadDirective],
  template: `
    <div class="movie-card">
      <div class="card-poster-wrapper">
        <img [src]="pelicula.posterUrl" [alt]="pelicula.titulo" class="card-poster" loading="lazy" />
        <span
          class="badge-edad-card"
          [appRestrictEdad]="pelicula.clasificacionEtaria"
          [fechaNacimiento]="fechaNacimiento"
          [title]="pelicula.clasificacionEtaria | formatoClasificacion"
        >
          {{ pelicula.clasificacionEtaria }}
        </span>
      </div>

      <div class="movie-card-body">
        <div class="card-format-tags">
          @for (fmt of pelicula.formatos; track fmt) {
            <span class="fmt-pill">{{ fmt }}</span>
          }
        </div>

        <div class="card-meta-line">
          <span class="meta-duration">⏱️ {{ pelicula.duracionMinutos | duracion }}</span>
          <span class="meta-rating">⭐ {{ pelicula.valoracionPromedio > 0 ? (pelicula.valoracionPromedio | number:'1.1-1') : 'Nuevo' }}</span>
        </div>

        <h3 class="card-movie-title" [title]="pelicula.titulo">{{ pelicula.titulo }}</h3>
        <p class="card-movie-synopsis">{{ pelicula.sinopsis }}</p>

        <div class="card-actions-wrapper">
          <button
            type="button"
            class="btn-card-resenas"
            (click)="onVerResenas()"
            title="Ver y dejar reseñas"
          >
            ⭐ Opiniones
          </button>
          <button
            type="button"
            class="btn-card-funciones"
            (click)="onVerFunciones()"
          >
            Ver Funciones →
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .movie-card {
      background: rgba(30, 41, 59, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 14px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
    }
    .movie-card:hover {
      transform: translateY(-5px);
      border-color: rgba(239, 68, 68, 0.4);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.4);
    }
    .card-poster-wrapper {
      position: relative;
      width: 100%;
      height: 260px;
      background: #0f172a;
      overflow: hidden;
    }
    .card-poster {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.3s ease;
    }
    .movie-card:hover .card-poster {
      transform: scale(1.04);
    }
    .badge-edad-card {
      position: absolute;
      top: 10px;
      right: 10px;
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 0.72rem;
      font-weight: 700;
      background: rgba(15, 23, 42, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #f8fafc;
      backdrop-filter: blur(4px);
    }
    .movie-card-body {
      padding: 1rem;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .card-format-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-bottom: 0.5rem;
    }
    .fmt-pill {
      font-size: 0.65rem;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
      background: rgba(239, 68, 68, 0.15);
      color: #f87171;
      border: 1px solid rgba(239, 68, 68, 0.3);
    }
    .card-meta-line {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      color: #94a3b8;
      margin-bottom: 0.4rem;
    }
    .card-movie-title {
      font-size: 1rem;
      font-weight: 700;
      color: #f8fafc;
      margin: 0 0 0.35rem 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .card-movie-synopsis {
      font-size: 0.8rem;
      color: #94a3b8;
      line-height: 1.35;
      margin: 0 0 0.85rem 0;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      min-height: 2.2rem;
    }
    .card-actions-wrapper {
      margin-top: auto;
      display: grid;
      grid-template-columns: 1fr 1.3fr;
      gap: 6px;
    }
    .btn-card-resenas, .btn-card-funciones {
      padding: 7px 10px;
      border-radius: 8px;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: all 0.2s ease;
    }
    .btn-card-resenas {
      background: rgba(255, 255, 255, 0.07);
      color: #f8fafc;
      border: 1px solid rgba(255, 255, 255, 0.12);
    }
    .btn-card-resenas:hover {
      background: rgba(255, 255, 255, 0.14);
    }
    .btn-card-funciones {
      background: #e50914;
      color: #ffffff;
    }
    .btn-card-funciones:hover {
      background: #b20710;
    }
  `]
})
export class PeliculaCardComponent {
  @Input({ required: true }) pelicula!: PeliculaCompleta;
  @Input() fechaNacimiento?: string;

  @Output() verFunciones = new EventEmitter<PeliculaCompleta>();
  @Output() verResenas = new EventEmitter<PeliculaCompleta>();

  onVerFunciones(): void {
    this.verFunciones.emit(this.pelicula);
  }

  onVerResenas(): void {
    this.verResenas.emit(this.pelicula);
  }
}
