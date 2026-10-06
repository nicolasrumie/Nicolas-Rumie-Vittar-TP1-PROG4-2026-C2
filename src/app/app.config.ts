/**
 * ============================================================================
 * Configuración de la Aplicación (app.config.ts) - Standalone Providers
 * ============================================================================
 *
 * Propósito:
 * Registrar a nivel raíz (`ApplicationConfig`) los proveedores y servicios globales
 * que sustentan la infraestructura de la Progressive Web App (PWA).
 *
 * Proveedores configurados:
 * 1. `provideRouter(routes)`: Habilita el enrutamiento reactivo de Angular con
 *    soporte para rutas hijas y carga diferida (lazy loading).
 * 2. `provideHttpClient()`: Habilita el cliente HTTP estándar de Angular para
 *    comunicación externa y descarga de recursos.
 * 3. `provideServiceWorker('ngsw-worker.js')`:
 *    - Registra el Service Worker de Angular PWA cuando la aplicación está en modo
 *      producción (`!isDevMode()`).
 *    - Permite el almacenamiento en caché de estáticos (HTML, JS, CSS, íconos) y
 *      estrategias de navegación offline para consultar cartelera y pases QR (RNF-02).
 */

import { ApplicationConfig, provideBrowserGlobalErrorListeners, isDevMode } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
