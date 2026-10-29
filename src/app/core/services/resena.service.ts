/**
 * ============================================================================
 * Servicio de Reseñas y Calificaciones (ResenaService) - Capa de Servicio (MVC)
 * ============================================================================
 *
 * Propósito:
 * Gestionar la lógica de negocio y el estado reactivo (Angular Signals) de las
 * valoraciones y opiniones de los espectadores sobre las películas.
 *
 * Provee:
 * - Consulta de reseñas por película con cálculo de promedio de estrellas.
 * - Validación y publicación de nuevas reseñas (1 a 5 estrellas + comentario).
 * - Identificación reactiva de la reseña propia del usuario conectado.
 */

import { Injectable, inject, signal, computed } from '@angular/core';
import { ResenaRepository, ResenaItem } from '../repositories/resena.repository';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root',
})
export class ResenaService {
  private readonly resenaRepository = inject(ResenaRepository);
  private readonly authService = inject(AuthService);

  readonly resenas = signal<ResenaItem[]>([]);
  readonly cargando = signal<boolean>(false);
  readonly promedio = signal<number>(0);
  readonly totalResenas = signal<number>(0);

  /**
   * Reseña publicada por el usuario actualmente logueado para la película activa (si existe).
   */
  readonly resenaPropia = computed(() => {
    const usr = this.authService.usuario();
    if (!usr) return null;
    return (
      this.resenas().find(
        (r) =>
          r.perfilId === usr.id ||
          (usr.email && r.usuarioEmail?.toLowerCase().trim() === usr.email.toLowerCase().trim())
      ) || null
    );
  });

  /**
   * Carga las reseñas y estadísticas de una película seleccionada.
   */
  async cargarResenasDePelicula(peliculaId: string, peliculaTitulo?: string): Promise<void> {
    this.cargando.set(true);
    try {
      const items = await this.resenaRepository.obtenerPorPelicula(peliculaId, peliculaTitulo);
      this.resenas.set(items);

      if (items.length > 0) {
        const suma = items.reduce((acc, r) => acc + r.calificacion, 0);
        const prom = Number((suma / items.length).toFixed(1));
        this.promedio.set(prom);
        this.totalResenas.set(items.length);
      } else {
        this.promedio.set(0);
        this.totalResenas.set(0);
      }
    } catch (e) {
      console.error('ResenaService: Error al cargar reseñas:', e);
      this.resenas.set([]);
      this.promedio.set(5.0);
      this.totalResenas.set(0);
    } finally {
      this.cargando.set(false);
    }
  }

  /**
   * Publica o actualiza la reseña del usuario autenticado.
   */
  async publicarResena(
    peliculaId: string,
    calificacion: number,
    comentario: string,
    peliculaTitulo?: string
  ): Promise<{ exito: boolean; mensaje: string }> {
    const usr = this.authService.usuario();
    if (!usr) {
      return {
        exito: false,
        mensaje: 'Debes iniciar sesión para publicar una reseña.',
      };
    }

    if (!calificacion || calificacion < 1 || calificacion > 5) {
      return {
        exito: false,
        mensaje: 'La calificación debe ser de 1 a 5 estrellas.',
      };
    }

    if (!comentario || comentario.trim().length < 5) {
      return {
        exito: false,
        mensaje: 'El comentario debe contener al menos 5 caracteres.',
      };
    }

    this.cargando.set(true);
    try {
      const res = await this.resenaRepository.publicarOActualizar({
        peliculaId,
        perfilId: usr.id,
        calificacion,
        comentario,
        usuarioEmail: usr.email,
      });

      if (res.exito) {
        // Refrescar lista de reseñas
        await this.cargarResenasDePelicula(peliculaId, peliculaTitulo);
        return {
          exito: true,
          mensaje: res.mensaje || '¡Reseña guardada con éxito!',
        };
      } else {
        return {
          exito: false,
          mensaje: res.mensaje || 'Error al guardar la reseña.',
        };
      }
    } catch (e: any) {
      return {
        exito: false,
        mensaje: e?.message || 'Error inesperado al publicar reseña.',
      };
    } finally {
      this.cargando.set(false);
    }
  }

  /**
   * Elimina la reseña del usuario y recalcula estadísticas.
   */
  async eliminarResena(resenaId: string, peliculaId: string, peliculaTitulo?: string): Promise<void> {
    await this.resenaRepository.eliminar(resenaId);
    await this.cargarResenasDePelicula(peliculaId, peliculaTitulo);
  }
}

