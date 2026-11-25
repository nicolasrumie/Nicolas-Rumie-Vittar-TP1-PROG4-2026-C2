/**
 * ============================================================================
 * Guardián de Secciones Administrativas (adminSectionGuard) - RN-19.3
 * ============================================================================
 *
 * Propósito:
 * Garantizar el perímetro de seguridad en el enrutamiento (Capa 2 de la Triple
 * Restricción Perimetral). Intercepta la navegación directa a las secciones
 * del panel '/admin' según los permisos del rol sectorial asignado (RF-19).
 *
 * Si el usuario intenta forzar la URL con un parámetro '?tab=...' para un módulo
 * no habilitado en su matriz de permisos, es redirigido a su primera sección
 * autorizada o a '/unauthorized'.
 */

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ModuloAdmin } from '../models/rol-admin.model';

const TAB_A_MODULO: Record<string, ModuloAdmin> = {
  peliculas: 'modulo_peliculas',
  candy: 'modulo_candy',
  funciones: 'modulo_funciones',
  reportes: 'modulo_reportes',
  propuestas: 'modulo_propuestas',
  roles: 'modulo_roles',
};

const MODULO_A_TAB: Record<ModuloAdmin, string> = {
  modulo_peliculas: 'peliculas',
  modulo_candy: 'candy',
  modulo_funciones: 'funciones',
  modulo_reportes: 'reportes',
  modulo_propuestas: 'propuestas',
  modulo_roles: 'roles',
};

export const adminSectionGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // 1. Verificar autenticación y rol 'admin'
  if (!authService.estaAutenticado() || authService.rol() !== 'admin') {
    return router.createUrlTree(['/unauthorized']);
  }

  // 2. Evaluar parámetro de pestaña ('?tab=...') si viene en la URL
  const tabSolicitada = route.queryParams['tab'];
  if (tabSolicitada) {
    const moduloRequerido = TAB_A_MODULO[tabSolicitada];

    if (moduloRequerido && !authService.tienePermiso(moduloRequerido)) {
      console.warn(
        `adminSectionGuard: Acceso perimetral denegado al módulo "${moduloRequerido}" (RN-19.3).`
      );

      // Redirigir al primer módulo disponible para este usuario
      const permisos = authService.permisosActivos();
      if (permisos.length === 0) {
        return router.createUrlTree(['/unauthorized']);
      }

      const primerTabPermitido = MODULO_A_TAB[permisos[0]];
      return router.createUrlTree(['/admin'], {
        queryParams: { tab: primerTabPermitido },
      });
    }
  }

  // 3. Verificar que tenga al menos un permiso activo
  if (authService.permisosActivos().length === 0) {
    return router.createUrlTree(['/unauthorized']);
  }

  return true;
};
