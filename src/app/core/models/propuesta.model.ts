/**
 * ============================================================================
 * Modelo de Propuesta de Película (PropuestaPelicula) - Lumina Cine
 * ============================================================================
 *
 * Requerimiento: RF-18 (Propuesta de Películas por Clientes)
 * Reglas de Negocio: RN-18.1 a RN-18.4
 * - RN-18.1: Clientes autenticados pueden proponer películas.
 * - RN-18.2: Máximo una propuesta en estado 'pendiente' a la vez por usuario.
 * - RN-18.3: Título (2-120 carac.), Sinopsis (10-600 carac.), Justificación (10-600 carac.).
 * - RN-18.4: Aprobación administrativa con precarga directa en catálogo de películas.
 */

export type EstadoPropuesta = 'pendiente' | 'aprobada' | 'rechazada';

export interface PropuestaPelicula {
  id: string;
  usuarioId: string;
  usuarioNombre: string;
  usuarioEmail: string;
  titulo: string;
  sinopsis: string;
  justificacion: string;
  estado: EstadoPropuesta;
  motivoRechazo?: string | null;
  fechaCreacion: string;
  fechaResolucion?: string | null;
}

export interface CrearPropuestaDto {
  usuarioId: string;
  usuarioNombre: string;
  usuarioEmail: string;
  titulo: string;
  sinopsis: string;
  justificacion: string;
}
