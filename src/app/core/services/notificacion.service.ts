/**
 * ============================================================================
 * Servicio de Notificaciones y Push (NotificacionService) - Lumina Cine
 * ============================================================================
 *
 * Implementa el Centro de Notificaciones al Usuario (RF-12) y Web Push (RNF-09).
 * Soporta los 4 disparadores del sistema:
 * 1. 'recordatorio_24h': Aviso preventivo 24h antes de la proyección.
 * 2. 'recordatorio_2h': Aviso urgente 2h antes de la proyección.
 * 3. 'ingreso_sala': Confirmación tras validación de código QR.
 * 4. 'cancelacion_cine' / 'espera_turno': Avisos de contingencia y lista de espera.
 *
 * Resiliencia:
 * Consulta y sincroniza contra la tabla Supabase 'notificaciones_usuario' con
 * resguardo autónomo en LocalStorage ('lumina_notificaciones_db').
 */

import { Injectable, inject, signal, computed, effect } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';
import {
  NotificacionUsuario,
  CrearNotificacionDto,
  TipoNotificacion,
} from '../models/notificacion.model';

const STORAGE_KEY = 'lumina_notificaciones_db';

@Injectable({
  providedIn: 'root',
})
export class NotificacionService {
  private readonly supabaseService = inject(SupabaseService);
  private readonly authService = inject(AuthService);

  readonly notificaciones = signal<NotificacionUsuario[]>([]);
  readonly cargando = signal<boolean>(false);
  readonly panelAbierto = signal<boolean>(false);
  readonly permisoPush = signal<NotificationPermission | 'unsupported'>('default');

  readonly noLeidas = computed(() => {
    return this.notificaciones().filter((n) => !n.leida).length;
  });

  constructor() {
    this.detectarSoportePush();

    // Reaccionar al cambio de usuario autenticado
    effect(() => {
      const user = this.authService.usuario();
      if (user) {
        this.cargarNotificaciones(user.id);
      } else {
        this.notificaciones.set([]);
      }
    });
  }

