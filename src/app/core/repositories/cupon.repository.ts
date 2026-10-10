/**
 * ============================================================================
 * Repositorio de Cupones y Beneficios (CuponRepository) - Patrón MVC
 * ============================================================================
 *
 * Propósito:
 * Encapsular el acceso a la tabla 'cupones' en Supabase PostgreSQL según el
 * esquema del diagrama ER, eliminando arreglos hardcodeados de recompensas.
 */

import { Injectable } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';

export interface CuponBeneficio {
  id: string;
  codigo: string;
  descripcion: string;
  puntosRequeridos: number;
  porcentajeDescuento: number;
  montoMinimo: number;
  activo: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class CuponRepository {
  constructor(private supabaseService: SupabaseService) {}

  /**
   * Consulta los cupones y beneficios disponibles directamente desde la tabla 'cupones' en Supabase DB.
   */
  async obtenerTodos(): Promise<CuponBeneficio[]> {
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('cupones')
        .select('*');

      if (error || !data || data.length === 0) {
        if (error) {
          console.warn('CuponRepository: Error al consultar cupones en Supabase DB:', error.message);
        }
        return [];
      }

      return data.map((item: any) => ({
        id: item.id,
        codigo: item.codigo || 'CUPON',
        descripcion: item.descripcion || item.nombre || `Descuento ${item.porcentaje_descuento || 0}%`,
        puntosRequeridos: Number(item.puntos_requeridos ?? item.puntosRequeridos ?? 0),
        porcentajeDescuento: Number(item.porcentaje_descuento ?? 0),
        montoMinimo: Number(item.monto_minimo ?? 0),
        activo: item.activo ?? true,
      }));
    } catch (err) {
      console.error('CuponRepository: Excepción en acceso a la base de datos Supabase:', err);
      return [];
    }
  }
}

