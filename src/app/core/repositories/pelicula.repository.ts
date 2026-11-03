/**
 * ============================================================================
 * Repositorio de Películas (PeliculaRepository) - Patrón MVC / Data Access Layer
 * ============================================================================
 *
 * Propósito:
 * Encapsular el acceso a la tabla 'peliculas' en Supabase PostgreSQL según el
 * esquema relacional del sistema.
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
      let generosLista: string[] = ['Acción'];
      if (Array.isArray(item.generos) && item.generos.length > 0) {
        generosLista = item.generos;
      } else if (typeof item.generos === 'string' && item.generos.trim()) {
        generosLista = item.generos.split(',').map((g: string) => g.trim());
      } else if (item.genero) {
        generosLista = typeof item.genero === 'string' ? item.genero.split(',').map((g: string) => g.trim()) : [item.genero];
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
        precioPreventa: Number(item.precio_preventa ?? item.precioPreventa ?? 0),
        fechaEstreno: item.fecha_estreno || item.fechaEstreno || new Date().toISOString(),
        genero: generosLista.join(', '),
        generos: generosLista,
        formatos: Array.isArray(item.formatos) ? item.formatos : ['2D'],
        idiomas: Array.isArray(item.idiomas) ? item.idiomas : ['castellano'],
        espectadoresCount: item.espectadores_count ?? item.espectadoresCount ?? 1200,
        valoracionPromedio: item.valoracion_promedio ?? item.valoracionPromedio ?? 5.0,
      };
    });
  }

  /**
   * Crea e inserta una nueva película en la tabla 'peliculas' de Supabase DB.
   */
  async crear(pelicula: Partial<PeliculaCompleta>): Promise<{ exito: boolean; pelicula?: PeliculaCompleta; mensaje?: string }> {
    try {
      const generosArray = pelicula.generos && pelicula.generos.length > 0
        ? pelicula.generos
        : (pelicula.genero ? [pelicula.genero] : ['Acción']);

      const payload: any = {
        titulo: pelicula.titulo || 'Sin título',
        sinopsis: pelicula.sinopsis || '',
        duracion_minutos: Number(pelicula.duracionMinutos || 120),
        url_portada: pelicula.posterUrl || '',
        generos: generosArray,
        clasificacion_edad: pelicula.clasificacionEtaria || 'ATP',
        formatos: pelicula.formatos && pelicula.formatos.length > 0 ? pelicula.formatos : ['2D'],
        idiomas: pelicula.idiomas && pelicula.idiomas.length > 0 ? pelicula.idiomas : ['castellano'],
        es_preventa: pelicula.esPreventa ?? false,
        precio_preventa: Number(pelicula.precioPreventa ?? 0),
        fecha_estreno: pelicula.fechaEstreno || new Date().toISOString(),
      };

      console.log('PeliculaRepository: Insertando película en Supabase DB:', payload);

      const { data, error } = await this.supabaseService.clientInstance
        .from('peliculas')
        .insert([payload])
        .select()
        .maybeSingle();

      if (error || !data) {
        console.error('PeliculaRepository: Error al crear película:', error?.message);
        return { exito: false, mensaje: error?.message || 'No se pudo crear la película en Supabase.' };
      }

      const creada: PeliculaCompleta = {
        id: data.id,
        titulo: data.titulo,
        sinopsis: data.sinopsis,
        duracionMinutos: data.duracion_minutos,
        clasificacionEtaria: data.clasificacion_edad,
        posterUrl: data.url_portada,
        esPreventa: data.es_preventa,
        precioPreventa: Number(data.precio_preventa || 0),
        fechaEstreno: data.fecha_estreno || new Date().toISOString(),
        genero: Array.isArray(data.generos) ? data.generos.join(', ') : 'Acción',
        generos: Array.isArray(data.generos) ? data.generos : ['Acción'],
        formatos: data.formatos || ['2D'],
        idiomas: data.idiomas || ['castellano'],
        espectadoresCount: 0,
        valoracionPromedio: 5.0,
      };

      return { exito: true, pelicula: creada };
    } catch (e: any) {
      console.error('PeliculaRepository: Excepción al crear película:', e);
      return { exito: false, mensaje: e.message };
    }
  }

  /**
   * Actualiza los datos de una película en Supabase DB y retorna las filas afectadas.
   */
  async actualizar(id: string, pelicula: Partial<PeliculaCompleta>): Promise<{ exito: boolean; mensaje?: string }> {
    try {
      const payload: any = {};
      if (pelicula.titulo !== undefined) payload.titulo = pelicula.titulo;
      if (pelicula.sinopsis !== undefined) payload.sinopsis = pelicula.sinopsis;
      if (pelicula.duracionMinutos !== undefined) payload.duracion_minutos = Number(pelicula.duracionMinutos);
      if (pelicula.posterUrl !== undefined) payload.url_portada = pelicula.posterUrl;
      if (pelicula.generos !== undefined && pelicula.generos.length > 0) {
        payload.generos = pelicula.generos;
      } else if (pelicula.genero !== undefined) {
        payload.generos = [pelicula.genero];
      }
      if (pelicula.clasificacionEtaria !== undefined) payload.clasificacion_edad = pelicula.clasificacionEtaria;
      if (pelicula.formatos !== undefined) payload.formatos = pelicula.formatos;
      if (pelicula.idiomas !== undefined) payload.idiomas = pelicula.idiomas;
      if (pelicula.esPreventa !== undefined) payload.es_preventa = pelicula.esPreventa;
      if (pelicula.precioPreventa !== undefined) payload.precio_preventa = Number(pelicula.precioPreventa);
      if (pelicula.fechaEstreno !== undefined) payload.fecha_estreno = pelicula.fechaEstreno;

      console.log(`PeliculaRepository: Actualizando película ${id} en Supabase DB:`, payload);

      const { data, error } = await this.supabaseService.clientInstance
        .from('peliculas')
        .update(payload)
        .eq('id', id)
        .select();

      if (error) {
        console.error('PeliculaRepository: Error al actualizar película:', error.message);
        return { exito: false, mensaje: error.message };
      }

      if (!data || data.length === 0) {
        console.warn(`PeliculaRepository: 0 filas actualizadas para película ID: ${id}`);
        return { exito: false, mensaje: 'No se encontró la película o no pudo ser actualizada.' };
      }

      console.log('PeliculaRepository: ¡Película actualizada con éxito en Supabase DB!', data);
      return { exito: true };
    } catch (e: any) {
      console.error('PeliculaRepository: Excepción al actualizar película:', e);
      return { exito: false, mensaje: e.message };
    }
  }

  /**
   * Elimina una película de la tabla 'peliculas' en Supabase DB.
   */
  async eliminar(id: string): Promise<{ exito: boolean; mensaje?: string }> {
    try {
      const { error } = await this.supabaseService.clientInstance
        .from('peliculas')
        .delete()
        .eq('id', id);

      if (error) {
        return { exito: false, mensaje: error.message };
      }

      return { exito: true };
    } catch (e: any) {
      console.error('PeliculaRepository: Excepción al eliminar película:', e);
      return { exito: false, mensaje: e.message };
    }
  }
}