  private detectarSoportePush(): void {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      this.permisoPush.set(Notification.permission);
    } else {
      this.permisoPush.set('unsupported');
    }
  }

  /**
   * Solicita permisos al navegador para emitir notificaciones de escritorio / móviles (RNF-09).
   */
  async solicitarPermisoPush(): Promise<boolean> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      this.permisoPush.set('unsupported');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      this.permisoPush.set(permission);

      if (permission === 'granted') {
        this.emitirPushNativo(
          '🔔 Notificaciones activadas',
          'Recibirás recordatorios de tus funciones y avisos de sala en tiempo real.'
        );
        return true;
      }
      return false;
    } catch (e) {
      console.warn('NotificacionService: Error al solicitar permisos push:', e);
      return false;
    }
  }

  private emitirPushNativo(titulo: string, cuerpo: string, enlace?: string | null): void {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    try {
      const notif = new Notification(titulo, {
        body: cuerpo,
        icon: 'assets/logo_luminal_128x128.png',
        badge: 'assets/logo_luminal_128x128.png',
      });

      if (enlace) {
        notif.onclick = () => {
          window.focus();
          window.location.href = enlace;
        };
      }
    } catch (e) {
      console.warn('NotificacionService: No se pudo emitir push nativo:', e);
    }
  }

  // =========================================================================
  // PERSISTENCIA LOCAL (FALLBACK Y RESILIENCIA)
  // =========================================================================
  private obtenerDelStorageLocal(): NotificacionUsuario[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  private guardarEnStorageLocal(items: NotificacionUsuario[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.warn('NotificacionService: Error al escribir en LocalStorage:', e);
    }
  }

  // =========================================================================
  // CARGA Y GESTIÓN DE NOTIFICACIONES
  // =========================================================================
  async cargarNotificaciones(usuarioId?: string): Promise<void> {
    const id = usuarioId || this.authService.usuario()?.id;
    if (!id) return;

    this.cargando.set(true);
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('notificaciones_usuario')
        .select('*')
        .eq('usuario_id', id)
        .order('created_at', { ascending: false });

      if (error || !data || data.length === 0) {
        // Fallback LocalStorage
        const locales = this.obtenerDelStorageLocal()
          .filter((n) => n.usuarioId === id)
          .sort((a, b) => new Date(b.fechaCreacion).getTime() - new Date(a.fechaCreacion).getTime());

        // Si no tiene notificaciones, generamos una de bienvenida si es nuevo
        if (locales.length === 0) {
          const bienvenida = this.generarNotificacionBienvenida(id);
          this.notificaciones.set([bienvenida]);
          this.guardarEnStorageLocal([bienvenida]);
        } else {
          this.notificaciones.set(locales);
        }
        return;
      }

      const mapeadas = data.map((item: any) => this.mapearDesdeSupabase(item));
      this.notificaciones.set(mapeadas);
    } catch {
      const locales = this.obtenerDelStorageLocal().filter((n) => n.usuarioId === id);
      this.notificaciones.set(locales);
    } finally {
      this.cargando.set(false);
    }
  }

  /**
   * Crea y emite una nueva notificación para un usuario (RF-12 y RNF-09).
   */
  async crearNotificacion(dto: CrearNotificacionDto): Promise<NotificacionUsuario> {
    const nueva: NotificacionUsuario = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'notif-' + Date.now(),
      usuarioId: dto.usuarioId,
      tipo: dto.tipo,
      titulo: dto.titulo,
      mensaje: dto.mensaje,
      leida: false,
      enlace: dto.enlace || null,
      datosAdicionales: dto.datosAdicionales || null,
      fechaCreacion: new Date().toISOString(),
    };

    // 1. Guardar en Supabase
    try {
      await this.supabaseService.clientInstance.from('notificaciones_usuario').insert({
        id: nueva.id,
        usuario_id: nueva.usuarioId,
        tipo: nueva.tipo,
        titulo: nueva.titulo,
        mensaje: nueva.mensaje,
        leida: nueva.leida,
        enlace: nueva.enlace,
        datos_adicionales: nueva.datosAdicionales,
        created_at: nueva.fechaCreacion,
      });
    } catch (e) {
      console.warn('NotificacionService: Fallback Supabase crear:', e);
    }

    // 2. Guardar en LocalStorage
    const locales = this.obtenerDelStorageLocal();
    locales.unshift(nueva);
    this.guardarEnStorageLocal(locales);

    // 3. Actualizar estado reactivo si corresponde al usuario activo
    const actual = this.authService.usuario();
    if (actual && actual.id === dto.usuarioId) {
      this.notificaciones.update((prev) => [nueva, ...prev]);
    }

    // 4. Emitir push del navegador si está autorizado (RNF-09)
    this.emitirPushNativo(nueva.titulo, nueva.mensaje, nueva.enlace);

    return nueva;
  }

  async marcarComoLeida(id: string): Promise<void> {
    // Supabase
    try {
      await this.supabaseService.clientInstance
        .from('notificaciones_usuario')
        .update({ leida: true })
        .eq('id', id);
    } catch {
      // Ignorar fallback
    }

    // LocalStorage
    const locales = this.obtenerDelStorageLocal();
    const item = locales.find((n) => n.id === id);
    if (item) {
      item.leida = true;
      this.guardarEnStorageLocal(locales);
    }

    // Signal reactivo
    this.notificaciones.update((lista) =>
      lista.map((n) => (n.id === id ? { ...n, leida: true } : n))
    );
  }

  async marcarTodasComoLeidas(): Promise<void> {
    const user = this.authService.usuario();
    if (!user) return;

    // Supabase
    try {
      await this.supabaseService.clientInstance
        .from('notificaciones_usuario')
        .update({ leida: true })
        .eq('usuario_id', user.id);
    } catch {
      // Ignorar fallback
    }

    // LocalStorage
    const locales = this.obtenerDelStorageLocal();
    locales.forEach((n) => {
      if (n.usuarioId === user.id) n.leida = true;
    });
    this.guardarEnStorageLocal(locales);

    // Signal reactivo
    this.notificaciones.update((lista) =>
      lista.map((n) => ({ ...n, leida: true }))
    );
  }

  async eliminarNotificacion(id: string): Promise<void> {
    try {
      await this.supabaseService.clientInstance
        .from('notificaciones_usuario')
        .delete()
        .eq('id', id);
    } catch {
      // Ignorar fallback
    }

    const locales = this.obtenerDelStorageLocal().filter((n) => n.id !== id);
    this.guardarEnStorageLocal(locales);

    this.notificaciones.update((lista) => lista.filter((n) => n.id !== id));
  }

  togglePanel(): void {
    this.panelAbierto.update((v) => !v);
  }

  cerrarPanel(): void {
    this.panelAbierto.set(false);
  }

  // =========================================================================
  // DISPARADORES AUTOMÁTICOS (RECORDATORIOS 24H Y 2H)
  // =========================================================================
  /**
   * Evalúa las compras activas del usuario y genera automáticamente recordatorios
   * de 24 horas y 2 horas si se encuentran dentro de las ventanas temporales (RF-12).
   */
  async evaluarRecordatoriosAutomaticos(compras: any[]): Promise<void> {
    const user = this.authService.usuario();
    if (!user || !compras || compras.length === 0) return;

    const ahora = Date.now();
    const notifsActuales = this.notificaciones();

    for (const compra of compras) {
      if (compra.estadoQr === 'cancelada') continue;

      // Intentar obtener fecha de la función
      const horarioStr = compra.horario || compra.fechaHora;
      if (!horarioStr) continue;

      const fechaFuncion = new Date(horarioStr).getTime();
      if (isNaN(fechaFuncion)) continue;

      const diffMs = fechaFuncion - ahora;
      const diffHoras = diffMs / (1000 * 60 * 60);

      // 1. Recordatorio 24 horas antes (entre 2 y 26 horas de antelación)
      if (diffHoras > 2 && diffHoras <= 26) {
        const yaExiste24h = notifsActuales.some(
          (n) =>
            n.tipo === 'recordatorio_24h' &&
            n.datosAdicionales?.compraId === compra.id
        );

        if (!yaExiste24h) {
          await this.crearNotificacion({
            usuarioId: user.id,
            tipo: 'recordatorio_24h',
            titulo: `📅 Mañana tenés función: ${compra.peliculaTitulo}`,
            mensaje: `Tu función en ${compra.salaNombre} está programada para las ${new Date(fechaFuncion).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} hs. ¡Tené a mano tu ticket QR!`,
            enlace: '/perfil?tab=compras',
            datosAdicionales: {
              compraId: compra.id,
              peliculaTitulo: compra.peliculaTitulo,
              salaNombre: compra.salaNombre,
              horario: compra.horario,
              codigoQr: compra.codigoQr,
            },
          });
        }
      }

      // 2. Recordatorio 2 horas antes (entre 0 y 2.5 horas de antelación)
      if (diffHoras > 0 && diffHoras <= 2.5) {
        const yaExiste2h = notifsActuales.some(
          (n) =>
            n.tipo === 'recordatorio_2h' &&
            n.datosAdicionales?.compraId === compra.id
        );

        if (!yaExiste2h) {
          await this.crearNotificacion({
            usuarioId: user.id,
            tipo: 'recordatorio_2h',
            titulo: `⏰ ¡Tu función de ${compra.peliculaTitulo} comienza pronto!`,
            mensaje: `Faltan menos de 2 horas para el inicio en ${compra.salaNombre}. Te recomendamos ingresar con 15 minutos de anticipación.`,
            enlace: '/perfil?tab=compras',
            datosAdicionales: {
              compraId: compra.id,
              peliculaTitulo: compra.peliculaTitulo,
              salaNombre: compra.salaNombre,
              horario: compra.horario,
              codigoQr: compra.codigoQr,
            },
          });
        }
      }
    }
  }

  private generarNotificacionBienvenida(usuarioId: string): NotificacionUsuario {
    return {
      id: 'notif-bienvenida',
      usuarioId,
      tipo: 'recordatorio_24h',
      titulo: '🍿 ¡Bienvenido a Lúmina Cine!',
      mensaje: 'Acá recibirás alertas de tus entradas, recordatorios de funciones y avisos de sala en tiempo real.',
      leida: false,
      enlace: '/cartelera',
      fechaCreacion: new Date().toISOString(),
    };
  }

  private mapearDesdeSupabase(item: any): NotificacionUsuario {
    return {
      id: item.id,
      usuarioId: item.usuario_id || item.usuarioId,
      tipo: item.tipo || 'recordatorio_24h',
      titulo: item.titulo || 'Notificación Lúmina Cine',
      mensaje: item.mensaje || '',
      leida: item.leida ?? false,
      enlace: item.enlace || null,
      datosAdicionales: item.datos_adicionales || item.datosAdicionales || null,
      fechaCreacion: item.created_at || item.fechaCreacion || new Date().toISOString(),
    };
  }
}
