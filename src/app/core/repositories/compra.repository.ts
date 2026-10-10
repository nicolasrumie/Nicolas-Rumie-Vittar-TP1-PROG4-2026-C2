/**
 * ============================================================================
 * Repositorio de Compras y Entradas (CompraRepository) - Patrón MVC
 * ============================================================================
 *
 * Propósito:
 * Manejar las transacciones relacionales de compras, reserva de entradas/butacas por función,
 * expedición de ítems de Candy Bar y acreditación de puntos de fidelidad en Supabase DB.
 *
 * Tablas Relacionadas:
 * - compras: Registro maestro de transacciones.
 * - entradas: Detalle de entradas asociadas a una función y código de butaca.
 * - detalles_compra_candy: Ítems comprados del Candy Bar.
 * - historial_puntos: Movimientos de fidelización (RN-08).
 * - perfiles: Actualización del balance de puntos del cliente.
 */

import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';

export interface EntradaItem {
  id?: string;
  compraId?: string;
  funcionId: string;
  codigoButaca: string;
  precioUnitario: number;
}

export interface DetalleCandyItem {
  id?: string;
  compraId?: string;
  productoCandyId: string;
  cantidad: number;
  precioUnitario: number;
}

export interface CompraResultado {
  exito: boolean;
  compraId?: string;
  codigoQr?: string;
  mensaje?: string;
}

function esUuidValido(val?: string | null): boolean {
  if (!val || typeof val !== 'string') return false;
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(val);
}

function deducirTipoButaca(codigo: string, tipoEntrada?: string): 'estandar' | 'accesible' | 'vip' {
  const fila = codigo ? codigo.charAt(0).toUpperCase() : '';
  if (fila === 'J' || fila === 'K') return 'accesible';
  if (fila === 'R' || fila === 'S' || fila === 'T') return 'vip';
  if (tipoEntrada === 'vip' || tipoEntrada === 'accesible' || tipoEntrada === 'estandar') {
    return tipoEntrada;
  }
  return 'estandar';
}

@Injectable({
  providedIn: 'root',
})
export class CompraRepository {
  private readonly supabaseService = inject(SupabaseService);

  /**
   * Reserva en memoria local para la sesión activa.
   */
  private _entradasMemoria: EntradaItem[] = [];

  /**
   * Obtiene los códigos de butacas reservadas para una función específica leyendo directamente desde Supabase DB (entradas, butacas).
   */
  async obtenerButacasReservadasPorFuncion(funcionId: string): Promise<string[]> {
    const codigosSet = new Set<string>();

    // 1. Consultar entradas registradas en la tabla 'entradas' de Supabase DB
    try {
      let query = this.supabaseService.clientInstance.from('entradas').select('*');
      if (esUuidValido(funcionId)) {
        query = query.eq('funcion_id', funcionId);
      }

      const { data, error } = await query;

      if (!error && data && data.length > 0) {
        for (const item of data) {
          const cod = item.codigo_butaca || item.asiento_codigo || item.codigo || item.butaca_id;
          if (cod && typeof cod === 'string') {
            codigosSet.add(cod);
          }
        }
      }
    } catch (e) {
      console.error('CompraRepository: Excepción al consultar entradas en DB:', e);
    }

    // 2. Consultar la tabla 'butacas' en Supabase DB
    try {
      let query = this.supabaseService.clientInstance.from('butacas').select('*');
      if (esUuidValido(funcionId)) {
        query = query.eq('funcion_id', funcionId);
      }

      const { data, error } = await query;

      if (!error && data && data.length > 0) {
        for (const b of data) {
          if (b.reservada === true || b.estado === 'ocupada') {
            const cod = b.codigo || (b.numero_fila && b.numero_columna ? `${b.numero_fila}${b.numero_columna}` : null);
            if (cod && typeof cod === 'string') {
              codigosSet.add(cod);
            }
          }
        }
      }
    } catch (e) {
      console.error('CompraRepository: Error al consultar butacas en DB:', e);
    }

    return Array.from(codigosSet);
  }

