/**
 * ============================================================================
 * Servicio Base de Supabase (SupabaseService) - Arquitectura Core
 * ============================================================================
 *
 * Propósito:
 * Proporcionar una única instancia singleton (`providedIn: 'root'`) del cliente
 * de Supabase (`@supabase/supabase-js`) para toda la aplicación Angular.
 *
 * ¿Cómo funciona?
 * 1. Inicialización:
 *    - Se crea la conexión con la API de Supabase utilizando la URL del proyecto
 *      y la clave pública ('anon') definidas en los archivos de entorno (`environment.ts`).
 * 2. Gestión de Sesión y Autenticación:
 *    - `persistSession: true`: Persiste automáticamente el token JWT en el LocalStorage
 *      del navegador para mantener la sesión del usuario activa entre recargas.
 *    - `autoRefreshToken: true`: Renueva automáticamente el token de acceso antes
 *      de que expire, garantizando una navegación continua sin desconexiones abruptas.
 *    - `detectSessionInUrl: true`: Permite procesar enlaces mágicos (magic links) y
 *      redirecciones de OAuth (Google / GitHub) al regresar al sitio.
 * 3. Servicios integrados disponibles a través del getter `client`:
 *    - `auth`: Registro, login por credenciales y OAuth, recuperación de contraseñas.
 *    - `from('tabla')`: Operaciones CRUD sobre PostgreSQL protegidas por Row Level Security (RLS).
 *    - `channel('nombre')`: Conexión WebSocket bidireccional para eventos en tiempo real (ej. reserva de butacas).
 *    - `storage.from('bucket')`: Subida y consulta de archivos multimedia (pósters, avatares, banners).
 *    - `rpc('procedimiento')`: Invocación de procedimientos transaccionales ACID en la base de datos.
 */

import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class SupabaseService {
  /**
   * Instancia única encapsulada del cliente de Supabase.
   */
  private readonly client: SupabaseClient;

  constructor() {
    this.client = createClient(
      environment.supabase.url,
      environment.supabase.anonKey,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      }
    );
  }

  /**
   * Getter público para exponer el cliente de Supabase a otros servicios de la capa de dominio.
   */
  get clientInstance(): SupabaseClient {
    return this.client;
  }
}
