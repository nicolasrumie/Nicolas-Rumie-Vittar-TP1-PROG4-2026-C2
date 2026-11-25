/**
 * ============================================================================
 * Modelos de Usuario y Roles (user.model.ts) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Formalizar las entidades y tipos TypeScript que representan a los actores
 * del sistema según la Especificación de Requerimientos de Software (SRS Sección 3).
 *
 * Actores del Sistema:
 * - ACT-01 (Usuario Invitado): Navega cartelera, compras puntuales sin cuenta.
 * - ACT-02 (Usuario Registrado): Cliente con billetera virtual, puntos y perfil.
 * - ACT-03 (Empleado de Sala y Confitería): Escaneo QR, acceso a sala, despacho candy.
 * - ACT-04 (Administrador del Sistema): Gestión ABM integral, salas, funciones, auditoría.
 *
 * Requisito Funcional RF-02 (Registro Detallado de Clientes):
 * Requiere captura de datos específicos para el perfil del cliente:
 * nombre, apellido, fecha de nacimiento, grupo y factor sanguíneo,
 * color de ojos y cantidad de días de vacaciones anuales.
 */

import { ModuloAdmin } from './rol-admin.model';

export type UserRole = 'invitado' | 'cliente' | 'empleado' | 'admin';

export type GrupoSanguineo = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | '0+' | '0-';

export interface UserProfile {
  id: string; // UUID asociado a auth.users de Supabase
  email: string;
  nombre: string;
  apellido: string;
  fechaNacimiento: string; // Formato ISO YYYY-MM-DD
  grupoSanguineo: GrupoSanguineo;
  colorOjos: string;
  diasVacacionesAnuales: number;
  rol: UserRole;
  saldoCredito: number; // Saldo en ARS en public.perfiles.saldo_credito (RN-09)
  saldoBilletera: number; // Alias para compatibilidad
  puntosFidelidad: number; // Puntos acumulados intransferibles (RN-08)
  rolAdminId?: string | null; // RF-19: Rol administrativo sectorial configurable
  permisosAdmin?: ModuloAdmin[]; // RF-19: Lista de módulos habilitados ('modulo_peliculas', etc.)
  avatarUrl?: string; // Almacenado en Supabase Storage (RNF-04)
  createdAt: string;
  updatedAt: string;
}

export interface ClientRegistrationDto {
  email: string;
  password?: string;
  nombre: string;
  apellido: string;
  fechaNacimiento: string;
  grupoSanguineo: GrupoSanguineo;
  colorOjos: string;
  diasVacacionesAnuales: number;
}
