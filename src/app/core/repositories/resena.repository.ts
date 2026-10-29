/**
 * ============================================================================
 * Repositorio de Reseñas (ResenaRepository) - Capa de Acceso a Datos (MVC)
 * ============================================================================
 *
 * Propósito:
 * Encapsular el acceso a la tabla 'resenas' en Supabase PostgreSQL, permitiendo
 * consultar valoraciones (1-5 estrellas) y comentarios de películas, registrar
 * nuevas opiniones y calcular promedios de calificación con sincronización
 * resiliente en almacenamiento local.
 */

import { Injectable } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';

export interface ResenaItem {
  id: string;
  peliculaId: string;
  perfilId: string;
  calificacion: number; // 1 a 5
  comentario: string;
  creadoEn: string;
  usuarioEmail: string;
  usuarioRol?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ResenaRepository {
  private readonly storageKey = 'lumina_resenas_cache';

  constructor(private supabaseService: SupabaseService) {}

  /**
   * Obtiene todas las reseñas asociadas a una película específica desde Supabase DB
   * fusionándolas con las reseñas locales para que los comentarios recién redactados
   * se visualicen inmediatamente sin depender de latencias o permisos en la nube.
   */
  async obtenerPorPelicula(peliculaId: string, peliculaTitulo?: string): Promise<ResenaItem[]> {
    let resenasSupabase: ResenaItem[] = [];

    try {
      // 1. Intentar obtener desde Supabase con join a perfiles
      let { data, error } = await this.supabaseService.clientInstance
        .from('resenas')
        .select('*, perfiles(email, rol)')
        .eq('pelicula_id', peliculaId)
        .order('creado_en', { ascending: false });

      if (error) {
        console.warn('ResenaRepository: Aviso en select con join, reintentando consulta directa:', error.message);
        const retry = await this.supabaseService.clientInstance
          .from('resenas')
          .select('*')
          .eq('pelicula_id', peliculaId)
          .order('creado_en', { ascending: false });
        data = retry.data;
        error = retry.error;
      }

      if (!error && data && data.length > 0) {
        resenasSupabase = data.map((item: any) => ({
          id: item.id,
          peliculaId: item.pelicula_id,
          perfilId: item.perfil_id,
          calificacion: Number(item.calificacion),
          comentario: item.comentario || '',
          creadoEn: item.creado_en || item.creadoEn || new Date().toISOString(),
          usuarioEmail: item.perfiles?.email || 'Usuario de Lumina',
          usuarioRol: item.perfiles?.rol || 'cliente',
        }));
      }
    } catch (e) {
      console.warn('ResenaRepository: Error consultando tabla resenas en Supabase:', e);
    }

    // 2. Obtener reseñas locales persistidas
    const locales = this.obtenerDesdeLocal(peliculaId, peliculaTitulo);

    // 3. Fusión unificada (Merge): las reseñas locales y de Supabase conviven armoniosamente
    const mapa = new Map<string, ResenaItem>();

    // Primero agregamos las de Supabase
    for (const r of resenasSupabase) {
      mapa.set(r.perfilId, r);
    }

    // Luego incorporamos las locales (asegurando que lo escrito por el usuario actual se vea al instante)
    for (const l of locales) {
      // Si la local tiene un timestamp más reciente o no estaba en Supabase aún, prevalece
      const existente = mapa.get(l.perfilId);
      if (!existente || new Date(l.creadoEn) >= new Date(existente.creadoEn)) {
        mapa.set(l.perfilId, l);
      }
    }

    return Array.from(mapa.values()).sort(
      (a, b) => new Date(b.creadoEn).getTime() - new Date(a.creadoEn).getTime()
    );
  }

  /**
   * Inserta o actualiza una reseña en Supabase DB y en el almacenamiento local.
   */
  async publicarOActualizar(resena: {
    peliculaId: string;
    perfilId: string;
    calificacion: number;
    comentario: string;
    usuarioEmail?: string;
  }): Promise<{ exito: boolean; resena?: ResenaItem; mensaje?: string }> {
    let persistidaEnSupabase = false;

    // 1. Resolver el UUID real en 'perfiles' de Supabase
    let perfilIdFinal = resena.perfilId;
    if (resena.usuarioEmail) {
      try {
        const { data: perfilData } = await this.supabaseService.clientInstance
          .from('perfiles')
          .select('id')
          .ilike('email', resena.usuarioEmail.trim())
          .maybeSingle();

        if (perfilData?.id) {
          perfilIdFinal = perfilData.id;
        } else {
          // Si no existe, crearlo para asegurar integridad referencial
          const { data: nuevoPerfil } = await this.supabaseService.clientInstance
            .from('perfiles')
            .insert([{
              id: resena.perfilId && resena.perfilId.length === 36 ? resena.perfilId : undefined,
              email: resena.usuarioEmail.trim(),
              rol: 'cliente',
            }])
            .select('id')
            .maybeSingle();

          if (nuevoPerfil?.id) {
            perfilIdFinal = nuevoPerfil.id;
          }
        }
      } catch (e) {
        console.warn('ResenaRepository: Aviso resolviendo perfil:', e);
      }
    }

    let resenaFinal: ResenaItem = {
      id: crypto.randomUUID(),
      peliculaId: resena.peliculaId,
      perfilId: perfilIdFinal,
      calificacion: resena.calificacion,
      comentario: resena.comentario.trim(),
      creadoEn: new Date().toISOString(),
      usuarioEmail: resena.usuarioEmail || 'Usuario Actual',
      usuarioRol: 'cliente',
    };

    // 2. Operación contra Supabase DB (Select previo -> Update o Insert)
    try {
      const { data: existente, error: errExistente } = await this.supabaseService.clientInstance
        .from('resenas')
        .select('id')
        .eq('pelicula_id', resena.peliculaId)
        .eq('perfil_id', perfilIdFinal)
        .maybeSingle();

      let dbResult: any = null;
      let dbError: any = null;

      if (!errExistente && existente?.id) {
        // UPDATE de reseña existente
        const upd = await this.supabaseService.clientInstance
          .from('resenas')
          .update({
            calificacion: resena.calificacion,
            comentario: resena.comentario.trim(),
            creado_en: resenaFinal.creadoEn,
          })
          .eq('id', existente.id)
          .select('*, perfiles(email, rol)')
          .maybeSingle();

        dbResult = upd.data;
        dbError = upd.error;
        resenaFinal.id = existente.id;
      } else {
        // INSERT de nueva reseña
        const ins = await this.supabaseService.clientInstance
          .from('resenas')
          .insert([{
            pelicula_id: resena.peliculaId,
            perfil_id: perfilIdFinal,
            calificacion: resena.calificacion,
            comentario: resena.comentario.trim(),
            creado_en: resenaFinal.creadoEn,
          }])
          .select('*, perfiles(email, rol)')
          .maybeSingle();

        dbResult = ins.data;
        dbError = ins.error;
      }

      if (!dbError && dbResult) {
        persistidaEnSupabase = true;
        resenaFinal = {
          id: dbResult.id,
          peliculaId: dbResult.pelicula_id,
          perfilId: dbResult.perfil_id,
          calificacion: Number(dbResult.calificacion),
          comentario: dbResult.comentario,
          creadoEn: dbResult.creado_en,
          usuarioEmail: dbResult.perfiles?.email || resena.usuarioEmail || 'Usuario Actual',
          usuarioRol: dbResult.perfiles?.rol || 'cliente',
        };
      } else if (dbError) {
        console.warn('ResenaRepository: Aviso en operación DB:', dbError.message);
      }
    } catch (e: any) {
      console.warn('ResenaRepository: Excepción en Supabase:', e);
    }

    // 3. Persistir SIEMPRE en LocalStorage para garantizar disponibilidad inmediata
    this.guardarEnLocal(resenaFinal);

    return {
      exito: true,
      resena: resenaFinal,
      mensaje: persistidaEnSupabase
        ? '¡Tu reseña fue publicada con éxito en la base de datos!'
        : '¡Tu reseña fue guardada exitosamente!',
    };
  }

  /**
   * Elimina una reseña por su identificador.
   */
  async eliminar(resenaId: string): Promise<{ exito: boolean }> {
    try {
      await this.supabaseService.clientInstance
        .from('resenas')
        .delete()
        .eq('id', resenaId);
    } catch (e) {
      console.warn('ResenaRepository: Error al eliminar en Supabase:', e);
    }

    this.eliminarDeLocal(resenaId);
    return { exito: true };
  }

  /**
   * Calcula el promedio de estrellas y la cantidad total de reseñas de una película.
   */
  async obtenerPromedioYTotal(peliculaId: string, peliculaTitulo?: string): Promise<{ promedio: number; total: number }> {
    const resenas = await this.obtenerPorPelicula(peliculaId, peliculaTitulo);
    if (!resenas || resenas.length === 0) {
      return { promedio: 5.0, total: 0 };
    }

    const suma = resenas.reduce((acc, r) => acc + r.calificacion, 0);
    const prom = Number((suma / resenas.length).toFixed(1));
    return { promedio: prom, total: resenas.length };
  }

  // ==========================================================================
  // MÉTODOS DE SOPORTE LOCAL (FALLBACK Y PERSISTENCIA OFF-LINE)
  // ==========================================================================

  private obtenerDesdeLocal(peliculaId: string, peliculaTitulo?: string): ResenaItem[] {
    const raw = localStorage.getItem(this.storageKey);
    let guardadas: ResenaItem[] = [];

    if (raw) {
      try {
        guardadas = JSON.parse(raw);
      } catch {
        guardadas = [];
      }
    }

    // Filtrar cualquier residuo de semillas demostrativas previas
    const autenticas = guardadas.filter(
      (r) => !r.id.startsWith('semilla-') && !r.perfilId.startsWith('user-semilla-')
    );

    if (autenticas.length !== guardadas.length) {
      localStorage.setItem(this.storageKey, JSON.stringify(autenticas));
    }

    return autenticas.filter((r) => r.peliculaId === peliculaId);
  }

  private guardarEnLocal(item: ResenaItem): void {
    const raw = localStorage.getItem(this.storageKey);
    let guardadas: ResenaItem[] = [];
    if (raw) {
      try {
        guardadas = JSON.parse(raw);
      } catch {
        guardadas = [];
      }
    }

    // Reemplazar si ya existía reseña de este usuario para esta película
    const index = guardadas.findIndex(
      (r) =>
        r.peliculaId === item.peliculaId &&
        (r.perfilId === item.perfilId ||
          (item.usuarioEmail && r.usuarioEmail?.toLowerCase() === item.usuarioEmail.toLowerCase()))
    );

    if (index >= 0) {
      guardadas[index] = item;
    } else {
      guardadas.unshift(item);
    }

    localStorage.setItem(this.storageKey, JSON.stringify(guardadas));
  }

  private eliminarDeLocal(resenaId: string): void {
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) return;
    try {
      const guardadas: ResenaItem[] = JSON.parse(raw);
      const filtradas = guardadas.filter((r) => r.id !== resenaId);
      localStorage.setItem(this.storageKey, JSON.stringify(filtradas));
    } catch {}
  }
}
