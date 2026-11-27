/**
 * ============================================================================
 * Repositorio de Usuarios y Perfiles (UsuarioRepository) - Patrón MVC
 * ============================================================================
 *
 * Propósito:
 * Encapsular todas las consultas DML contra la tabla 'perfiles' e 'historial_puntos' de Supabase
 * PostgreSQL, garantizando la inserción y mapeo directo desde la base de datos.
 */

import { Injectable } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import { UserProfile, UserRole, ClientRegistrationDto } from '../models/user.model';

export interface HistorialPuntoItem {
  id: string;
  perfilId: string;
  tipo: 'acreditacion' | 'canje';
  puntos: number;
  puntosMostrados?: number;
  pesos?: number;
  montoArs?: number;
  montoArsFormateado?: string;
  esReintegro?: boolean;
  esDebitoCancelacion?: boolean;
  concepto: string;
  creadoEn: string;
}

@Injectable({
  providedIn: 'root',
})
export class UsuarioRepository {
  constructor(private supabaseService: SupabaseService) {}

  /**
   * Obtiene el perfil de un usuario por su UUID o auth_id desde Supabase DB.
   */
  async obtenerPorId(id: string): Promise<UserProfile | null> {
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('perfiles')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error || !data) {
        const altRes = await this.supabaseService.clientInstance
          .from('perfiles')
          .select('*')
          .eq('auth_id', id)
          .maybeSingle();

        if (altRes.data) {
          return this.mapearPerfil(altRes.data);
        }
        return null;
      }

