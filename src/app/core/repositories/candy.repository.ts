/**
 * ============================================================================
 * Repositorio de Candy Bar (CandyRepository) - Patrón MVC / Data Access Layer
 * ============================================================================
 *
 * Propósito:
 * Encapsular el acceso a la tabla 'productos_candy' en Supabase PostgreSQL según el
 * esquema del diagrama ER y soportando el catálogo de canje de puntos (RN-08 Corregido).
 */

import { Injectable } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import { CandyItem } from '../services/candy.service';

@Injectable({
  providedIn: 'root',
})
export class CandyRepository {
  constructor(private supabaseService: SupabaseService) {}

  /**
   * Consulta los productos de la tabla 'productos_candy' en Supabase.
   */
  async obtenerTodos(): Promise<CandyItem[]> {
    try {
      let response = await this.supabaseService.clientInstance
        .from('productos_candy')
        .select('*');

      if (response.error || !response.data || response.data.length === 0) {
        const altResponse = await this.supabaseService.clientInstance
          .from('candy_bar')
          .select('*');

        if (altResponse.data && altResponse.data.length > 0) {
          response = altResponse;
        }
      }

      if (response.error || !response.data) {
        if (response.error) {
          console.warn('CandyRepository: Error al consultar Supabase:', response.error.message);
        }
        return [];
      }

      return response.data.map((item: any) => {
        const precio = Number(item.precio ?? item.precio_ars ?? item.precioArs ?? 0);
        const puntosCanje = Number(
          item.puntos_canje ?? item.puntosCanje ?? Math.round(precio > 0 ? precio * 0.8 : 2000)
        );

        return {
          id: item.id,
          nombre: item.nombre || 'Sin nombre',
          descripcion: item.descripcion || '',
          precioArs: precio,
          imagenUrl: item.url_imagen || item.imagen_url || item.imagenUrl || '',
          categoria: (item.categoria ? String(item.categoria).toLowerCase() : 'combos') as any,
          puntosOtorgados: Number(item.puntos_otorgados ?? precio),
          puntosCanje: Math.max(100, puntosCanje),
          disponible: item.disponible ?? true,
        };
      });
    } catch (err) {
      console.error('CandyRepository: Excepción en acceso a base de datos:', err);
      return [];
    }
  }

  /**
   * Inserta un nuevo producto de confitería en la tabla 'productos_candy' de Supabase DB.
   */
  async crear(item: Partial<CandyItem>): Promise<{ exito: boolean; producto?: CandyItem; mensaje?: string }> {
    try {
      const precio = Number(item.precioArs || 0);
      const puntosCanje = Number(item.puntosCanje || Math.round(precio * 0.8));
      const payload: any = {
        nombre: item.nombre || 'Nuevo Producto',
        descripcion: item.descripcion || '',
        precio: precio,
        puntos_otorgados: precio,
        puntos_canje: puntosCanje,
        categoria: item.categoria || 'combos',
        url_imagen: item.imagenUrl || '',
        disponible: item.disponible ?? true,
      };

      console.log('CandyRepository: Insertando producto en Supabase DB:', payload);

      const { data, error } = await this.supabaseService.clientInstance
        .from('productos_candy')
        .insert([payload])
        .select()
        .maybeSingle();

      if (error || !data) {
        console.error('CandyRepository: Error al crear producto:', error?.message);
        return { exito: false, mensaje: error?.message || 'No se pudo crear el producto en Supabase.' };
      }

      const creado: CandyItem = {
        id: data.id,
        nombre: data.nombre,
        descripcion: data.descripcion || '',
        precioArs: Number(data.precio || 0),
        imagenUrl: data.url_imagen || '',
        categoria: data.categoria || 'combos',
        puntosOtorgados: Number(data.puntos_otorgados ?? data.precio ?? 0),
        puntosCanje: Number(data.puntos_canje ?? puntosCanje),
        disponible: data.disponible ?? true,
      };

      return { exito: true, producto: creado };
    } catch (e: any) {
      console.error('CandyRepository: Excepción al crear producto:', e);
      return { exito: false, mensaje: e.message };
    }
  }

  /**
   * Actualiza un producto de confitería en Supabase DB asegurando el retorno de filas modificadas.
   */
  async actualizar(id: string, item: Partial<CandyItem>): Promise<{ exito: boolean; mensaje?: string }> {
    try {
      const payload: any = {};
      if (item.nombre !== undefined) payload.nombre = item.nombre;
      if (item.descripcion !== undefined) payload.descripcion = item.descripcion;
      if (item.precioArs !== undefined) {
        const p = Number(item.precioArs);
        payload.precio = p;
        payload.puntos_otorgados = p;
      }
      if (item.puntosOtorgados !== undefined) payload.puntos_otorgados = Number(item.puntosOtorgados);
      if (item.puntosCanje !== undefined) payload.puntos_canje = Number(item.puntosCanje);
      if (item.categoria !== undefined) payload.categoria = item.categoria;
      if (item.imagenUrl !== undefined) payload.url_imagen = item.imagenUrl;
      if (item.disponible !== undefined) payload.disponible = item.disponible;

      console.log(`CandyRepository: Actualizando producto ${id} en Supabase DB:`, payload);

      const { data, error } = await this.supabaseService.clientInstance
        .from('productos_candy')
        .update(payload)
        .eq('id', id)
        .select();

      if (error) {
        console.error('CandyRepository: Error al actualizar producto:', error.message);
        return { exito: false, mensaje: error.message };
      }

      if (!data || data.length === 0) {
        // Probar en tabla alternativa candy_bar
        const altRes = await this.supabaseService.clientInstance
          .from('candy_bar')
          .update(payload)
          .eq('id', id)
          .select();

        if (altRes.data && altRes.data.length > 0) {
          return { exito: true };
        }
        return { exito: false, mensaje: 'No se encontró el producto o no pudo ser actualizado.' };
      }

      return { exito: true };
    } catch (e: any) {
      console.error('CandyRepository: Excepción al actualizar producto:', e);
      return { exito: false, mensaje: e.message };
    }
  }

  /**
   * Elimina un producto de confitería de Supabase DB.
   */
  async eliminar(id: string): Promise<{ exito: boolean; mensaje?: string }> {
    try {
      const { error } = await this.supabaseService.clientInstance
        .from('productos_candy')
        .delete()
        .eq('id', id);

      if (error) {
        return { exito: false, mensaje: error.message };
      }

      return { exito: true };
    } catch (e: any) {
      console.error('CandyRepository: Excepción al eliminar producto:', e);
      return { exito: false, mensaje: e.message };
    }
  }
}
