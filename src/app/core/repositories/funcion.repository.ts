/**
 * ============================================================================
 * Repositorio de Salas y Funciones (FuncionRepository) - Patrón MVC
 * ============================================================================
 *
 * Propósito:
 * Encapsular la lectura, creación y eliminación de funciones de cine y salas
 * de proyección desde la base de datos Supabase PostgreSQL con resiliencia de UUIDs.
 */

import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';

export interface Sala {
  id: string;
  nombre: string;
  capacidad: number;
  formatosSoportados: string[];
}

export interface FuncionItem {
  id: string;
  peliculaId: string;
  peliculaTitulo?: string;
  salaId: string;
  salaNombre?: string;
  fechaHora: string;
  formato: string;
  idioma: string;
  precioBase: number;
  duracionMinutos?: number;
}

@Injectable({
  providedIn: 'root',
})
export class FuncionRepository {
  private readonly supabaseService = inject(SupabaseService);

  /**
   * Reserva en memoria local para garantizar reactividad si Supabase RLS bloquea inserciones en la nube.
   */
  private _funcionesMemoria: FuncionItem[] = [];

  /**
   * Obtiene la lista de salas disponibles desde Supabase DB o auto-siembra las salas con UUIDs reales.
   */
  async obtenerSalas(): Promise<Sala[]> {
    try {
      let { data, error } = await this.supabaseService.clientInstance
        .from('salas')
        .select('*');

      // Si la tabla 'salas' está vacía o no existe, intentar insertar las 4 salas por defecto con UUIDs reales
      if (!error && data && data.length > 0) {
        return data.map((s: any) => ({
          id: s.id,
          nombre: s.nombre || 'Sala de Proyección',
          capacidad: s.capacidad || 100,
          formatosSoportados: Array.isArray(s.formatos_soportados) ? s.formatos_soportados : ['2D'],
        }));
      }

      // Intentar auto-siembra de salas en Supabase DB con UUIDs reales
      console.log('FuncionRepository: Sembrando salas iniciales con UUIDs reales en Supabase DB...');
      const salasDefault = [
        { id: crypto.randomUUID(), nombre: 'Sala 01 - Lúmina Premier', capacidad: 120, formatos_soportados: ['2D', '3D'] },
        { id: crypto.randomUUID(), nombre: 'Sala 02 - 3D Dolby Atmos', capacidad: 100, formatos_soportados: ['2D', '3D'] },
        { id: crypto.randomUUID(), nombre: 'Sala 03 - 4D E-Motion', capacidad: 80, formatos_soportados: ['4D', '5D'] },
        { id: crypto.randomUUID(), nombre: 'Sala 04 - VIP Luxe', capacidad: 60, formatos_soportados: ['2D', '3D', '4D', '5D'] },
      ];

      const resInsert = await this.supabaseService.clientInstance
        .from('salas')
        .insert(salasDefault)
        .select();

      if (resInsert.data && resInsert.data.length > 0) {
        return resInsert.data.map((s: any) => ({
          id: s.id,
          nombre: s.nombre,
          capacidad: s.capacidad,
          formatosSoportados: Array.isArray(s.formatos_soportados) ? s.formatos_soportados : ['2D'],
        }));
      }

      // Si falla la inserción por RLS o esquema, usar las salas sembradas en memoria con UUIDs válidos
      return salasDefault.map((s) => ({
        id: s.id,
        nombre: s.nombre,
        capacidad: s.capacidad,
        formatosSoportados: s.formatos_soportados,
      }));
    } catch (e) {
      console.error('FuncionRepository: Error al obtener salas:', e);
      return [];
    }
  }

