/**
 * ============================================================================
 * Repositorio de Propuestas de Películas (PropuestaRepository) - Lumina Cine
 * ============================================================================
 *
 * Implementa el acceso a datos para RF-18 / RN-18 (Propuestas de la Comunidad).
 * Conecta con Supabase ('propuestas_peliculas') con resguardo automático en LocalStorage
 * para garantizar alta resiliencia y funcionamiento autónomo continuo.
 */

import { Injectable } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import { PropuestaPelicula, CrearPropuestaDto } from '../models/propuesta.model';

const STORAGE_KEY = 'lumina_propuestas_db';

const MOCK_PROPUESTAS_SEMILLA: PropuestaPelicula[] = [
  {
    id: 'prop-semilla-001',
    usuarioId: 'usr-demo-1',
    usuarioNombre: 'Carlos Mendez',
    usuarioEmail: 'carlos.mendez@example.com',
    titulo: 'Interstellar (Reestreno IMAX)',
    sinopsis: 'Un grupo de científicos y astronautas viaja a través de un agujero de gusano en el espacio para encontrar un nuevo hogar para la humanidad.',
    justificacion: 'Es una obra maestra que merece verse en pantalla gigante con el sistema de sonido del cine. Muchos fanáticos nos quedamos sin verla en su estreno original.',
    estado: 'pendiente',
    fechaCreacion: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'prop-semilla-002',
    usuarioId: 'usr-demo-2',
    usuarioNombre: 'Sofía Valenzuela',
    usuarioEmail: 'sofia.v@example.com',
    titulo: 'El Laberinto del Fauno',
    sinopsis: 'En la España de 1944 de la posguerra, la joven Ofelia descubre un misterioso laberinto guiada por un fauno.',
    justificacion: 'Un clásico de culto de Guillermo del Toro ideal para el ciclo de cine fantástico de trasnoche.',
    estado: 'aprobada',
    fechaCreacion: new Date(Date.now() - 86400000 * 5).toISOString(),
    fechaResolucion: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'prop-semilla-003',
    usuarioId: 'usr-demo-3',
    usuarioNombre: 'Lucas Benitez',
    usuarioEmail: 'lucas.b@example.com',
    titulo: 'Pulp Fiction',
    sinopsis: 'Historias entrelazadas de criminales, gángsters y un boxeador en Los Ángeles.',
    justificacion: 'Excelente para una función especial retro con temática de los 90s.',
    estado: 'rechazada',
    motivoRechazo: 'Derechos de exhibición no disponibles para la temporada actual.',
    fechaCreacion: new Date(Date.now() - 86400000 * 7).toISOString(),
    fechaResolucion: new Date(Date.now() - 86400000 * 6).toISOString(),
  },
];

@Injectable({
  providedIn: 'root',
})
export class PropuestaRepository {
  constructor(private supabaseService: SupabaseService) {
    this.inicializarStorageLocal();
  }

