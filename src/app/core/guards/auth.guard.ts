/**
 * ============================================================================
 * Guard de Autenticación (authGuard) - Angular Standalone Functional Guard
 * ============================================================================
 *
 * Propósito:
 * Proteger rutas privadas que requieren que el usuario esté registrado y autenticado
 * (ej. perfil de cliente, billetera de puntos, checkout registrado).
 *
 * ¿Cómo funciona?
 * Evalúa `authService.estaAutenticado()`. Si es falso (estado 'invitado'), redirige a `/auth/login`.
 */

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.estaAutenticado()) {
    return true;
  }

  return router.createUrlTree(['/auth/login'], {
    queryParams: { returnUrl: state.url },
  });
};
