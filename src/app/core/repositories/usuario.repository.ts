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
   * Registra e inserta un nuevo perfil de usuario directamente en la base de datos Supabase,
   * tolerando las columnas exactas presentes en la tabla 'perfiles'.
   */
  async crearPerfil(dto: ClientRegistrationDto & { authId?: string; rol?: UserRole; puntosIniciales?: number; saldoInicial?: number }): Promise<UserProfile | null> {
    const puntos = dto.puntosIniciales ?? 100;
    const saldo = dto.saldoInicial ?? 0;
    const rol = dto.rol || 'cliente';
    const nombre = dto.nombre || (rol === 'admin' ? 'Nicolás (Admin)' : rol === 'empleado' ? 'Carlos (Empleado)' : 'Sofía (Cliente)');
    const apellido = dto.apellido || 'Lumina';

    try {
      // 1. Probar inserción incluyendo nombre y apellido
      const targetId = dto.authId && dto.authId.length > 20 ? dto.authId : crypto.randomUUID();
      const payloadConNombre: any = {
        id: targetId,
        email: dto.email,
        nombre: nombre,
        apellido: apellido,
        rol: rol,
        puntos: puntos,
        saldo_credito: saldo,
      };

      console.log('UsuarioRepository: Insertando perfil en Supabase DB con payload:', payloadConNombre);

      let { data, error } = await this.supabaseService.clientInstance
        .from('perfiles')
        .insert([payloadConNombre])
        .select()
        .maybeSingle();

      // 2. Si la tabla no tiene aún las columnas 'nombre' o 'apellido', probar payload base sin ellas
      if (error && (error.message.includes('nombre') || error.message.includes('apellido') || error.code === 'PGRST204')) {
        console.warn('UsuarioRepository: La tabla perfiles no tiene aún columnas nombre/apellido, reintentando con payload base...');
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

        if (resBase.data) {
          data = resBase.data;
          error = null;
        } else {
          error = resBase.error;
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
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('historial_puntos')
        .select('*')
        .eq('perfil_id', perfilId)
        .order('creado_en', { ascending: false });

      if (error || !data) {
        return [];
      }

      return data.map((item: any) => ({
        id: item.id,
        perfilId: item.perfil_id,
        tipo: item.tipo,
        puntos: item.puntos,
        concepto: item.concepto,
        creadoEn: item.creado_en || item.created_at,
      }));
    } catch (err) {
      console.error('UsuarioRepository: Error al obtener historial de puntos:', err);
      return [];
    }
  }

  /**
   * Registra un movimiento de puntos en la tabla 'historial_puntos' de Supabase.
   */
  async registrarMovimientoPuntos(
    perfilId: string,
    tipo: 'acreditacion' | 'canje',
    puntos: number,
    concepto: string
  ): Promise<boolean> {
    try {
      const { error } = await this.supabaseService.clientInstance
        .from('historial_puntos')
        .insert([
          {
            perfil_id: perfilId,
            tipo,
            puntos,
            concepto,
          },
        ]);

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

    return {
      id: item.id || item.auth_id || 'usr-temp',
      email: item.email || '',
      nombre: nombreFormateado,
      apellido: apellidoFormateado,
      fechaNacimiento: item.fecha_nacimiento || '2000-01-01',
      grupoSanguineo: item.grupo_sanguineo || '0+',
      colorOjos: item.color_ojos || 'Marrón',
      diasVacacionesAnuales: item.dias_vacaciones_anuales ?? 14,
      rol: (item.rol ? String(item.rol).toLowerCase() : 'cliente') as UserRole,
      saldoCredito: saldo,
      saldoBilletera: saldo,
      puntosFidelidad: Number(item.puntos ?? item.puntos_fidelidad ?? item.puntosFidelidad ?? 0),
      avatarUrl: item.avatar_url || '',
      createdAt: item.creado_en || item.created_at || new Date().toISOString(),
      updatedAt: item.actualizado_en || item.updated_at || new Date().toISOString(),
    };
  }
}