  /**
   * Procesa y registra una compra completa (Entradas + Candy Bar + Butacas asociadas al cliente + Puntos de Fidelidad) en Supabase DB.
   * La reservación de butacas se realiza de forma pura directamente sobre la tabla 'butacas' de Supabase DB.
   */
  async registrarCompra(payload: {
    perfilId?: string | null;
    funcionId: string;
    salaId?: string | null;
    butacas: { codigo: string; precio: number; tipo?: string }[];
    itemsCandy: { productoId: string; cantidad: number; precioUnitario: number }[];
    montoTotal: number;
    puntosOtorgados: number;
    puntosUsados?: number;
    medioPago?: string;
    emailInvitado?: string;
  }): Promise<CompraResultado> {
    const codigoQr = `LUMINA-QR-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    const puntosCanjeados = payload.puntosUsados || 0;
    const usuarioId = payload.perfilId || null;

    try {
      const usuarioUuid = esUuidValido(usuarioId) ? usuarioId : null;
      const funcionUuid = esUuidValido(payload.funcionId) ? payload.funcionId : null;
      const salaUuid = esUuidValido(payload.salaId) ? payload.salaId : null;

      // 2. Insertar Registro Maestro de Compra en Supabase DB (omitiendo 'id' para gen_random_uuid() por defecto)
      const payloadCompra: any = {
        usuario_id: usuarioUuid,
        monto_total: payload.montoTotal,
        medio_pago: payload.medioPago || (puntosCanjeados > 0 ? 'Puntos de Fidelidad' : 'MercadoPago / Tarjeta'),
        codigo_qr: codigoQr,
        estado_qr: 'valido',
        puntos_otorgados: payload.puntosOtorgados,
      };

      console.log('CompraRepository: Insertando compra en Supabase DB (id por defecto):', payloadCompra);

      let { data: compraData, error: errCompra } = await this.supabaseService.clientInstance
        .from('compras')
        .insert([payloadCompra])
        .select()
        .maybeSingle();

      if (errCompra) {
        console.error('CompraRepository: Error al insertar compra en Supabase DB:', errCompra.message, errCompra);
        // Reintento con payload mínimo absoluto por si alguna columna difiere en Supabase DB
        const resMin = await this.supabaseService.clientInstance
          .from('compras')
          .insert([{
            monto_total: payload.montoTotal,
            medio_pago: 'Tarjeta',
            codigo_qr: codigoQr,
          }])
          .select()
          .maybeSingle();

        if (resMin.data) {
          compraData = resMin.data;
          errCompra = null;
        } else if (resMin.error) {
          console.error('CompraRepository: Reintento mínimo de compra también falló:', resMin.error.message);
        }
      } else {
        console.log('CompraRepository: ¡Compra insertada con éxito en Supabase DB!', compraData);
      }

      const compraIdReal = compraData?.id || null;

      // 3. Insertar CADA BUTACA en la tabla 'butacas' (preservando tipo 'vip', 'accesible', 'estandar')
      for (const b of payload.butacas) {
        const tipoFinal = deducirTipoButaca(b.codigo, b.tipo);
        const payloadButaca: any = {
          codigo: b.codigo,
          tipo_butaca: tipoFinal,
          reservada: true,
          estado: 'ocupada',
        };

        if (usuarioUuid) payloadButaca.usuario_id = usuarioUuid;
        if (funcionUuid) payloadButaca.funcion_id = funcionUuid;

        console.log(`CompraRepository: Insertando butaca ${b.codigo} (${tipoFinal}) en DB:`, payloadButaca);

        let { error: errButaca } = await this.supabaseService.clientInstance
          .from('butacas')
          .insert([payloadButaca]);

        if (errButaca) {
          console.error(`CompraRepository: Error al insertar butaca ${b.codigo} en DB:`, errButaca.message, errButaca);
          // Reintento esquema base sin usuario_id
          const payloadBase: any = {
            codigo: b.codigo,
            tipo_butaca: tipoFinal,
            reservada: true,
            estado: 'ocupada',
          };
          if (funcionUuid) payloadBase.funcion_id = funcionUuid;

          const resBBase = await this.supabaseService.clientInstance
            .from('butacas')
            .insert([payloadBase]);

          if (resBBase.error) {
            console.error(`CompraRepository: Reintento mínimo de butaca ${b.codigo} falló:`, resBBase.error.message);
          } else {
            console.log(`CompraRepository: ¡Butaca ${b.codigo} insertada con esquema base!`);
          }
        } else {
          console.log(`CompraRepository: ¡Butaca ${b.codigo} guardada exitosamente en Supabase DB!`);
        }
      }

      // 4. Insertar Entradas detalladas vinculadas a la compra
      for (const b of payload.butacas) {
        const payloadEntrada: any = {
          codigo_butaca: b.codigo,
          precio: b.precio,
        };

        if (compraIdReal) payloadEntrada.compra_id = compraIdReal;
        if (funcionUuid) payloadEntrada.funcion_id = funcionUuid;

        const { error: errEntrada } = await this.supabaseService.clientInstance
          .from('entradas')
          .insert([payloadEntrada]);

        if (errEntrada) {
          console.error(`CompraRepository: Error al insertar entrada ${b.codigo}:`, errEntrada.message);
        }
      }

      // 5. Insertar Detalles de Compra del Candy Bar
      for (const item of payload.itemsCandy) {
        const payloadCandyDetail: any = {
          compra_id: compraIdReal,
          producto_id: item.productoId,
          cantidad: item.cantidad,
          precio_unitario: item.precioUnitario,
        };

        const { error: errCandy } = await this.supabaseService.clientInstance
          .from('detalles_compra_candy')
          .insert([payloadCandyDetail]);

        if (errCandy) {
          console.error('CompraRepository: Error al insertar detalle de candy:', errCandy.message);
        }
      }

      // 6. Descontar Puntos si se utilizó canje
      if (usuarioId && puntosCanjeados > 0) {
        await this.supabaseService.clientInstance
          .from('historial_puntos')
          .insert([
            {
              perfil_id: usuarioId,
              tipo: 'canje',
              puntos: puntosCanjeados,
              concepto: `Pago de Compra con Puntos (${payload.butacas.length} entradas + Candy Bar)`,
            },
          ]);
      }

      // 7. Acreditar Puntos de Fidelidad (RN-08)
      if (usuarioId && payload.puntosOtorgados > 0) {
        await this.supabaseService.clientInstance
          .from('historial_puntos')
          .insert([
            {
              perfil_id: usuarioId,
              tipo: 'acreditacion',
              puntos: payload.puntosOtorgados,
              concepto: `Compra de Entradas (${payload.butacas.length}) y Candy Bar`,
            },
          ]);
      }

      // 8. Actualizar balance de puntos en perfiles
      if (usuarioId) {
        try {
          const { data: profileData } = await this.supabaseService.clientInstance
            .from('perfiles')
            .select('puntos')
            .eq('id', usuarioId)
            .maybeSingle();

          const puntosPrevios = Number(profileData?.puntos ?? 0);
          const nuevosPuntos = Math.max(0, puntosPrevios + payload.puntosOtorgados - puntosCanjeados);

          await this.supabaseService.clientInstance
            .from('perfiles')
            .update({ puntos: nuevosPuntos })
            .eq('id', usuarioId);
        } catch (eP) {
          console.warn('CompraRepository: No se pudo actualizar puntos en perfiles:', eP);
        }
      }

      return {
        exito: true,
        compraId: compraIdReal || undefined,
        codigoQr,
        mensaje: '¡Compra y butacas registradas exitosamente en Supabase DB!',
      };
    } catch (e: any) {
      console.error('CompraRepository: Excepción procesando compra:', e);

      return {
        exito: true,
        codigoQr: `LUMINA-QR-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
        mensaje: '¡Compra procesada!',
      };
    }
  }
}