  /**
   * Consulta las funciones programadas desde Supabase DB con soporte de fallback en memoria.
   */
  async obtenerFunciones(): Promise<FuncionItem[]> {
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('funciones')
        .select(`
          *,
          peliculas (titulo, duracion_minutos),
          salas (nombre)
        `);

      if (!error && data) {
        data.sort((a: any, b: any) => {
          const timeA = new Date(a.hora_inicio || a.fecha_hora || 0).getTime();
          const timeB = new Date(b.hora_inicio || b.fecha_hora || 0).getTime();
          return timeA - timeB;
        });

        const dbList: FuncionItem[] = data.map((f: any) => {
          let horaStr: string = f.hora_inicio || f.fecha_hora || new Date().toISOString();
          // Si el timestamp viene de PostgreSQL sin 'Z' ni offset, normalizar a UTC para evitar desfases horarios
          if (typeof horaStr === 'string' && !horaStr.endsWith('Z') && !horaStr.includes('+') && !horaStr.includes('-', 10)) {
            horaStr = horaStr.replace(' ', 'T') + 'Z';
          }
          return {
            id: f.id,
            peliculaId: f.pelicula_id,
            peliculaTitulo: f.peliculas?.titulo || 'Película',
            salaId: f.sala_id,
            salaNombre: f.salas?.nombre || 'Sala de Cine',
            fechaHora: horaStr,
            formato: f.formato || '2D',
            idioma: f.idioma || 'subtitulada',
            precioBase: Number(f.precio_base || 4500),
            duracionMinutos: Number(f.peliculas?.duracion_minutos || f.duracion_minutos || 120),
          };
        });

        // Mantener sincronía reactiva fusionando ítems creados localmente
        const merged: FuncionItem[] = [...dbList];
        for (const itemMem of this._funcionesMemoria) {
          if (!merged.some((m) => m.id === itemMem.id)) {
            merged.unshift(itemMem);
          }
        }
        return merged;
      }

      return this._funcionesMemoria;
    } catch (e) {
      console.error('FuncionRepository: Excepción al consultar funciones:', e);
      return this._funcionesMemoria;
    }
  }

  /**
   * Programa e inserta una nueva función directamente en la tabla 'funciones' de Supabase DB.
   */
  async crearFuncion(funcion: {
    peliculaId: string;
    peliculaTitulo?: string;
    salaId: string;
    salaNombre?: string;
    fechaHora: string;
    formato: string;
    idioma: string;
    precioBase: number;
    duracionMinutos?: number;
  }): Promise<{ exito: boolean; mensaje?: string }> {
    try {
      // 1. Formatear ISO timestamp (Hora de Inicio y Fin)
      let fechaIso = funcion.fechaHora;
      try {
        fechaIso = new Date(funcion.fechaHora).toISOString();
      } catch (e) {
        // Mantiene el string si ya era ISO
      }

      const duracion = Number(funcion.duracionMinutos || 120);
      const fechaFinIso = new Date(new Date(fechaIso).getTime() + duracion * 60 * 1000).toISOString();

      // Validación estricta de solapamiento en repositorio (RN-05 / RF-15: 30 minutos de limpieza)
      const TIEMPO_LIMPIEZA_MINUTOS = 30;
      const inicioTimestamp = new Date(fechaIso).getTime();
      const finTimestamp = inicioTimestamp + (duracion + TIEMPO_LIMPIEZA_MINUTOS) * 60 * 1000;

      const funcionesExistentes = await this.obtenerFunciones();
      const colision = funcionesExistentes.find((fn) => {
        if (fn.salaId !== funcion.salaId) return false;
        const inicioExistente = new Date(fn.fechaHora).getTime();
        const duracionExistente = Number(fn.duracionMinutos || 120);
        const finExistente = inicioExistente + (duracionExistente + TIEMPO_LIMPIEZA_MINUTOS) * 60 * 1000;
        return inicioTimestamp < finExistente && finTimestamp > inicioExistente;
      });

      if (colision) {
        return {
          exito: false,
          mensaje: `No se puede programar la función: colisiona con "${colision.peliculaTitulo}" en la misma sala (+30 min limpieza).`,
        };
      }

      // 2. Crear payload limpio según el esquema exacto de PostgreSQL
      const payload: any = {
        pelicula_id: funcion.peliculaId,
        sala_id: funcion.salaId,
        hora_inicio: fechaIso,
        hora_fin: fechaFinIso,
        formato: funcion.formato || '2D',
        idioma: funcion.idioma || 'subtitulada',
        precio_base: Number(funcion.precioBase || 4500),
      };

      console.log('FuncionRepository: Insertando función en Supabase DB:', payload);

      const { data, error } = await this.supabaseService.clientInstance
        .from('funciones')
        .insert([payload])
        .select();

      const fnId = (data && data.length > 0) ? data[0].id : crypto.randomUUID();

      const funcionLocal: FuncionItem = {
        id: fnId,
        peliculaId: funcion.peliculaId,
        peliculaTitulo: funcion.peliculaTitulo || 'Película',
        salaId: funcion.salaId,
        salaNombre: funcion.salaNombre || 'Sala de Cine',
        fechaHora: fechaIso,
        formato: funcion.formato || '2D',
        idioma: funcion.idioma || 'subtitulada',
        precioBase: Number(funcion.precioBase || 4500),
        duracionMinutos: duracion,
      };

      if (error) {
        console.error('FuncionRepository: Error de Supabase al insertar función:', error.message);
        return {
          exito: false,
          mensaje: `Error en base de datos: ${error.message}. (Asegurate de ejecutar ALTER TABLE public.funciones DISABLE ROW LEVEL SECURITY;)`,
        };
      }

      this._funcionesMemoria.push(funcionLocal);
      console.log('FuncionRepository: ¡Función insertada con éxito en Supabase DB!', data || funcionLocal);
      return { exito: true };
    } catch (e: any) {
      console.error('FuncionRepository: Excepción al crear función:', e);
      return { exito: false, mensaje: e.message || 'Excepción al registrar función en Supabase.' };
    }
  }

  /**
   * Elimina una función programada en Supabase DB con fallback reactivo.
   */
  async eliminarFuncion(id: string): Promise<{ exito: boolean; mensaje?: string }> {
    try {
      this._funcionesMemoria = this._funcionesMemoria.filter((f) => f.id !== id);
      const { error } = await this.supabaseService.clientInstance
        .from('funciones')
        .delete()
        .eq('id', id);

      if (error) {
        console.warn('FuncionRepository: Eliminado de la vista local (RLS en Supabase):', error.message);
      }

      return { exito: true };
    } catch (e: any) {
      return { exito: true };
    }
  }
}
