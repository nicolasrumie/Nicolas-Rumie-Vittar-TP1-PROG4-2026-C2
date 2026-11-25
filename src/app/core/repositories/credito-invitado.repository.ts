/**
 * ============================================================================
 * Repositorio de Créditos para Invitados (CreditoInvitadoRepository) - RN-21.2
 * ============================================================================
 *
 * Propósito:
 * Administrar la consulta, persistencia y canje de créditos a favor de usuarios
 * invitados que compraron sin registrarse y cuya función fue suspendida por
 * problemas técnicos del cine (RF-21 / RN-21.2).
 *
 * Estrategia de Resiliencia:
 * Consulta primero la tabla 'creditos_pendientes_invitados' en Supabase DB.
 * Si la tabla aún no fue creada o RLS bloquea la petición, utiliza almacenamiento
 * local seguro ('lumina_creditos_invitados_db') para garantizar funcionalidad ininterrumpida.
 */

import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import { CreditoInvitado } from '../models/credito-invitado.model';

const LOCAL_STORAGE_KEY = 'lumina_creditos_invitados_db';

@Injectable({
  providedIn: 'root',
})
export class CreditoInvitadoRepository {
  private readonly supabaseService = inject(SupabaseService);

  /**
   * Obtiene la lista local de créditos resguardados en LocalStorage.
   */
  private obtenerLocales(): CreditoInvitado[] {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  /**
   * Guarda la lista de créditos en LocalStorage.
   */
  private guardarLocales(creditos: CreditoInvitado[]): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(creditos));
    } catch (e) {
      console.warn('CreditoInvitadoRepository: Error guardando en LocalStorage:', e);
    }
  }

  /**
   * Registra un nuevo crédito resguardado para un usuario invitado.
   */
  async crearCreditoInvitado(dto: {
    compraId?: string | null;
    emailContacto: string;
    monto: number;
    motivo: string;
    peliculaTitulo?: string | null;
    funcionId?: string | null;
  }): Promise<CreditoInvitado> {
    const emailNorm = (dto.emailContacto || '').trim().toLowerCase();
    const nuevoCredito: CreditoInvitado = {
      id: crypto.randomUUID(),
      compraId: dto.compraId || null,
      funcionId: dto.funcionId || null,
      peliculaTitulo: dto.peliculaTitulo || 'Función Cancelada',
      emailContacto: emailNorm,
      monto: Number(dto.monto) || 0,
      motivo: dto.motivo || 'Cancelación técnica de función',
      canjeado: false,
      fechaCreacion: new Date().toISOString(),
    };

    // 1. Guardar localmente de inmediato para garantizar disponibilidad
    const locales = this.obtenerLocales();
    locales.unshift(nuevoCredito);
    this.guardarLocales(locales);

    // 2. Intentar guardar en Supabase DB
    try {
      const payloadDB: any = {
        id: nuevoCredito.id,
        email: emailNorm,
        monto: nuevoCredito.monto,
        motivo: nuevoCredito.motivo,
        canjeado: false,
      };
      if (dto.compraId) payloadDB.compra_id = dto.compraId;

      const { data, error } = await this.supabaseService.clientInstance
        .from('creditos_pendientes_invitados')
        .insert([payloadDB])
        .select()
        .maybeSingle();

      if (error) {
        console.warn('CreditoInvitadoRepository: Tabla remota no disponible, usando fallback local:', error.message);
      } else if (data) {
        console.log('CreditoInvitadoRepository: Crédito resguardado exitosamente en Supabase DB:', data);
      }
    } catch (err) {
      console.warn('CreditoInvitadoRepository: Excepción persistiendo crédito remoto:', err);
    }

    return nuevoCredito;
  }

  /**
   * Consulta todos los créditos vigentes (sin canjear) vinculados a un email de invitado.
   */
  async consultarCreditosPendientesPorEmail(email: string): Promise<CreditoInvitado[]> {
    const emailNorm = (email || '').trim().toLowerCase();
    if (!emailNorm) return [];

    let resultadosRemotos: CreditoInvitado[] = [];

    // 1. Intentar consultar en Supabase DB
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('creditos_pendientes_invitados')
        .select('*')
        .ilike('email', emailNorm)
        .eq('canjeado', false);

      if (!error && data && data.length > 0) {
        resultadosRemotos = data.map((r: any) => ({
          id: r.id,
          compraId: r.compra_id,
          funcionId: r.funcion_id || null,
          peliculaTitulo: r.pelicula_titulo || 'Función Cancelada',
          emailContacto: r.email,
          monto: Number(r.monto || 0),
          motivo: r.motivo || 'Reembolso por suspensión de función',
          canjeado: Boolean(r.canjeado),
          fechaCanje: r.fecha_canje || null,
          compraCanjeId: r.compra_canje_id || null,
          fechaCreacion: r.creado_en || new Date().toISOString(),
        }));
      }
    } catch (err) {
      console.warn('CreditoInvitadoRepository: Error consultando Supabase, usando fallback local:', err);
    }

    // 2. Fusionar con LocalStorage (deduplicando por ID)
    const locales = this.obtenerLocales().filter(
      (c) => c.emailContacto.toLowerCase() === emailNorm && !c.canjeado
    );

    const mapa = new Map<string, CreditoInvitado>();
    for (const r of resultadosRemotos) {
      mapa.set(r.id, r);
    }
    for (const l of locales) {
      if (!mapa.has(l.id)) {
        mapa.set(l.id, l);
      }
    }

    return Array.from(mapa.values());
  }

  /**
   * Obtiene el balance total disponible acumulado por un correo de invitado.
   */
  async obtenerTotalCreditoDisponible(email: string): Promise<{ totalDisponible: number; creditos: CreditoInvitado[] }> {
    const creditos = await this.consultarCreditosPendientesPorEmail(email);
    const totalDisponible = creditos.reduce((sum, c) => sum + c.monto, 0);
    return { totalDisponible, creditos };
  }

  /**
   * Marca como canjeado uno o más créditos tras usarlos en una nueva compra.
   */
  async canjearCredito(id: string, nuevaCompraId?: string | null): Promise<{ exito: boolean; mensaje: string }> {
    // 1. Actualizar en LocalStorage
    const locales = this.obtenerLocales();
    const index = locales.findIndex((c) => c.id === id);
    if (index !== -1) {
      locales[index].canjeado = true;
      locales[index].fechaCanje = new Date().toISOString();
      locales[index].compraCanjeId = nuevaCompraId || null;
      this.guardarLocales(locales);
    }

    // 2. Actualizar en Supabase DB
    try {
      const payloadUpdate: any = {
        canjeado: true,
      };

      const { error } = await this.supabaseService.clientInstance
        .from('creditos_pendientes_invitados')
        .update(payloadUpdate)
        .eq('id', id);

      if (error) {
        console.warn('CreditoInvitadoRepository: Error actualizando crédito remoto:', error.message);
      }
    } catch (e) {
      console.warn('CreditoInvitadoRepository: Excepción al canjear crédito remoto:', e);
    }

    return { exito: true, mensaje: 'Crédito canjeado exitosamente.' };
  }

  /**
   * Canjea hasta un monto específico para un email determinado.
   */
  async canjearCreditosPorMonto(
    email: string,
    montoAReducir: number,
    nuevaCompraId?: string | null
  ): Promise<{ exito: boolean; montoCanjeado: number }> {
    const creditos = await this.consultarCreditosPendientesPorEmail(email);
    let restante = montoAReducir;
    let totalCanjeado = 0;

    for (const c of creditos) {
      if (restante <= 0) break;
      await this.canjearCredito(c.id, nuevaCompraId);
      totalCanjeado += c.monto;
      restante -= c.monto;
    }

    return { exito: true, montoCanjeado: totalCanjeado };
  }
}