  private inicializarStorageLocal(): void {
    try {
      const actual = localStorage.getItem(STORAGE_KEY);
      if (!actual) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(MOCK_PROPUESTAS_SEMILLA));
      }
    } catch {
      // Ignorar entornos sin acceso a localStorage
    }
  }

  private obtenerDelStorageLocal(): PropuestaPelicula[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) return [...MOCK_PROPUESTAS_SEMILLA];
      return JSON.parse(data);
    } catch {
      return [...MOCK_PROPUESTAS_SEMILLA];
    }
  }

  private guardarEnStorageLocal(propuestas: PropuestaPelicula[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(propuestas));
    } catch (e) {
      console.warn('PropuestaRepository: Error al escribir en LocalStorage:', e);
    }
  }

  /**
   * Obtiene todas las propuestas registradas en el sistema (para el panel admin).
   */
  async obtenerTodas(): Promise<PropuestaPelicula[]> {
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('propuestas_peliculas')
        .select('*')
        .order('created_at', { ascending: false });

      if (error || !data || data.length === 0) {
        return this.obtenerDelStorageLocal().sort(
          (a, b) => new Date(b.fechaCreacion).getTime() - new Date(a.fechaCreacion).getTime()
        );
      }

      return data.map((item: any) => this.mapearDesdeSupabase(item));
    } catch {
      return this.obtenerDelStorageLocal().sort(
        (a, b) => new Date(b.fechaCreacion).getTime() - new Date(a.fechaCreacion).getTime()
      );
    }
  }

  /**
   * Obtiene todas las propuestas enviadas por un usuario específico.
   */
  async obtenerPorUsuario(usuarioId: string): Promise<PropuestaPelicula[]> {
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('propuestas_peliculas')
        .select('*')
        .eq('usuario_id', usuarioId)
        .order('created_at', { ascending: false });

      if (error || !data || data.length === 0) {
        return this.obtenerDelStorageLocal()
          .filter((p) => p.usuarioId === usuarioId)
          .sort((a, b) => new Date(b.fechaCreacion).getTime() - new Date(a.fechaCreacion).getTime());
      }

      return data.map((item: any) => this.mapearDesdeSupabase(item));
    } catch {
      return this.obtenerDelStorageLocal()
        .filter((p) => p.usuarioId === usuarioId)
        .sort((a, b) => new Date(b.fechaCreacion).getTime() - new Date(a.fechaCreacion).getTime());
    }
  }

  /**
   * Obtiene la propuesta activa en estado 'pendiente' del usuario si existe (RN-18.2).
   */
  async obtenerPendienteUsuario(usuarioId: string): Promise<PropuestaPelicula | null> {
    const listado = await this.obtenerPorUsuario(usuarioId);
    return listado.find((p) => p.estado === 'pendiente') || null;
  }

  /**
   * Crea una nueva propuesta tras validar reglas de negocio (RN-18.1, RN-18.2, RN-18.3).
   */
  async crearPropuesta(
    dto: CrearPropuestaDto
  ): Promise<{ exito: boolean; mensaje: string; propuesta?: PropuestaPelicula }> {
    // Validaciones de longitud (RN-18.3)
    const titulo = dto.titulo.trim();
    const sinopsis = dto.sinopsis.trim();
    const justificacion = dto.justificacion.trim();

    if (titulo.length < 2 || titulo.length > 120) {
      return { exito: false, mensaje: 'El título debe tener entre 2 y 120 caracteres.' };
    }
    if (sinopsis.length < 10 || sinopsis.length > 600) {
      return { exito: false, mensaje: 'La sinopsis debe tener entre 10 y 600 caracteres.' };
    }
    if (justificacion.length < 10 || justificacion.length > 600) {
      return { exito: false, mensaje: 'El motivo / justificación debe tener entre 10 y 600 caracteres.' };
    }

    // Regla RN-18.2: Solo una propuesta en estado 'pendiente' a la vez
    const pendiente = await this.obtenerPendienteUsuario(dto.usuarioId);
    if (pendiente) {
      return {
        exito: false,
        mensaje: 'Ya tenés una propuesta en estado pendiente en revisión. Podrás enviar otra cuando sea resuelta.',
      };
    }

    const nuevaPropuesta: PropuestaPelicula = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'prop-' + Date.now(),
      usuarioId: dto.usuarioId,
      usuarioNombre: dto.usuarioNombre,
      usuarioEmail: dto.usuarioEmail,
      titulo,
      sinopsis,
      justificacion,
      estado: 'pendiente',
      fechaCreacion: new Date().toISOString(),
    };

    // Intentar inserción en Supabase
    try {
      const { error } = await this.supabaseService.clientInstance.from('propuestas_peliculas').insert({
        id: nuevaPropuesta.id,
        usuario_id: nuevaPropuesta.usuarioId,
        usuario_nombre: nuevaPropuesta.usuarioNombre,
        usuario_email: nuevaPropuesta.usuarioEmail,
        titulo: nuevaPropuesta.titulo,
        sinopsis: nuevaPropuesta.sinopsis,
        justificacion: nuevaPropuesta.justificacion,
        estado: 'pendiente',
        created_at: nuevaPropuesta.fechaCreacion,
      });

      if (error) {
        console.warn('PropuestaRepository: Error Supabase, resguardando localmente:', error.message);
      }
    } catch (e) {
      console.warn('PropuestaRepository: Excepción Supabase, usando LocalStorage:', e);
    }

    // Persistir siempre en LocalStorage para redundancia
    const locales = this.obtenerDelStorageLocal();
    locales.unshift(nuevaPropuesta);
    this.guardarEnStorageLocal(locales);

    return {
      exito: true,
      mensaje: '¡Tu propuesta fue enviada con éxito! El equipo de programación del cine la evaluará a la brevedad.',
      propuesta: nuevaPropuesta,
    };
  }

  /**
   * Aprueba una propuesta (RN-18.4).
   */
  async aprobarPropuesta(id: string): Promise<{ exito: boolean; mensaje: string }> {
    const ahora = new Date().toISOString();

    try {
      await this.supabaseService.clientInstance
        .from('propuestas_peliculas')
        .update({
          estado: 'aprobada',
          fecha_resolucion: ahora,
          updated_at: ahora,
        })
        .eq('id', id);
    } catch (e) {
      console.warn('PropuestaRepository: Fallback Supabase aprobar:', e);
    }

    const locales = this.obtenerDelStorageLocal();
    const item = locales.find((p) => p.id === id);
    if (item) {
      item.estado = 'aprobada';
      item.fechaResolucion = ahora;
      this.guardarEnStorageLocal(locales);
    }

    return { exito: true, mensaje: 'Propuesta aprobada con éxito.' };
  }

  /**
   * Rechaza una propuesta indicando motivo opcional (RN-18.4).
   */
  async rechazarPropuesta(id: string, motivo?: string): Promise<{ exito: boolean; mensaje: string }> {
    const ahora = new Date().toISOString();

    try {
      await this.supabaseService.clientInstance
        .from('propuestas_peliculas')
        .update({
          estado: 'rechazada',
          motivo_rechazo: motivo || null,
          fecha_resolucion: ahora,
          updated_at: ahora,
        })
        .eq('id', id);
    } catch (e) {
      console.warn('PropuestaRepository: Fallback Supabase rechazar:', e);
    }

    const locales = this.obtenerDelStorageLocal();
    const item = locales.find((p) => p.id === id);
    if (item) {
      item.estado = 'rechazada';
      item.motivoRechazo = motivo || null;
      item.fechaResolucion = ahora;
      this.guardarEnStorageLocal(locales);
    }

    return { exito: true, mensaje: 'Propuesta rechazada exitosamente.' };
  }

  private mapearDesdeSupabase(item: any): PropuestaPelicula {
    return {
      id: item.id,
      usuarioId: item.usuario_id || item.usuarioId,
      usuarioNombre: item.usuario_nombre || item.usuarioNombre || 'Espectador',
      usuarioEmail: item.usuario_email || item.usuarioEmail || '',
      titulo: item.titulo || '',
      sinopsis: item.sinopsis || '',
      justificacion: item.justificacion || '',
      estado: item.estado || 'pendiente',
      motivoRechazo: item.motivo_rechazo || item.motivoRechazo || null,
      fechaCreacion: item.created_at || item.fechaCreacion || new Date().toISOString(),
      fechaResolucion: item.fecha_resolucion || item.fechaResolucion || null,
    };
  }
}
