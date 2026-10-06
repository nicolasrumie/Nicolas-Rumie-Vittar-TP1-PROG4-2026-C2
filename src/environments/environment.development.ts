/**
 * ============================================================================
 * Entorno de Desarrollo Local (environment.development.ts) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Este archivo contiene los parámetros de configuración utilizados durante
 * la ejecución local (`ng serve` / `npm start`).
 *
 * ¿Cómo funciona?
 * 1. Angular carga este archivo por defecto al correr en modo desarrollo.
 * 2. `production: false` permite habilitar herramientas de depuración, logs
 *    detallados y diagnósticos en consola.
 * 3. Permite apuntar a un proyecto de prueba o sandbox en Supabase sin impactar
 *    los datos de producción.
 *
 * Configuración:
 * Reemplazar con las credenciales de tu proyecto Supabase (Project Settings -> API).
 */
export const environment = {
  production: false,
  supabase: {
    url: 'https://your-project-id.supabase.co',
    anonKey: 'your-public-anon-key-here',
  },
};
