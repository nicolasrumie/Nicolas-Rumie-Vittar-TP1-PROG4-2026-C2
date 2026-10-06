/**
 * ============================================================================
 * Guard de Autenticación (authGuard) - Angular Standalone Functional Guard
 * ============================================================================
 *
 * Propósito:
 * Proteger rutas privadas que requieren que el usuario haya iniciado sesión
 * previamente (ej. perfil de cliente, historial de compras, checkout registrado).
 *
 * ¿Cómo funciona en Angular moderno?
 * 1. En Angular 17/18+, los guards ya no requieren clases que implementen `CanActivate`;
 *    se declaran como funciones puras del tipo `CanActivateFn`.
 * 2. `inject(Router)`: Utiliza la función `inject()` de Angular para obtener
 *    dependencias directamente dentro del contexto funcional sin constructor.
 * 3. `authGuard` consulta la sesión del usuario a través del cliente de Supabase
 *    o un servicio de autenticación reactivo.
 * 4. Si el token JWT es válido y existe una sesión activa, retorna `true` permitiendo
 *    la navegación.
 * 5. Si no hay sesión, redirige al usuario hacia `/auth/login` mediante `router.createUrlTree()`
 *    o `router.navigate()`, bloqueando el acceso indebido.
 */

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SupabaseService } from '../services/supabase.service';

export const authGuard: CanActivateFn = async (route, state) => {
  const supabaseService = inject(SupabaseService);
  const router = inject(Router);

  // Verificación de la sesión actual almacenada en Supabase Auth
  const { data: { session } } = await supabaseService.clientInstance.auth.getSession();

  if (session) {
    return true;
  }

  // Si no está autenticado, redirigir a la pantalla de login preservando la URL de origen
  return router.createUrlTree(['/auth/login'], {
    queryParams: { returnUrl: state.url },
  });
};
