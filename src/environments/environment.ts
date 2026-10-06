/**
 * ============================================================================
 * Entorno de Producción (environment.ts) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Este archivo centraliza la configuración de variables para el entorno
 * productivo de la aplicación (ej. despliegue en Vercel, Netlify o Firebase Hosting).
 *
 * ¿Cómo funciona?
 * 1. Durante el build de producción (`ng build --configuration production`),
 *    Angular CLI reemplaza automáticamente `environment.ts` por las configuraciones
 *    optimizadas definidas en `angular.json` (fileReplacements).
 * 2. Las credenciales de Supabase (URL y clave pública 'anon') permiten que el
 *    cliente de Supabase interactúe de forma segura con la API REST, autenticación,
 *    canales en tiempo real (WebSockets) y Storage con políticas RLS activas.
 *
 * Seguridad (RNF-08):
 * - La clave 'anonKey' es pública y está restringida por Row Level Security (RLS) en PostgreSQL.
 * - NUNCA colocar claves maestras ('service_role') en este archivo ni en el cliente frontend.
 */
export const environment = {
  production: true,
  supabase: {
    url: 'https://your-project-id.supabase.co',
    anonKey: 'your-public-anon-key-here',
  },
};
