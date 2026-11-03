/**
 * ============================================================================
 * Definición de Tipos de Base de Datos (database.types.ts) - Supabase / PostgreSQL
 * ============================================================================
 *
 * Propósito:
 * Establecer los contratos de tipado estático TypeScript que mapean el esquema
 * relacional en PostgreSQL de Supabase.
 *
 * ¿Cómo funciona?
 * Permite que las operaciones de consulta, inserción y mutación mediante
 * `supabase.from<TableName>('...')` dispongan de autocompletado y validación de tipos
 * en tiempo de compilación, previniendo errores de esquema en tiempo de ejecución.
 *
 * Tablas Principales (según SRS y Reglas de Negocio):
 * - peliculas: Catálogo de filmes con clasificación y duración (RF-04).
 * - salas: Estructura geométrica de 20 filas (RN-02) con filas accesibles J y K (RN-03)
 *   y filas VIP R, S y T (RN-04).
 * - funciones: Grillas de horarios, formatos (2D, 3D, 4D, 5D), preventas (RN-10).
 * - butacas_reservadas: Sincronización en tiempo real vía WebSockets (RF-07).
 * - ordenes: Transacciones atómicas ACID (RN-11) y código QR unificado (RN-07).
 * - candy_bar: Artículos gastronómicos y combos (RF-08).
 * - cupones: Descuentos parametrizables (RF-09).
 * - auditoria: Registro inmutable de operaciones sensibles (RF-16).
 */

export type ClasificacionEtaria = 'ATP' | '+13' | '+16' | '+18';
export type FormatoProyeccion = '2D' | '3D' | '4D' | '5D';
export type TipoButaca = 'estandar' | 'accesible' | 'vip';
export type EstadoButaca = 'libre' | 'bloqueada_temporal' | 'ocupada' | 'seleccionada';

export interface PeliculaRow {
  id: string;
  titulo: string;
  sinopsis: string;
  duracionMinutos: number;
  clasificacionEtaria: ClasificacionEtaria;
  posterUrl: string;
  bannerUrl?: string;
  esPreventa: boolean;
  precioPreventa?: number;
  fechaEstreno: string;
  createdAt: string;
}

export interface SalaRow {
  id: string;
  nombre: string;
  numeroSala: number;
  totalFilas: number; // Por defecto 20 (A a T según RN-02)
  asientosPorBloque: {
    izquierdo: number; // 4
    central: number;   // 20
    derecho: number;   // 4
  };
  activa: boolean;
}

export interface FuncionRow {
  id: string;
  peliculaId: string;
  salaId: string;
  fechaHoraInicio: string;
  fechaHoraFin: string;
  formato: FormatoProyeccion;
  idioma: 'castellano' | 'original';
  subtitulada: boolean;
  precioBase: number;
  descuentoPreventaPorcentaje?: number;
  createdAt: string;
}

export interface OrdenRow {
  id: string;
  usuarioId?: string; // Opcional para ACT-01 (Usuario Invitado)
  emailContacto: string;
  totalArs: number;
  puntosAcreditados: number;
  puntosCanjeados: number;
  codigoQrUnificado: string; // Hash único unificado (RN-07)
  qrConsumidoAcceso: boolean;
  qrConsumidoCandy: boolean;
  fechaCompra: string;
}

export interface AuditoriaRow {
  id: string;
  usuarioId: string;
  tipoEvento: string;
  descripcion: string;
  deltaDatos?: Record<string, unknown>;
  createdAt: string;
}

export interface ResenaRow {
  id: string;
  peliculaId: string;
  perfilId: string;
  calificacion: number;
  comentario: string;
  creadoEn: string;
  usuarioEmail?: string;
  usuarioRol?: string;
}
