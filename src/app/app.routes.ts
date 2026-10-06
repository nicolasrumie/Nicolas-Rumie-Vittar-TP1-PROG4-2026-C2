/**
 * ============================================================================
 * Configuración Principal de Enrutamiento (app.routes.ts) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Definir el árbol de navegación de la aplicación con soporte para:
 * 1. Carga Perezosa (Lazy Loading): Segmentación en bundles diferidos para
 *    las áreas de `/admin` y `/empleado`, optimizando el rendimiento y tiempo
 *    de carga inicial (RNF-01).
 * 2. Protección Perimetral mediante Guards:
 *    - `authGuard`: Valida que el usuario tenga sesión activa (token JWT).
 *    - `roleGuard`: Restringe el acceso por rol jerárquico ('admin', 'empleado', 'cliente').
 *
 * ¿Cómo funciona?
 * Las rutas cargan componentes standalone o archivos de subrutas usando `loadChildren`
 * o `loadComponent` con funciones dinámicas `() => import(...)`.
 */

import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  // Ruta pública por defecto: Cartelera principal
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'cartelera',
  },
  // Módulo de Cartelera y Catálogo público (Carga diferida preparada)
  {
    path: 'cartelera',
    children: [],
  },
  // Módulo Administrativo: Backoffice ABM y Analítica (Protegido por rol 'admin')
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard(['admin'])],
    children: [],
  },
  // Módulo de Operaciones: Escaneo QR de salas y confitería (Protegido por rol 'empleado')
  {
    path: 'empleado',
    canActivate: [authGuard, roleGuard(['empleado', 'admin'])],
    children: [],
  },
  // Rutas de Autenticación y Perfil
  {
    path: 'auth',
    children: [],
  },
  // Comodín para páginas no encontradas (404)
  {
    path: '**',
    redirectTo: 'cartelera',
  },
];
