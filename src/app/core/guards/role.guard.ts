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
 *    `canActivate: [authGuard, roleGuard(['admin'])]`
 * 3. Lee los datos de la ruta (`route.data['expectedRoles']`) o los argumentos pasados
 *    a la función factoría.
 * 4. Obtiene el rol del usuario actual desde su metadata o perfil en Supabase.
 * 5. Si el rol del usuario se encuentra en la lista autorizada, permite el paso (`true`).
 * 6. De lo contrario, redirige a una pantalla de acceso denegado (`/unauthorized`) o al inicio (`/`).
 */

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SupabaseService } from '../services/supabase.service';
import { UserRole } from '../models/user.model';

export const roleGuard = (expectedRoles: UserRole[]): CanActivateFn => {
  return async (route, state) => {
    const supabaseService = inject(SupabaseService);
    const router = inject(Router);

    const { data: { user } } = await supabaseService.clientInstance.auth.getUser();

    if (!user) {
      return router.createUrlTree(['/auth/login']);
    }

    // El rol del usuario puede residir en app_metadata o en la tabla de perfiles
    const userRole = (user.app_metadata?.['role'] || user.user_metadata?.['role'] || 'cliente') as UserRole;

    if (expectedRoles.includes(userRole)) {
      return true;
    }

    // Redirige al inicio si no posee los permisos requeridos
    return router.createUrlTree(['/unauthorized']);
  };
};
