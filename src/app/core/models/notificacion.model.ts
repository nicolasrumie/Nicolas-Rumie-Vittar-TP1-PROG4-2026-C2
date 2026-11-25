/**
 * ============================================================================
 * Modelo de Notificación al Usuario (NotificacionUsuario) - Lumina Cine
 * ============================================================================
 *
 * Requerimiento: RF-12 (Centro de Notificaciones al Usuario) y RNF-09 (Push API)
 * Disparadores exigidos:
 * - 'recordatorio_24h': Recordatorio 24 horas antes de la proyección.
 * - 'recordatorio_2h': Alerta final 2 horas antes de la proyección.
 * - 'ingreso_sala': Validación exitosa del QR por el personal del cine.
 * - 'cancelacion_cine': Aviso de cancelación de función o contingencia con reintegro.
 * - 'espera_turno': Aviso de butaca disponible por 15 minutos en lista de espera (RF-20).
 */

export type TipoNotificacion =
  | 'recordatorio_24h'
  | 'recordatorio_2h'
  | 'ingreso_sala'
  | 'cancelacion_cine'
  | 'espera_turno';

export interface DatosNotificacionAdicionales {
  compraId?: string;
  funcionId?: string;
  peliculaId?: string;
  peliculaTitulo?: string;
  salaNombre?: string;
  horario?: string;
  codigoQr?: string;
  montoReintegrado?: number;
  butacas?: string[];
  [key: string]: any;
}

export interface NotificacionUsuario {
  id: string;
  usuarioId: string;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  leida: boolean;
  enlace?: string | null;
  datosAdicionales?: DatosNotificacionAdicionales | null;
  fechaCreacion: string;
}

export interface CrearNotificacionDto {
  usuarioId: string;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  enlace?: string | null;
  datosAdicionales?: DatosNotificacionAdicionales | null;
}
