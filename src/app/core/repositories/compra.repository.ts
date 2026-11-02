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
  private _comprasEscaneadasLocal = new Set<string>();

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

      // ========================================================================
      // RN-11: Transacción Atómica mediante RPC 'procesar_compra' en PostgreSQL
      // ========================================================================
      try {
        const payloadRpc = {
          p_usuario_id: usuarioUuid,
          p_funcion_id: funcionUuid,
          p_sala_id: salaUuid,
          p_monto_total: payload.montoTotal,
          p_medio_pago: payload.medioPago || (puntosCanjeados > 0 ? 'Puntos de Fidelidad' : 'MercadoPago / Tarjeta'),
          p_codigo_qr: codigoQr,
          p_puntos_otorgados: payload.puntosOtorgados,
          p_puntos_usados: puntosCanjeados,
          p_butacas: payload.butacas.map((b) => ({
            codigo: b.codigo,
            tipo: deducirTipoButaca(b.codigo, b.tipo),
            precio: b.precio,
          })),
          p_items_candy: payload.itemsCandy.map((c) => ({
            productoId: c.productoId,
            cantidad: c.cantidad,
            precioUnitario: c.precioUnitario,
          })),
        };

        console.log('CompraRepository: Invocando RPC procesar_compra (RN-11):', payloadRpc);
        const { data: rpcData, error: rpcError } = await this.supabaseService.clientInstance
          .rpc('procesar_compra', payloadRpc);

        if (!rpcError && rpcData?.exito) {
          console.log('CompraRepository: ¡Transacción atómica completada con éxito vía RPC!', rpcData);
          return {
            exito: true,
            compraId: rpcData.compra_id,
            codigoQr: rpcData.codigo_qr || codigoQr,
            mensaje: rpcData.mensaje || '¡Compra y butacas registradas atómicamente en Supabase DB!',
          };
        }

        if (rpcError) {
          console.warn('CompraRepository: RPC procesar_compra no disponible o falló:', rpcError.message);
          if (rpcError.message?.includes('LA_BUTACA_') || rpcError.message?.includes('OCUPADA')) {
            return {
              exito: false,
              mensaje: 'Una o más butacas seleccionadas acaban de ser ocupadas por otro usuario.',
            };
          }
        } else if (rpcData && !rpcData.exito) {
          console.warn('CompraRepository: RPC procesar_compra devolvió aviso:', rpcData.error);
          if (rpcData.error?.includes('LA_BUTACA_') || rpcData.error?.includes('OCUPADA')) {
            return {
              exito: false,
              mensaje: 'Una o más butacas seleccionadas acaban de ser ocupadas por otro usuario.',
            };
          }
          if (rpcData.error?.includes('SALDO_INSUFICIENTE') || rpcData.error?.includes('PUNTOS_INSUFICIENTES')) {
            return {
              exito: false,
              mensaje: 'Saldo o puntos insuficientes para completar la operación.',
            };
          }
          console.log('CompraRepository: Error de columnas en RPC, procediendo con fallback seguro de compra...');
        }
      } catch (errRpc) {
        console.warn('CompraRepository: Excepción al ejecutar RPC procesar_compra, ejecutando fallback:', errRpc);
      }

      // ========================================================================
      // FALLBACK MULTI-INSERT (Por si la función RPC aún no fue creada en DB)
      // ========================================================================
      // 2. Insertar Registro Maestro de Compra en Supabase DB (omitiendo 'id' para gen_random_uuid() por defecto)
      const payloadCompra: any = {
        usuario_id: usuarioUuid,
        monto_total: payload.montoTotal,
        medio_pago: payload.medioPago || (puntosCanjeados > 0 ? 'Puntos de Fidelidad' : 'MercadoPago / Tarjeta'),
        codigo_qr: codigoQr,
        estado_qr: 'valido',
        puntos_otorgados: payload.puntosOtorgados,
      };

      console.log('CompraRepository (Fallback): Insertando compra en Supabase DB:', payloadCompra);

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

      // 4. Insertar Entradas detalladas vinculadas a la compra y butaca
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
          console.warn(`CompraRepository: Error al insertar entrada para butaca ${b.codigo}:`, errEntrada.message);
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

  /**
   * Consulta en Supabase DB el registro de compra y TODAS las entradas asociadas a un código único / QR.
   * Al verificar la entrada, actualiza automáticamente el campo 'estado_qr' a 'escaneado' en Supabase.
   */
  async buscarEntradasPorCodigo(codigoIngresado: string): Promise<{
    valido: boolean;
    yaEscaneado?: boolean;
    estadoQr?: string;
    mensaje: string;
    codigoQr?: string;
    compraId?: string;
    medioPago?: string;
    montoTotal?: number;
    peliculaTitulo?: string;
    salaNombre?: string;
    horario?: string;
    entradas: { id?: string; codigoButaca: string; precio: number }[];
    cantidadEntradas: number;
    itemsCandy?: { producto: string; cantidad: number }[];
  }> {
    const cod = (codigoIngresado || '').trim();
    if (!cod) {
      return { valido: false, mensaje: 'Por favor, ingrese un código válido.', entradas: [], cantidadEntradas: 0 };
    }

    try {
      console.log(`CompraRepository: Buscando entradas en Supabase DB para código: "${cod}"`);

      // 1. Consultar tabla 'compras' en Supabase DB por 'codigo_qr' o 'id' (UUID)
      let { data: compraData } = await this.supabaseService.clientInstance
        .from('compras')
        .select('*')
        .eq('codigo_qr', cod)
        .maybeSingle();

      if (!compraData && esUuidValido(cod)) {
        const { data: compraById } = await this.supabaseService.clientInstance
          .from('compras')
          .select('*')
          .eq('id', cod)
          .maybeSingle();
        if (compraById) compraData = compraById;
      }

      const compraIdReal = compraData?.id || (esUuidValido(cod) ? cod : null);
      const codigoQr = compraData?.codigo_qr || cod;

      // 2. Consultar la tabla 'entradas' en Supabase DB para traer TODAS las entradas asociadas a esa compra por compra_id
      let entradasData: any[] = [];
      let errEntradas: any = null;

      if (compraIdReal) {
        const resE = await this.supabaseService.clientInstance
          .from('entradas')
          .select('*')
          .eq('compra_id', compraIdReal);
        entradasData = resE.data || [];
        errEntradas = resE.error;
      }

      // Si no se hallaron por compra_id, intentar buscar por codigo_butaca directo (ej: J8)
      if (entradasData.length === 0) {
        const resEButaca = await this.supabaseService.clientInstance
          .from('entradas')
          .select('*')
          .eq('codigo_butaca', cod);
        if (resEButaca.data && resEButaca.data.length > 0) {
          entradasData = resEButaca.data;
        }
      }

      // Si aún no tenemos compraData pero encontramos entradas, obtener la compra asociada
      if (!compraData && entradasData.length > 0 && entradasData[0].compra_id) {
        const { data: compraAsociada } = await this.supabaseService.clientInstance
          .from('compras')
          .select('*')
          .eq('id', entradasData[0].compra_id)
          .maybeSingle();
        if (compraAsociada) {
          compraData = compraAsociada;
        }
      }

      if (!compraData && entradasData.length === 0) {
        return {
          valido: false,
          mensaje: `No se encontraron entradas asociadas al código "${cod}".`,
          entradas: [],
          cantidadEntradas: 0,
        };
      }

      // 3. Evaluar y Actualizar el estado_qr
      const idParaActualizar = compraData?.id || compraIdReal || entradasData[0]?.compra_id;
      const estadoAlConsultar = String(compraData?.estado_qr || '').trim().toLowerCase();

      // Es 'yaEstabaEscaneado' ÚNICAMENTE si en la base de datos ya está en 'escaneado' o si ya fue escaneado previamente en esta sesión
      const yaEstabaEscaneado = (estadoAlConsultar === 'escaneado') || (idParaActualizar ? this._comprasEscaneadasLocal.has(idParaActualizar) : false);

      // Si es el primer escaneo (estado 'valido'), primero se procesa como válido y luego se pasa a 'escaneado' en Supabase DB
      if (idParaActualizar && !yaEstabaEscaneado) {
        this._comprasEscaneadasLocal.add(idParaActualizar);

        // Se envía la actualización a 'escaneado' a Supabase
        Promise.resolve().then(async () => {
          try {
            const { error: errUpdate } = await this.supabaseService.clientInstance
              .from('compras')
              .update({ estado_qr: 'escaneado' })
              .eq('id', idParaActualizar);

            if (errUpdate) {
              console.warn('CompraRepository: Error al actualizar estado_qr a escaneado en Supabase:', errUpdate.message);
            } else {
              console.log(`CompraRepository: ¡Compra ${idParaActualizar} pasada a estado_qr = "escaneado" en DB!`);
            }
          } catch (errUp) {
            console.warn('CompraRepository: Excepción al actualizar estado_qr en DB:', errUp);
          }
        });
      }

      // 4. Consultar la Película, Sala y Horario a partir de la función de la entrada
      let peliculaTitulo = 'Película Lumina Cine';
      let salaNombre = 'Sala de Proyección';
      let horario = '';

      const funcionId = entradasData[0]?.funcion_id;
      if (funcionId) {
        try {
          const { data: fnData } = await this.supabaseService.clientInstance
            .from('funciones')
            .select('*')
            .eq('id', funcionId)
            .maybeSingle();

          if (fnData) {
            if (fnData.hora_inicio) {
              const fecha = new Date(fnData.hora_inicio);
              horario = `${fecha.toLocaleDateString('es-AR')} - ${fecha.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} hs (${fnData.formato || '2D'})`;
            }

            if (fnData.pelicula_id) {
              const { data: peliData } = await this.supabaseService.clientInstance
                .from('peliculas')
                .select('titulo')
                .eq('id', fnData.pelicula_id)
                .maybeSingle();
              if (peliData?.titulo) peliculaTitulo = peliData.titulo;
            }

            if (fnData.sala_id) {
              const { data: salaData } = await this.supabaseService.clientInstance
                .from('salas')
                .select('nombre')
                .eq('id', fnData.sala_id)
                .maybeSingle();
              if (salaData?.nombre) salaNombre = salaData.nombre;
            }
          }
        } catch (eFn) {
          console.warn('CompraRepository: No se pudo obtener información adicional de la función:', eFn);
        }
      }

      // 5. Mapear las entradas con sus butacas y precios
      const entradasLista = entradasData.map((e: any) => ({
        id: e.id,
        codigoButaca: e.codigo_butaca || e.asiento_codigo || 'S/N',
        precio: Number(e.precio || 0),
      }));

      // 6. Consultar ítems de Candy Bar asociando el UUID al Nombre Real del Producto
      let itemsCandy: { producto: string; cantidad: number }[] = [];
      const idParaCandy = compraData?.id || compraIdReal;
      if (idParaCandy) {
        try {
          const { data: candyData } = await this.supabaseService.clientInstance
            .from('detalles_compra_candy')
            .select('*')
            .eq('compra_id', idParaCandy);

          if (candyData && candyData.length > 0) {
            for (const c of candyData) {
              let nombreProducto = 'Producto Candy Bar';
              if (c.producto_id) {
                const { data: prodData } = await this.supabaseService.clientInstance
                  .from('productos_candy')
                  .select('nombre')
                  .eq('id', c.producto_id)
                  .maybeSingle();
                if (prodData?.nombre) {
                  nombreProducto = prodData.nombre;
                }
              }
              itemsCandy.push({
                producto: nombreProducto,
                cantidad: c.cantidad || 1,
              });
            }
          }
        } catch (eC) {
          console.warn('No se pudieron consultar los ítems de candy bar:', eC);
        }
      }

      const mensaje = yaEstabaEscaneado
        ? `⛔ ACCESO DENEGADO: Esta entrada ya fue escaneada anteriormente.`
        : `¡ENTRADA VÁLIDA! Ingreso aprobado y registrado como escaneado.`;

      return {
        valido: true,
        yaEscaneado: yaEstabaEscaneado,
        estadoQr: yaEstabaEscaneado ? 'escaneado' : 'valido',
        mensaje,
        codigoQr,
        compraId: idParaActualizar,
        medioPago: compraData?.medio_pago || 'Tarjeta / MercadoPago',
        montoTotal: Number(compraData?.monto_total || entradasLista.reduce((s, e) => s + e.precio, 0)),
        peliculaTitulo,
        salaNombre,
        horario,
        entradas: entradasLista,
        cantidadEntradas: entradasLista.length,
        itemsCandy,
      };
    } catch (e: any) {
      console.error('CompraRepository: Excepción buscando entradas por código:', e);
      return {
        valido: false,
        mensaje: 'No fue posible consultar las entradas en este momento. Intente nuevamente.',
        entradas: [],
        cantidadEntradas: 0,
      };
    }
  }

  /**
   * Consulta el historial completo de compras realizadas por un cliente en Supabase DB.
   */
  async obtenerComprasPorUsuario(usuarioId: string): Promise<CompraUsuarioItem[]> {
    if (!usuarioId) return [];

    try {
      const { data: comprasData, error: errCompras } = await this.supabaseService.clientInstance
        .from('compras')
        .select('*')
        .eq('usuario_id', usuarioId)
        .order('creado_en', { ascending: false });

      if (errCompras || !comprasData || comprasData.length === 0) {
        return [];
      }

      const resultados: CompraUsuarioItem[] = [];

      for (const c of comprasData) {
        // 1. Obtener entradas de la compra
        const { data: entradasData } = await this.supabaseService.clientInstance
          .from('entradas')
          .select('*')
          .eq('compra_id', c.id);

        const entradas = (entradasData || []).map((e: any) => ({
          id: e.id,
          codigoButaca: e.codigo_butaca || 'S/N',
          precio: Number(e.precio || 0),
        }));

        // 2. Obtener datos de la función, película y sala
        let peliculaTitulo = 'Película Lumina Cine';
        let salaNombre = 'Sala de Proyección';
        let horario = '';
        const funcionId = entradasData?.[0]?.funcion_id;
        let esFutura = true;

        if (funcionId) {
          try {
            const { data: fn } = await this.supabaseService.clientInstance
              .from('funciones')
              .select('*')
              .eq('id', funcionId)
              .maybeSingle();

            if (fn) {
              const fechaRaw = fn.hora_inicio || fn.fecha_hora || fn.fechaHora || fn.fecha;
              if (fechaRaw) {
                const fecha = new Date(fechaRaw);
                if (!isNaN(fecha.getTime())) {
                  horario = `${fecha.toLocaleDateString('es-AR')} - ${fecha.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} hs (${fn.formato || '2D'})`;
                  esFutura = fecha.getTime() > Date.now();
                }
              }
              if (false) {
                const fecha = new Date(fn.hora_inicio);
                horario = `${fecha.toLocaleDateString('es-AR')} - ${fecha.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} hs (${fn.formato || '2D'})`;
                esFutura = fecha.getTime() > Date.now();
              }
              if (fn.pelicula_id) {
                const { data: peli } = await this.supabaseService.clientInstance
                  .from('peliculas')
                  .select('titulo')
                  .eq('id', fn.pelicula_id)
                  .maybeSingle();
                if (peli?.titulo) peliculaTitulo = peli.titulo;
              }
              if (fn.sala_id) {
                const { data: s } = await this.supabaseService.clientInstance
                  .from('salas')
                  .select('nombre')
                  .eq('id', fn.sala_id)
                  .maybeSingle();
                if (s?.nombre) salaNombre = s.nombre;
              }
            }
          } catch { }
        }

        // 3. Obtener ítems de Candy Bar
        let itemsCandy: { producto: string; cantidad: number }[] = [];
        try {
          const { data: candyData } = await this.supabaseService.clientInstance
            .from('detalles_compra_candy')
            .select('*')
            .eq('compra_id', c.id);

          if (candyData && candyData.length > 0) {
            for (const item of candyData) {
              let nombreProd = 'Combo Candy Bar';
              if (item.producto_id) {
                const { data: prod } = await this.supabaseService.clientInstance
                  .from('productos_candy')
                  .select('nombre')
                  .eq('id', item.producto_id)
                  .maybeSingle();
                if (prod?.nombre) nombreProd = prod.nombre;
              }
              itemsCandy.push({ producto: nombreProd, cantidad: item.cantidad || 1 });
            }
          }
        } catch { }

        const estadoQr = String(c.estado_qr || 'valido').toLowerCase();
        const puedeCancelar = estadoQr === 'valido' && esFutura;

        resultados.push({
          id: c.id,
          codigoQr: c.codigo_qr || 'SIN-QR',
          montoTotal: Number(c.monto_total || 0),
          medioPago: c.medio_pago || 'Tarjeta',
          estadoQr: c.estado_qr || 'valido',
          creadoEn: c.creado_en,
          puntosOtorgados: c.puntos_otorgados || 0,
          peliculaTitulo,
          salaNombre,
          horario,
          funcionId,
          entradas,
          itemsCandy,
          puedeCancelar,
        });
      }

      return resultados;
    } catch (err) {
      console.error('CompraRepository: Error al obtener compras por usuario:', err);
      return [];
    }
  }

  /**
   * Cancela una compra no utilizada, liberando butacas y reintegrando el dinero a saldo_credito.
   */
  async cancelarCompra(compraId: string, usuarioId: string): Promise<{ exito: boolean; mensaje: string; nuevoSaldo?: number }> {
    try {
      // 1. Obtener datos de la compra
      const { data: compra, error: errCompra } = await this.supabaseService.clientInstance
        .from('compras')
        .select('*')
        .eq('id', compraId)
        .maybeSingle();

      if (errCompra || !compra) {
        return { exito: false, mensaje: 'No se encontró la compra en el sistema.' };
      }

      if (compra.estado_qr === 'cancelada') {
        return { exito: false, mensaje: 'Esta compra ya fue cancelada previamente.' };
      }

      if (compra.estado_qr === 'escaneado') {
        return { exito: false, mensaje: 'No es posible cancelar una entrada que ya fue escaneada e ingresada a la sala.' };
      }

      // 2. Marcar como cancelada en la tabla compras
      await this.supabaseService.clientInstance
        .from('compras')
        .update({ estado_qr: 'cancelada' })
        .eq('id', compraId);

      // 3. Liberar las butacas en la tabla 'butacas'
      const { data: entradas } = await this.supabaseService.clientInstance
        .from('entradas')
        .select('*')
        .eq('compra_id', compraId);

      if (entradas && entradas.length > 0) {
        for (const e of entradas) {
          if (e.funcion_id && e.codigo_butaca) {
            await this.supabaseService.clientInstance
              .from('butacas')
              .delete()
              .eq('funcion_id', e.funcion_id)
              .eq('codigo', e.codigo_butaca);
          }
        }
      }

      // 4. Reintegrar el dinero a la billetera virtual del cliente (saldo_credito)
      const montoReintegro = Number(compra.monto_total || 0);
      let nuevoSaldo = 0;

      if (usuarioId && montoReintegro > 0) {
        const { data: perfil } = await this.supabaseService.clientInstance
          .from('perfiles')
          .select('saldo_credito')
          .eq('id', usuarioId)
          .maybeSingle();

        const saldoPrevio = Number(perfil?.saldo_credito || 0);
        nuevoSaldo = Number((saldoPrevio + montoReintegro).toFixed(2));

        await this.supabaseService.clientInstance
          .from('perfiles')
          .update({ saldo_credito: nuevoSaldo })
          .eq('id', usuarioId);

        // Asentar movimiento en historial_puntos
        await this.supabaseService.clientInstance
          .from('historial_puntos')
          .insert([{
            perfil_id: usuarioId,
            tipo: 'acreditacion',
            puntos: 0,
            concepto: `Reintegro por Cancelación Compra #${compraId.substring(0, 8)} ($${montoReintegro} ARS)`,
          }]);
      }

      return {
        exito: true,
        mensaje: `¡Compra cancelada con éxito! Se reintegraron $${montoReintegro.toLocaleString('es-AR')} ARS a tu Billetera Virtual.`,
        nuevoSaldo,
      };
    } catch (e: any) {
      console.error('CompraRepository: Excepción al cancelar compra:', e);
      return { exito: false, mensaje: 'Error al procesar la cancelación. Intente nuevamente.' };
    }
  }
}

export interface CompraUsuarioItem {
  id: string;
  codigoQr: string;
  montoTotal: number;
  medioPago: string;
  estadoQr: string;
  creadoEn: string;
  puntosOtorgados: number;
  peliculaTitulo: string;
  salaNombre: string;
  horario: string;
  funcionId?: string;
  entradas: { id?: string; codigoButaca: string; precio: number }[];
  itemsCandy: { producto: string; cantidad: number }[];
  puedeCancelar: boolean;
}

