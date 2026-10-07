/**
 * ============================================================================
 * Repositorio de Películas (PeliculaRepository) - Patrón MVC / Data Access Layer
 * ============================================================================
 *
 * Propósito:
 * Encapsular el acceso a la tabla 'peliculas' en Supabase PostgreSQL según el
 * esquema relacional del sistema.
 *
 * Mapeo de Columnas del Diagrama ER:
 * - `id`: UUID
 * - `titulo`: Text
 * - `sinopsis`: Text
 * - `duracion_minutos`: Int4
 * - `url_portada`: Text (Póster de la película)
 * - `generos`: Text[] (Arreglo de géneros cinematográficos)
 * - `clasificacion_edad`: Text ('ATP', '+13', '+16', '+18')
 * - `formatos`: Text[] ('2D', '3D', '4D', '5D')
 * - `idiomas`: Text[] ('castellano', 'subtitulada', 'original')
 * - `es_preventa`: Boolean
 * - `precio_preventa`: Numeric
 */

import { Injectable } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import { PeliculaCompleta } from '../services/pelicula.service';

@Injectable({
  providedIn: 'root',
})
export class PeliculaRepository {
  constructor(private supabaseService: SupabaseService) {}

  /**
   * Obtiene todas las películas desde la tabla 'peliculas' en Supabase.
   * Soporta de forma transparente la nomenclatura del diagrama ER.
   */
  async obtenerTodas(): Promise<PeliculaCompleta[]> {
    const { data, error } = await this.supabaseService.clientInstance
      .from('peliculas')
      .select('*');

    if (error || !data) {
      console.warn('PeliculaRepository: Error o tabla vacía en Supabase:', error?.message);
      return [];
    }

    return data.map((item: any) => {
      // Manejo seguro del campo géneros (arreglo o string)
      let generoTexto = 'Acción';
      if (Array.isArray(item.generos) && item.generos.length > 0) {
        generoTexto = item.generos[0];
      } else if (typeof item.generos === 'string') {
        generoTexto = item.generos;
      } else if (item.genero) {
        generoTexto = item.genero;
      }

      return {
        id: item.id,
        titulo: item.titulo || 'Sin título',
        sinopsis: item.sinopsis || 'Sin sinopsis disponible.',
        duracionMinutos: item.duracion_minutos || item.duracionMinutos || 120,
        clasificacionEtaria: item.clasificacion_edad || item.clasificacion_etaria || item.clasificacionEtaria || 'ATP',
        posterUrl: item.url_portada || item.poster_url || item.posterUrl || '',
        bannerUrl: item.banner_url || item.bannerUrl || item.url_portada,
        esPreventa: item.es_preventa ?? item.esPreventa ?? false,
        fechaEstreno: item.fecha_estreno || item.fechaEstreno || new Date().toISOString(),
        genero: generoTexto,
        formatos: Array.isArray(item.formatos) ? item.formatos : ['2D'],
        idiomas: Array.isArray(item.idiomas) ? item.idiomas : ['castellano'],
        espectadoresCount: item.espectadores_count ?? item.espectadoresCount ?? 1200,
        valoracionPromedio: item.valoracion_promedio ?? item.valoracionPromedio ?? 5.0,
      };
    });
  }
}
