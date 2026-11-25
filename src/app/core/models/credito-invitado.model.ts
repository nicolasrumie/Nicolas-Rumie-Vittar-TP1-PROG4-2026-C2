/**
 * ============================================================================
 * Modelo de Crédito Pendiente para Invitados (CreditoInvitado) - RN-21.2
 * ============================================================================
 *
 * Propósito:
 * Resguardar el importe reintegrado de compras realizadas por usuarios anónimos
 * o invitados (usuario_id IS NULL) ante la cancelación de una función por
 * incidencias técnicas del cine (RF-21 / RN-21).
 *
 * Permite redimir dicho saldo ingresando el correo electrónico en el proceso
 * de compra o Candy Bar.
 */

export interface CreditoInvitado {
  id: string;
  compraId?: string | null;
  funcionId?: string | null;
  peliculaTitulo?: string | null;
  emailContacto: string;
  monto: number;
  motivo: string;
  canjeado: boolean;
  fechaCanje?: string | null;
  compraCanjeId?: string | null;
  fechaCreacion: string;
}
