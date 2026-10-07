/**
 * ============================================================================
 * Servicio de Películas y Cartelera (PeliculaService) - Capa de Servicio MVC
 * ============================================================================
 *
 * Propósito:
 * Administrar el estado reactivo del catálogo de películas y la lógica de negocio
 * (búsqueda en tiempo real, filtros cruzados y Top 3 de popularidad), consumiendo
 * los datos provenientes exclusivamente de `PeliculaRepository` sin consultas directas
 * a la base de datos.
 *
 * Arquitectura MVC:
 * - Capa de Servicio / Controlador Dominio.
 * - Consume `PeliculaRepository` (Data Access Layer).
 * - Expone Angular Signals a los componentes (Capa de Vista).
 */

import { Injectable, signal, computed } from '@angular/core';
import { PeliculaRepository } from '../repositories/pelicula.repository';
import { ClasificacionEtaria, FormatoProyeccion } from '../models/database.types';

export interface PeliculaCompleta {
  id: string;
  titulo: string;
  sinopsis: string;
  duracionMinutos: number;
  clasificacionEtaria: ClasificacionEtaria;
  posterUrl: string;
  bannerUrl?: string;
  esPreventa: boolean;
  fechaEstreno: string;
  genero: string;
  formatos: FormatoProyeccion[];
  idiomas: ('castellano' | 'original' | 'subtitulada')[];
  espectadoresCount: number;
  valoracionPromedio: number;
}

@Injectable({
  providedIn: 'root',
})
export class PeliculaService {
  /**
   * Signal interna para el catálogo de películas.
   */
  private readonly _peliculas = signal<PeliculaCompleta[]>([]);

  /**
   * Signals reactivas para la barra de búsqueda y filtros cruzados.
   */
  readonly busquedaQuery = signal<string>('');
  readonly filtroGenero = signal<string>('todos');
  readonly filtroFormato = signal<string>('todos');
  readonly filtroClasificacion = signal<string>('todos');
  readonly filtroIdioma = signal<string>('todos');

  /**
   * Estado de carga de datos.
   */
  readonly cargando = signal<boolean>(false);

  constructor(private peliculaRepository: PeliculaRepository) {
    this.cargarPeliculas();
  }

  /**
   * Algoritmo de filtrado reactivo cruzado (RF-05).
   */
  readonly peliculasFiltradas = computed(() => {
    const lista = this._peliculas();
    const query = this.busquedaQuery().toLowerCase().trim();
    const genero = this.filtroGenero().toLowerCase();
    const formato = this.filtroFormato().toLowerCase();
    const clasificacion = this.filtroClasificacion();
    const idioma = this.filtroIdioma().toLowerCase();

    return lista.filter((peli) => {
      // 1. Búsqueda por texto en título o sinopsis
      const coincideTexto =
        !query ||
        peli.titulo.toLowerCase().includes(query) ||
        peli.sinopsis.toLowerCase().includes(query);

      // 2. Filtro por Género
      const coincideGenero =
        genero === 'todos' ||
        (peli.genero && peli.genero.toLowerCase().includes(genero));

      // 3. Filtro por Formato de Proyección
      const coincideFormato =
        formato === 'todos' ||
        (Array.isArray(peli.formatos) &&
          peli.formatos.some((f) => f.toLowerCase() === formato));

      // 4. Filtro por Clasificación Etaria
      const coincideClasificacion =
        clasificacion === 'todos' || peli.clasificacionEtaria === clasificacion;

      // 5. Filtro por Idioma o Subtítulos
      const coincideIdioma =
        idioma === 'todos' ||
        (Array.isArray(peli.idiomas) &&
          peli.idiomas.some((i) => i.toLowerCase() === idioma));

      return (
        coincideTexto &&
        coincideGenero &&
        coincideFormato &&
        coincideClasificacion &&
        coincideIdioma
      );
    });
  });

  /**
   * Top 3 dinámico de películas más populares (RF-06).
   */
  readonly top3Populares = computed(() => {
    const copia = [...this._peliculas()];
    return copia
      .sort((a, b) => b.espectadoresCount - a.espectadoresCount)
      .slice(0, 3);
  });

  /**
   * Carga la lista de películas invocando a `PeliculaRepository`.
   * Cumple con la arquitectura MVC sin consultas directas a la DB en este método.
   */
  async cargarPeliculas(): Promise<void> {
    this.cargando.set(true);

    try {
      const peliculas = await this.peliculaRepository.obtenerTodas();
      this._peliculas.set(peliculas);
    } catch (e) {
      console.error('PeliculaService: Error al invocar al repositorio:', e);
      this._peliculas.set([]);
    } finally {
      this.cargando.set(false);
    }
  }
}
