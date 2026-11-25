/**
 * ============================================================================
 * Configuración Principal de Enrutamiento (app.routes.ts) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Definir la navegación de la aplicación soportando Carga Diferida (Lazy Loading) y
 * protección por Guards según los 4 roles de usuario (`invitado`, `cliente`, `empleado`, `admin`).
 */

import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { adminSectionGuard } from './core/guards/admin-section.guard';

export const routes: Routes = [
  // Ruta pública por defecto: Cartelera principal
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'cartelera',
  },
  // Catálogo público de Cartelera (Acceso libre a Invitado y Usuarios Registrados)
  {
    path: 'cartelera',
    loadComponent: () =>
      import('./features/cartelera/cartelera.component').then(
        (m) => m.CarteleraComponent
      ),
  },
  // Confitería y Combos Candy Bar (Acceso libre a Invitado y Usuarios Registrados RF-08)
  {
    path: 'candy-bar',
    loadComponent: () =>
      import('./features/candy-bar/candy-bar.component').then(
        (m) => m.CandyBarComponent
      ),
  },
  // Selección de Butacas y Reserva de Funciones
  {
    path: 'comprar/:funcionId',
    loadComponent: () =>
      import('./features/comprar/comprar.component').then(
        (m) => m.ComprarComponent
      ),
  },
  {
    path: 'comprar',
    loadComponent: () =>
      import('./features/comprar/comprar.component').then(
        (m) => m.ComprarComponent
      ),
  },
  // Perfil del Cliente, Billetera Virtual y Puntos (Protegido por authGuard)
  {
    path: 'perfil',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/auth/perfil/perfil.component').then(
        (m) => m.PerfilComponent
      ),
  },
  // Módulo Operativo de Empleado (Escáner QR y control de salas, accesible por 'empleado' y 'admin')
  {
    path: 'empleado',
    canActivate: [roleGuard(['empleado', 'admin'])],
    loadComponent: () =>
      import('./features/empleado/empleado.component').then(
        (m) => m.EmpleadoComponent
      ),
  },
  // Módulo de Administración Integral (Acceso restringido únicamente al rol 'admin' con RBAC RN-19.3)
  {
    path: 'admin',
    canActivate: [roleGuard(['admin']), adminSectionGuard],
    loadComponent: () =>
      import('./features/admin/admin.component').then(
        (m) => m.AdminComponent
      ),
  },
  // Rutas de Autenticación Pública
  {
    path: 'auth/login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(
        (m) => m.LoginComponent
      ),
  },
  {
    path: 'auth/register',
    loadComponent: () =>
      import('./features/auth/register/register.component').then(
        (m) => m.RegisterComponent
      ),
  },
  // Pantalla de Acceso Restringido / Sin Autorización
  {
    path: 'unauthorized',
    loadComponent: () =>
      import('./features/auth/unauthorized/unauthorized.component').then(
        (m) => m.UnauthorizedComponent
      ),
  },
  // Comodín para rutas no encontradas
  {
    path: '**',
    redirectTo: 'cartelera',
  },
];
