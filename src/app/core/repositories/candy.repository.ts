/**
 * ============================================================================
 * Repositorio de Candy Bar (CandyRepository) - Patrón MVC / Data Access Layer
 * ============================================================================
 *
 * Propósito:
 * Encapsular el acceso a la tabla 'productos_candy' en Supabase PostgreSQL según el
 * esquema del diagrama ER, sin arreglos hardcodeados ni datos de respaldo locales.
 *
 * Mapeo de Columnas del Diagrama ER:
 * - `id`: UUID
 * - `nombre`: Text
 * - `descripcion`: Text
 * - `precio`: Numeric
 * - `categoria`: Text ('combos', 'pochoclos', 'bebidas', 'golosinas')
 * - `url_imagen`: Text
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
   * Consulta los productos de la tabla 'productos_candy' en Supabase sin datos hardcodeados.
   */
  async obtenerTodos(): Promise<CandyItem[]> {
    try {
      // 1. Consulta directa a la tabla 'productos_candy' del esquema ER
      let response = await this.supabaseService.clientInstance
        .from('productos_candy')
        .select('*');

      // 2. Si la tabla productos_candy no retornó datos, verificar la tabla alternativa 'candy_bar'
      if (response.error || !response.data || response.data.length === 0) {
        const altResponse = await this.supabaseService.clientInstance
          .from('candy_bar')
          .select('*');

        if (altResponse.data && altResponse.data.length > 0) {
          response = altResponse;
        }
      }

      // 3. Manejo de error o consulta vacía
      if (response.error || !response.data || response.data.length === 0) {
        if (response.error) {
          console.warn('CandyRepository: Error al consultar Supabase:', response.error.message);
        }
        return [];
      }

      // 4. Mapear dinámicamente los registros de Supabase a la interfaz de dominio CandyItem
      return response.data.map((item: any) => ({
        id: item.id,
        nombre: item.nombre || 'Sin nombre',
        descripcion: item.descripcion || '',
        precioArs: Number(item.precio ?? item.precio_ars ?? item.precioArs ?? 0),
        imagenUrl: item.url_imagen || item.imagen_url || item.imagenUrl || '',
        categoria: (item.categoria ? String(item.categoria).toLowerCase() : 'combos') as any,
        puntosOtorgados: Number(item.precio ?? item.puntos_otorgados ?? item.precio_ars ?? 0),
        disponible: item.disponible ?? true,
      }));
    } catch (err) {
      console.error('CandyRepository: Excepción en acceso a base de datos:', err);
      return [];
    }
  }
}

