/**
 * ============================================================================
 * Guard de Roles y Privilegios (roleGuard) - Control de Acceso Perimetral
 * ============================================================================
 *
 * Propósito:
 * Restringir el acceso a secciones jerárquicas o especializadas de la plataforma:
 * - Administrador del Sistema (`/admin`)
 * - Empleado de Sala y Confitería (`/empleado`)
 * - Cliente / Usuario Registrado (`/perfil`, `/billetera`)
 *
 * ¿Cómo funciona en Angular moderno?
 * 1. Es un guard funcional de orden superior (`roleGuard(allowedRoles: UserRole[])`).
 * 2. Se asocia en la definición de rutas en `app.routes.ts`:
 *    `canActivate: [roleGuard(['admin'])]`
 * 3. Evalúa la Signal reactiva `authService.rol()` para validar el rol del usuario.
 * 4. Si el rol actual se encuentra en la lista autorizada (`expectedRoles`), permite el paso.
 * 5. De lo contrario, redirige a la pantalla de acceso no autorizado `/unauthorized`.
 */

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/user.model';

export const roleGuard = (expectedRoles: UserRole[]): CanActivateFn => {
  return (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    const rolActual = authService.rol();

    if (expectedRoles.includes(rolActual)) {
      return true;
    }

    if (rolActual === 'invitado') {
      return router.createUrlTree(['/auth/login'], {
        queryParams: { returnUrl: state.url },
      });
    }

    return router.createUrlTree(['/unauthorized']);
  };
};