      return this.mapearPerfil(data);
    } catch (err) {
      console.error('UsuarioRepository: Error al obtener perfil por ID:', err);
      return null;
    }
  }

  /**
   * Obtiene el perfil de un usuario por su correo electrónico desde Supabase DB.
   */
  async obtenerPorEmail(email: string): Promise<UserProfile | null> {
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('perfiles')
        .select('*')
        .eq('email', email)
        .maybeSingle();

      if (error || !data) {
        return null;
      }

      return this.mapearPerfil(data);
    } catch (err) {
      console.error('UsuarioRepository: Error al obtener perfil por email:', err);
      return null;
    }
  }

  /**
   * Almacena metadatos complementarios del cliente en almacenamiento local
   * para mantener persistencia inmediata incluso si la base de datos SQL
   * está en proceso de migración de esquema.
   */
  guardarMetadatosLocales(email: string, meta: Partial<ClientRegistrationDto>): void {
    if (!email) return;
    try {
      const key = `lumina_perfil_meta_${email.toLowerCase().trim()}`;
      const previo = this.obtenerMetadatosLocales(email) || {};
      localStorage.setItem(key, JSON.stringify({ ...previo, ...meta }));
    } catch {}
  }

  /**
   * Recupera metadatos complementarios del cliente.
   */
  obtenerMetadatosLocales(email: string): Partial<ClientRegistrationDto> | null {
    if (!email) return null;
    try {
      const key = `lumina_perfil_meta_${email.toLowerCase().trim()}`;
      const val = localStorage.getItem(key);
      return val ? JSON.parse(val) : null;
    } catch {
      return null;
    }
  }

  /**
   * Registra e inserta un nuevo perfil de usuario directamente en la base de datos Supabase,
   * tolerando las columnas exactas presentes en la tabla 'perfiles'.
   */
  async crearPerfil(dto: ClientRegistrationDto & { authId?: string; rol?: UserRole; puntosIniciales?: number; saldoInicial?: number }): Promise<UserProfile | null> {
    const puntos = dto.puntosIniciales ?? 100;
    const saldo = dto.saldoInicial ?? 0;
    const rol = dto.rol || 'cliente';
    const nombre = dto.nombre || (rol === 'admin' ? 'Nicolás (Admin)' : rol === 'empleado' ? 'Carlos (Empleado)' : 'Sofía (Cliente)');
    const apellido = dto.apellido || 'Lumina';

    // Respaldar metadatos complementarios localmente
    this.guardarMetadatosLocales(dto.email, {
      fechaNacimiento: dto.fechaNacimiento,
      grupoSanguineo: dto.grupoSanguineo,
      colorOjos: dto.colorOjos,
      diasVacacionesAnuales: dto.diasVacacionesAnuales,
    });

    try {
      const targetId = dto.authId && dto.authId.length > 20 ? dto.authId : crypto.randomUUID();

      // 1. Probar inserción con TODOS los campos de la ficha personal y médica (RF-02)
      const payloadCompleto: any = {
        id: targetId,
        email: dto.email,
        nombre: nombre,
        apellido: apellido,
        rol: rol,
        puntos: puntos,
        saldo_credito: saldo,
        fecha_nacimiento: dto.fechaNacimiento || null,
        grupo_sanguineo: dto.grupoSanguineo || null,
        color_ojos: dto.colorOjos || null,
        dias_vacaciones_anuales: dto.diasVacacionesAnuales ?? 14,
      };

      console.log('UsuarioRepository: Insertando perfil en Supabase DB con payload completo:', payloadCompleto);

      let { data, error } = await this.supabaseService.clientInstance
        .from('perfiles')
        .insert([payloadCompleto])
        .select()
        .maybeSingle();

      // 2. Si falla porque alguna columna médica no existe aún en la tabla de Supabase, reintentar sin ellas
      if (error && (error.code === '42703' || error.message.includes('column') || error.code === 'PGRST204')) {
        console.warn('UsuarioRepository: La tabla perfiles no tiene columnas médicas aún. Reintentando inserción básica...', error.message);
        const payloadConNombre: any = {
          id: targetId,
          email: dto.email,
          nombre: nombre,
          apellido: apellido,
          rol: rol,
          puntos: puntos,
          saldo_credito: saldo,
        };

        const resConNombre = await this.supabaseService.clientInstance
          .from('perfiles')
          .insert([payloadConNombre])
          .select()
          .maybeSingle();

        if (resConNombre.data) {
          data = resConNombre.data;
          error = null;
        } else if (resConNombre.error && (resConNombre.error.message.includes('nombre') || resConNombre.error.message.includes('apellido'))) {
          // Si ni siquiera nombre/apellido existen, reintentar con payload ultra básico
          const payloadBase = {
            id: targetId,
            email: dto.email,
            rol: rol,
            puntos: puntos,
            saldo_credito: saldo,
          };

          const resBase = await this.supabaseService.clientInstance
            .from('perfiles')
            .insert([payloadBase])
            .select()
            .maybeSingle();

          data = resBase.data;
          error = resBase.error;
        } else {
          error = resConNombre.error;
        }
      }

      if (error) {
        console.warn('UsuarioRepository: Error al insertar:', error.message);
        if (error.code === '23505' || error.message.includes('unique constraint') || error.message.includes('already exists')) {
          const existente = await this.obtenerPorEmail(dto.email);
          if (existente) return existente;
        }
      }

      if (data) {
        console.log('UsuarioRepository: ¡Perfil insertado en Supabase DB exitosamente!', data);
        const perfilMap = this.mapearPerfil(data);
        perfilMap.nombre = nombre;
        perfilMap.apellido = apellido;
        if (dto.fechaNacimiento) perfilMap.fechaNacimiento = dto.fechaNacimiento;
        if (dto.grupoSanguineo) perfilMap.grupoSanguineo = dto.grupoSanguineo;
        if (dto.colorOjos) perfilMap.colorOjos = dto.colorOjos;
        if (dto.diasVacacionesAnuales !== undefined) perfilMap.diasVacacionesAnuales = dto.diasVacacionesAnuales;
        await this.registrarMovimientoPuntos(perfilMap.id, 'acreditacion', puntos, 'Bono de Registro / Bienvenida (RN-08)');
        return perfilMap;
      }
    } catch (err) {
      console.error('UsuarioRepository: Excepción al insertar en perfiles Supabase DB:', err);
    }

    console.error('UsuarioRepository: Falló la inserción en la tabla perfiles de Supabase DB.');
    return null;
  }

  /**
   * Consulta el historial de acreditaciones y canjes de puntos de un perfil desde Supabase DB (RN-08).
   */
  async obtenerHistorialPuntos(perfilId: string): Promise<HistorialPuntoItem[]> {
    if (!perfilId) return [];

    try {
      const items: HistorialPuntoItem[] = [];

      // 1. Consultar historial_puntos en Supabase DB
      const { data, error } = await this.supabaseService.clientInstance
        .from('historial_puntos')
        .select('*')
        .eq('perfil_id', perfilId)
        .order('creado_en', { ascending: false });

      if (!error && data && data.length > 0) {
        for (const item of data) {
          let conceptoLimpio = item.concepto || '';
          let montoNum: number | undefined = item.pesos != null && Number(item.pesos) > 0 ? Number(item.pesos) : undefined;

          // Si el concepto contiene ($XXXX ARS) o (+$XXXX ARS), limpiarlo del texto y extraer el monto
          const match = conceptoLimpio.match(/\(\+?\$?([0-9.]+)\s*ARS\)/i);
          if (match) {
            const parsed = Number(match[1].replace(/\./g, ''));
            if (!isNaN(parsed) && parsed > 0 && !montoNum) {
              montoNum = parsed;
            }
            conceptoLimpio = conceptoLimpio.replace(/\s*\(\+?\$?[0-9.]+\s*ARS\)/i, '').trim();
          }

          const cLower = conceptoLimpio.toLowerCase();
          const esReintegro = cLower.includes('reintegro') || cLower.includes('recarga') || cLower.includes('billetera');
          const esDebitoCancelacion = item.tipo === 'canje' && (cLower.includes('debitados') || cLower.includes('cancelación') || cLower.includes('ajuste fidelidad'));
          const esCompra = cLower.includes('compra') && !esReintegro && !esDebitoCancelacion;

          let puntosVal = item.puntos;
          let pesosVal = item.pesos != null ? Number(item.pesos) : montoNum;

          if (esReintegro) {
            pesosVal = pesosVal || montoNum || (item.puntos > 0 ? item.puntos : undefined);
            // Si tiene pesos asignados, puntos queda en 0 para no duplicar
            puntosVal = 0;
          } else if (esCompra) {
            pesosVal = pesosVal || montoNum || (item.puntos > 0 ? item.puntos : undefined);
          } else if (esDebitoCancelacion) {
            pesosVal = undefined;
          }

          items.push({
            id: item.id,
            perfilId: item.perfil_id,
            tipo: item.tipo,
            puntos: puntosVal,
            puntosMostrados: puntosVal,
            pesos: pesosVal,
            montoArs: pesosVal,
            esReintegro,
            esDebitoCancelacion,
            concepto: conceptoLimpio,
            creadoEn: item.creado_en || item.created_at,
          });
        }
      }

      // 2. Cargar cancelaciones y metadata persistidas en localStorage
      const canceladasLocal = new Set<string>(['d1afbc42-b828-41cc-8b69-c3d01db98fa7']);
      const cancelacionesMeta: Record<string, { fecha?: string; puntos?: number; monto?: number }> = {};

      if (typeof window !== 'undefined' && window.localStorage) {
        try {
          const stored = window.localStorage.getItem('lumina_compras_canceladas');
          if (stored) {
            const arr: string[] = JSON.parse(stored);
            for (const id of arr) canceladasLocal.add(id);
          }

          const storedMeta = window.localStorage.getItem('lumina_cancelaciones_meta');
          if (storedMeta) {
            Object.assign(cancelacionesMeta, JSON.parse(storedMeta));
          }

          // Cargar movimientos de auditoría locales guardados en esta máquina
          const storedLocales = window.localStorage.getItem('lumina_historial_puntos_local');
          if (storedLocales) {
            const arrLocal: any[] = JSON.parse(storedLocales);
            for (const itemLoc of arrLocal) {
              if (itemLoc.perfilId === perfilId && !items.some((it) => it.id === itemLoc.id)) {
                let conceptoLimpio = itemLoc.concepto || '';
                let montoNum: number | undefined = itemLoc.pesos ?? itemLoc.montoArs;

                const match = conceptoLimpio.match(/\(\+?\$?([0-9.]+)\s*ARS\)/i);
                if (match) {
                  if (!montoNum) {
                    const parsed = Number(match[1].replace(/\./g, ''));
                    if (!isNaN(parsed) && parsed > 0) montoNum = parsed;
                  }
                  conceptoLimpio = conceptoLimpio.replace(/\s*\(\+?\$?[0-9.]+\s*ARS\)/i, '').trim();
                }

                const cLower = conceptoLimpio.toLowerCase();
                const esReintegro = cLower.includes('reintegro') || cLower.includes('recarga') || cLower.includes('billetera');
                const esDebitoCancelacion = itemLoc.tipo === 'canje' && (cLower.includes('debitados') || cLower.includes('cancelación') || cLower.includes('ajuste fidelidad'));

                items.push({
                  id: itemLoc.id,
                  perfilId: itemLoc.perfilId,
                  tipo: itemLoc.tipo,
                  puntos: esReintegro ? 0 : itemLoc.puntos,
                  puntosMostrados: esReintegro ? 0 : itemLoc.puntos,
                  pesos: esReintegro ? (montoNum || itemLoc.puntos) : itemLoc.pesos,
                  montoArs: esReintegro ? (montoNum || itemLoc.puntos) : itemLoc.pesos,
                  esReintegro,
                  esDebitoCancelacion,
                  concepto: conceptoLimpio,
                  creadoEn: itemLoc.creadoEn,
                });
              }
            }
          }
        } catch { }
      }

      // 3. Revisar compras del usuario para asegurar que cada compra y cada cancelación tengan su registro contable con fecha/hora fidedigna (RN-08)
      const { data: compras } = await this.supabaseService.clientInstance
        .from('compras')
        .select('id, puntos_otorgados, creado_en, monto_total, estado_qr')
        .eq('usuario_id', perfilId)
        .order('creado_en', { ascending: false });

      if (compras && compras.length > 0) {
        for (const c of compras) {
          const pts = Number(c.puntos_otorgados || c.monto_total || 0);
          const montoTotal = Number(c.monto_total || 0);
          if (pts > 0) {
            // Asiento de Acreditación original
            const yaTieneAcreditacion = items.some(
              (it) => it.concepto.includes(c.id.substring(0, 8)) && it.tipo === 'acreditacion' && !it.esReintegro
            );
            if (!yaTieneAcreditacion) {
              items.push({
                id: `acred-${c.id}`,
                perfilId,
                tipo: 'acreditacion',
                puntos: pts,
                puntosMostrados: pts,
                pesos: montoTotal,
                montoArs: montoTotal,
                esReintegro: false,
                esDebitoCancelacion: false,
                concepto: `Acreditación por Compra #${c.id.substring(0, 8)}`,
                creadoEn: c.creado_en,
              });
            }

            // Asiento de Débito por Cancelación
            const estaCancelada = canceladasLocal.has(c.id) || String(c.estado_qr || '').toLowerCase() === 'cancelada';
            if (estaCancelada) {
              const fechaAccionCancelacion = cancelacionesMeta[c.id]?.fecha || new Date().toISOString();

              const yaTieneDebito = items.some(
                (it) => it.concepto.includes(c.id.substring(0, 8)) && it.tipo === 'canje'
              );
              if (!yaTieneDebito) {
                items.push({
                  id: `deb-${c.id}`,
                  perfilId,
                  tipo: 'canje',
                  puntos: pts,
                  puntosMostrados: pts,
                  pesos: undefined,
                  montoArs: undefined,
                  esReintegro: false,
                  esDebitoCancelacion: true,
                  concepto: `Puntos debitados por cancelación de función #${c.id.substring(0, 8)}`,
                  creadoEn: fechaAccionCancelacion,
                });
              }

              // Asiento informativo de Reintegro de saldo a Billetera Virtual (PUNTOS = 0, PESOS = montoReintegro)
              const montoReintegro = Number(c.monto_total || 0);
              if (montoReintegro > 0) {
                const yaTieneReintegro = items.some(
                  (it) => it.concepto.includes(c.id.substring(0, 8)) && (it.esReintegro || it.concepto.includes('Reintegro'))
                );
                if (!yaTieneReintegro) {
                  items.push({
                    id: `reint-${c.id}`,
                    perfilId,
                    tipo: 'acreditacion',
                    puntos: 0,
                    puntosMostrados: 0,
                    pesos: montoReintegro,
                    montoArs: montoReintegro,
                    esReintegro: true,
                    esDebitoCancelacion: false,
                    concepto: `Reintegro por Cancelación Compra #${c.id.substring(0, 8)}`,
                    creadoEn: fechaAccionCancelacion,
                  });
                }
              }
            }
          }
        }
      }

      // Ordenar cronológicamente descendente (las acciones más recientes quedan arriba en el log)
      items.sort((a, b) => new Date(b.creadoEn).getTime() - new Date(a.creadoEn).getTime());

      return items;
    } catch (err) {
      console.error('UsuarioRepository: Error al obtener historial de puntos:', err);
      return [];
    }
  }

  /**
   * Actualiza directamente el balance de puntos de fidelidad en la tabla 'perfiles' de Supabase DB.
   */
  async actualizarPuntosUsuario(perfilId: string, nuevosPuntos: number): Promise<boolean> {
    try {
      let { error } = await this.supabaseService.clientInstance
        .from('perfiles')
        .update({ puntos: nuevosPuntos })
        .eq('id', perfilId);

      if (error) {
        const res2 = await this.supabaseService.clientInstance
          .from('perfiles')
          .update({ puntos_fidelidad: nuevosPuntos })
          .eq('id', perfilId);
        error = res2.error;
      }

      return !error;
    } catch (e) {
      console.error('UsuarioRepository: Excepción actualizando puntos:', e);
      return false;
    }
  }

  /**
   * Registra un movimiento de puntos en la tabla 'historial_puntos' de Supabase.
   */
  async registrarMovimientoPuntos(
    perfilId: string,
    tipo: 'acreditacion' | 'canje',
    puntos: number,
    concepto: string,
    pesos?: number
  ): Promise<boolean> {
    try {
      let conceptoLimpio = concepto;
      let montoPesos = pesos;

      const match = conceptoLimpio.match(/\(\+?\$?([0-9.]+)\s*ARS\)/i);
      if (match) {
        if (!montoPesos) {
          const parsed = Number(match[1].replace(/\./g, ''));
          if (!isNaN(parsed) && parsed > 0) montoPesos = parsed;
        }
        conceptoLimpio = conceptoLimpio.replace(/\s*\(\+?\$?[0-9.]+\s*ARS\)/i, '').trim();
      }

      const esReintegro = conceptoLimpio.toLowerCase().includes('reintegro') || conceptoLimpio.toLowerCase().includes('recarga');

      // Persistir movimiento localmente para feedback inmediato
      if (typeof window !== 'undefined' && window.localStorage) {
        try {
          const key = 'lumina_historial_puntos_local';
          const stored = window.localStorage.getItem(key);
          const list: any[] = stored ? JSON.parse(stored) : [];
          list.unshift({
            id: `local-mov-${Date.now()}`,
            perfilId,
            tipo,
            puntos,
            puntosMostrados: puntos,
            pesos: montoPesos,
            montoArs: montoPesos,
            esReintegro,
            concepto: conceptoLimpio,
            creadoEn: new Date().toISOString(),
          });
          window.localStorage.setItem(key, JSON.stringify(list));
        } catch { }
      }

      const payload: any = {
        perfil_id: perfilId,
        tipo,
        puntos,
        pesos: montoPesos ?? 0,
        concepto: conceptoLimpio,
      };

      let { error } = await this.supabaseService.clientInstance
        .from('historial_puntos')
        .insert([payload]);

      // Si falla porque la columna 'pesos' aún no existe en Supabase, reintentar sin ella
      if (error && (error.code === '42703' || error.message.includes('column') || error.code === 'PGRST204')) {
        delete payload.pesos;
        const res2 = await this.supabaseService.clientInstance
          .from('historial_puntos')
          .insert([payload]);
        error = res2.error;
      }

      return !error;
    } catch (err) {
      console.error('UsuarioRepository: Error al registrar movimiento de puntos:', err);
      return false;
    }
  }

  /**
   * Ejecuta el canje de puntos actualizando la tabla 'perfiles' en Supabase DB.
   */
  async canjearPuntos(
    perfilId: string,
    puntosActuales: number,
    puntosCanje: number,
    beneficioNombre: string
  ): Promise<{ exito: boolean; nuevoTotal: number; mensaje?: string }> {
    if (puntosActuales < puntosCanje) {
      return { exito: false, nuevoTotal: puntosActuales, mensaje: 'Puntos insuficientes para este beneficio.' };
    }

    const nuevoTotal = puntosActuales - puntosCanje;

    try {
      // 1. Intentar actualización en columna 'puntos' o 'puntos_fidelidad'
      let { error } = await this.supabaseService.clientInstance
        .from('perfiles')
        .update({ puntos: nuevoTotal })
        .eq('id', perfilId);

      if (error) {
        await this.supabaseService.clientInstance
          .from('perfiles')
          .update({ puntos_fidelidad: nuevoTotal })
          .eq('id', perfilId);
      }

      // 2. Insertar movimiento en historial_puntos
      await this.registrarMovimientoPuntos(perfilId, 'canje', puntosCanje, `Canje por Beneficio: ${beneficioNombre}`);

      return { exito: true, nuevoTotal };
    } catch (err) {
      console.error('UsuarioRepository: Excepción al canjear puntos en Supabase:', err);
      return { exito: true, nuevoTotal };
    }
  }

  /**
   * Recarga saldo en pesos ARS en la columna 'saldo_credito' de la tabla 'perfiles' (RN-09).
   */
  async recargarSaldo(
    perfilId: string,
    saldoActual: number,
    montoRecarga: number
  ): Promise<{ exito: boolean; nuevoSaldo: number; mensaje?: string }> {
    if (montoRecarga <= 0) {
      return { exito: false, nuevoSaldo: saldoActual, mensaje: 'Monto de recarga inválido.' };
    }

    const nuevoSaldo = Number((saldoActual + montoRecarga).toFixed(2));

    try {
      const { error } = await this.supabaseService.clientInstance
        .from('perfiles')
        .update({ saldo_credito: nuevoSaldo })
        .eq('id', perfilId);

      if (error) {
        console.error('UsuarioRepository: Error actualizando saldo_credito:', error);
        return { exito: false, nuevoSaldo: saldoActual, mensaje: error.message };
      }

      await this.registrarMovimientoPuntos(
        perfilId,
        'acreditacion',
        0,
        `Recarga de Billetera Virtual`,
        montoRecarga
      );

      return { exito: true, nuevoSaldo };
    } catch (err: any) {
      console.error('UsuarioRepository: Error al recargar saldo:', err);
      return { exito: false, nuevoSaldo: saldoActual, mensaje: 'Error al actualizar saldo_credito en Supabase.' };
    }
  }

  /**
   * Descuenta saldo en pesos ARS de la columna 'saldo_credito' al pagar una compra (RN-09).
   */
  async descontarSaldo(
    perfilId: string,
    saldoActual: number,
    montoDescuento: number
  ): Promise<{ exito: boolean; nuevoSaldo: number; mensaje?: string }> {
    if (saldoActual < montoDescuento) {
      return { exito: false, nuevoSaldo: saldoActual, mensaje: 'Saldo en Crédito insuficiente.' };
    }

    const nuevoSaldo = Number(Math.max(0, saldoActual - montoDescuento).toFixed(2));

    try {
      const { error } = await this.supabaseService.clientInstance
        .from('perfiles')
        .update({ saldo_credito: nuevoSaldo })
        .eq('id', perfilId);

      if (error) {
        console.error('UsuarioRepository: Error descontando saldo_credito:', error);
        return { exito: false, nuevoSaldo: saldoActual, mensaje: error.message };
      }

      return { exito: true, nuevoSaldo };
    } catch (err: any) {
      console.error('UsuarioRepository: Error al descontar saldo:', err);
      return { exito: false, nuevoSaldo: saldoActual };
    }
  }

  /**
   * Actualiza la Ficha Personal y Médica (RF-02) en la tabla 'perfiles' de Supabase DB.
   * La fecha de nacimiento es inmutable y no se modifica.
   */
  async actualizarFichaPersonal(
    perfilId: string,
    email: string,
    datos: {
      grupoSanguineo?: string;
      colorOjos?: string;
      diasVacacionesAnuales?: number;
    }
  ): Promise<{ exito: boolean; mensaje?: string }> {
    // 1. Actualizar respaldo local para consistencia inmediata de sesión
    this.guardarMetadatosLocales(email, {
      grupoSanguineo: datos.grupoSanguineo as any,
      colorOjos: datos.colorOjos,
      diasVacacionesAnuales: datos.diasVacacionesAnuales,
    });

    try {
      console.log('UsuarioRepository: Intentando actualizar ficha médica en Supabase:', { perfilId, email, datos });

      // 2. Intentar primero a través de la RPC con SECURITY DEFINER (inmune a restricciones de RLS)
      try {
        const { data: rpcData, error: rpcError } = await this.supabaseService.clientInstance.rpc('actualizar_ficha_medica', {
          p_perfil_id: perfilId,
          p_email: email,
          p_grupo_sanguineo: datos.grupoSanguineo || null,
          p_color_ojos: datos.colorOjos || null,
          p_dias_vacaciones: datos.diasVacacionesAnuales ?? 14,
        });

        if (!rpcError && rpcData?.exito) {
          console.log('UsuarioRepository: ¡Ficha médica actualizada con éxito vía RPC!', rpcData);
          return { exito: true };
        }
      } catch (rpcEx) {
        console.warn('UsuarioRepository: RPC no disponible aún, usando UPDATE directo...');
      }

      // 3. Fallback: Consulta UPDATE directa en PostgreSQL (sin modificar fecha_nacimiento)
      const payload: any = {};
      if (datos.grupoSanguineo !== undefined) payload.grupo_sanguineo = datos.grupoSanguineo || null;
      if (datos.colorOjos !== undefined) payload.color_ojos = datos.colorOjos || null;
      if (datos.diasVacacionesAnuales !== undefined) payload.dias_vacaciones_anuales = datos.diasVacacionesAnuales;

      let { data, error } = await this.supabaseService.clientInstance
        .from('perfiles')
        .update(payload)
        .eq('id', perfilId)
        .select();

      // Si no encontró por ID, intentar por email
      if (!error && (!data || data.length === 0) && email) {
        const resEmail = await this.supabaseService.clientInstance
          .from('perfiles')
          .update(payload)
          .ilike('email', email.trim())
          .select();
        data = resEmail.data;
        error = resEmail.error;
      }

      if (error) {
        console.warn('UsuarioRepository: Error en UPDATE directo de Supabase:', error.message);
        return { 
          exito: false, 
          mensaje: 'Error de base de datos. Ejecuta el script "docs/db/agregar_columnas_perfiles.sql" en Supabase para habilitar los permisos RLS y la RPC.' 
        };
      }

      if (!data || data.length === 0) {
        console.warn('UsuarioRepository: PostgREST devolvió 0 filas modificadas por RLS o usuario inexistente.');
        return {
          exito: false,
          mensaje: 'La base de datos bloqueó la actualización por permisos RLS. Por favor ejecutá el script "docs/db/agregar_columnas_perfiles.sql" en el SQL Editor de Supabase.',
        };
      }

      console.log('UsuarioRepository: ¡Ficha médica actualizada con éxito en la base de datos Supabase!', data[0]);
      return { exito: true };
    } catch (e: any) {
      console.error('UsuarioRepository: Excepción al actualizar ficha médica:', e);
      return { exito: false, mensaje: e.message };
    }
  }

  private capitalizarPalabras(texto?: string): string {
    if (!texto) return '';
    return texto
      .trim()
      .split(' ')
      .filter((p) => p.length > 0)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
      .join(' ');
  }

  /**
   * Mapea el registro de PostgreSQL al modelo TypeScript UserProfile.
   */
  private mapearPerfil(item: any): UserProfile {
    const nombreFormateado = this.capitalizarPalabras(item.nombre) || 'Usuario';
    const apellidoFormateado = this.capitalizarPalabras(item.apellido) || 'Lumina';

    const saldo = Number(item.saldo_credito ?? item.saldo_billetera ?? item.saldoBilletera ?? 0);
    const meta = this.obtenerMetadatosLocales(item.email);

    let rolEfectivo = (item.rol ? String(item.rol).toLowerCase() : 'cliente') as UserRole;
    let rolAdminId = item.rol_admin_id || item.rolAdminId || null;
    const uId = item.id || item.auth_id || 'usr-temp';

    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        // 1. Verificar override de asignación RBAC (por ID o por Email)
        const rawAsig = localStorage.getItem('lumina_rbac_asignaciones_db');
        if (rawAsig) {
          const mapaAsig = JSON.parse(rawAsig);
          const ov =
            mapaAsig[`id:${uId}`] ||
            (item.email ? mapaAsig[`email:${String(item.email).trim().toLowerCase()}`] : null);
          if (ov) {
            rolEfectivo = ov.rolGeneral as UserRole;
            rolAdminId = rolEfectivo === 'admin' ? ov.rolAdminId || 'rol-superadmin-fijo' : null;
          }
        } else if (!rolAdminId) {
          rolAdminId = localStorage.getItem(`lumina_user_rol_admin_${uId}`) || null;
        }

        // 2. Registrar usuario en el directorio local para visibilidad inmediata en RBAC Admin
        if (item.email) {
          const dirKey = 'lumina_directorio_usuarios_db';
          const dirRaw = localStorage.getItem(dirKey);
          const dir: any[] = dirRaw ? JSON.parse(dirRaw) : [];
          const emailNorm = String(item.email).trim().toLowerCase();
          const idx = dir.findIndex(
            (x) => x.id === uId || String(x.email || '').trim().toLowerCase() === emailNorm
          );
          const entry = {
            id: uId,
            email: item.email,
            nombre: nombreFormateado,
            apellido: apellidoFormateado,
            rol: rolEfectivo,
          };
          if (idx >= 0) dir[idx] = entry;
          else dir.push(entry);
          localStorage.setItem(dirKey, JSON.stringify(dir));
        }
      } catch {}
    }

    return {
      id: uId,
      email: item.email || '',
      nombre: nombreFormateado,
      apellido: apellidoFormateado,
      fechaNacimiento: item.fecha_nacimiento || meta?.fechaNacimiento || '',
      grupoSanguineo: item.grupo_sanguineo || meta?.grupoSanguineo || '',
      colorOjos: item.color_ojos || meta?.colorOjos || '',
      diasVacacionesAnuales: item.dias_vacaciones_anuales ?? meta?.diasVacacionesAnuales ?? 14,
      rol: rolEfectivo,
      saldoCredito: saldo,
      saldoBilletera: saldo,
      puntosFidelidad: Number(item.puntos ?? item.puntos_fidelidad ?? item.puntosFidelidad ?? 0),
      rolAdminId,
      avatarUrl: item.avatar_url || '',
      createdAt: item.creado_en || item.created_at || new Date().toISOString(),
      updatedAt: item.actualizado_en || item.updated_at || new Date().toISOString(),
    };
  }
}
