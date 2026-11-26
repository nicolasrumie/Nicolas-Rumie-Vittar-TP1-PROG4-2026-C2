/**
 * ============================================================================
 * Modelo de Lista de Espera para Funciones Agotadas (RF-20 / RN-20)
 * ============================================================================
 *
 * Reglas de Negocio:
 * - RN-20.1: Habilitado únicamente con aforo al 100% (butacas_disponibles == 0)
 *            o cuando los cupos liberados están retenidos en turno exclusivo.
 * - RN-20.2: Cola FIFO estricta (posicion = 1, 2, 3...) con unicidad activa
 *            por usuario y función.
 * - RN-20.3: Notificación inmediata ('espera_turno') al liberar cupo.
 * - RN-20.4: Ventana exclusiva de 15 minutos (expira_en = now() + 15 min);
 *            si expira sin compra, pasa a 'expirado' y notifica al siguiente.
 * - RN-20.5: Consulta de puesto y cuenta regresiva en el perfil del cliente.
 * - RN-20.6: Telemetría de demanda en grilla administrativa de funciones.
 */

export type EstadoListaEspera = 'en_espera' | 'notificado' | 'expirado' | 'comprado';

export interface InscripcionListaEspera {
  id: string;
  funcionId: string;
  usuarioId: string;
  usuarioNombre?: string;
  usuarioEmail?: string;
  peliculaTitulo?: string;
  salaNombre?: string;
  fechaHoraFuncion?: string;
  formatoFuncion?: string;
  posicion: number;
  /** Posición efectiva actual entre quienes permanecen aguardando en la fila */
  puestoActual: number;
  estado: EstadoListaEspera;
  notificadoEn?: string | null;
  expiraEn?: string | null;
  creadoEn: string;
  /** Códigos de butacas liberadas retenidas durante la ventana exclusiva de 15 min */
  butacasRetenidas?: string[];
}

export interface CrearInscripcionEsperaDto {
  funcionId: string;
  usuarioId: string;
  usuarioNombre?: string;
  usuarioEmail?: string;
  peliculaTitulo?: string;
  salaNombre?: string;
  fechaHoraFuncion?: string;
  formatoFuncion?: string;
}

export interface EstadoEsperaFuncionUsuario {
  miInscripcion: InscripcionListaEspera | null;
  turnosNotificadosActivos: InscripcionListaEspera[];
  totalEnEspera: number;
  butacasRetenidasOtrosUsuarios: string[];
}
