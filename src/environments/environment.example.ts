/**
 * ============================================================================
 * Plantilla de Variables de Entorno (environment.example.ts) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Servir como plantilla de referencia para configurar `environment.ts`
 * y `environment.development.ts` sin versionar credenciales sensibles en Git (RNF-08).
 *
 * Instrucciones:
 * 1. Copiar este archivo como `src/environments/environment.development.ts` (desarrollo local)
 *    y `src/environments/environment.ts` (producción).
 * 2. Completar con los valores de tu proyecto en Supabase (Project Settings -> API).
 */
export const environment = {
  production: false,
  supabase: {
    url: 'https://tu-proyecto-id.supabase.co',
    anonKey: 'tu-clave-anon-publica-aqui',
  },
};
