/**
 * ============================================================================
 * Modelo de Roles Administrativos y Módulos RBAC (RF-19 / RN-19)
 * ============================================================================
 *
 * Propósito:
 * Definir la matriz de 6 módulos independientes y los roles sectoriales
 * configurables para la triple restricción perimetral (visual, rutas y DB).
 *
 * Módulos del Sistema:
 * 1. 'modulo_peliculas': ABM de películas, preventas y catálogo.
 * 2. 'modulo_candy': Precios, stock y catálogo de canje por puntos.
 * 3. 'modulo_funciones': Programación de salas y horarios (+30 min de limpieza).
 * 4. 'modulo_reportes': Estadísticas financieras, ocupación y taquilla.
 * 5. 'modulo_propuestas': Revisión y resolución de sugerencias de clientes.
 * 6. 'modulo_roles': Creación y asignación de roles a usuarios (Superadmin).
 */

export type ModuloAdmin =
  | 'modulo_peliculas'
  | 'modulo_candy'
  | 'modulo_funciones'
  | 'modulo_reportes'
  | 'modulo_propuestas'
  | 'modulo_roles';

export interface ModuloInfo {
  codigo: ModuloAdmin;
  nombre: string;
  descripcion: string;
  icono: string;
}

export const MODULOS_SISTEMA: ModuloInfo[] = [
  {
    codigo: 'modulo_peliculas',
    nombre: 'Catálogo de Películas',
    descripcion: 'Fichas técnicas, preventas y catálogo cinematográfico',
    icono: '🎬',
  },
  {
    codigo: 'modulo_candy',
    nombre: 'Candy Bar & Confitería',
    descripcion: 'Precios, combos, stock y catálogo de canje por fidelidad',
    icono: '🍿',
  },
  {
    codigo: 'modulo_funciones',
    nombre: 'Programación de Salas y Funciones',
    descripcion: 'Horarios de proyección con regla de +30 min de limpieza',
    icono: '🏛️',
  },
  {
    codigo: 'modulo_reportes',
    nombre: 'Reportes y Métricas',
    descripcion: 'Estadísticas de facturación, taquilla y ocupación de salas',
    icono: '📊',
  },
  {
    codigo: 'modulo_propuestas',
    nombre: 'Propuestas de Clientes',
    descripcion: 'Bandeja de sugerencias de películas con aprobación y rechazo',
    icono: '💡',
  },
  {
    codigo: 'modulo_roles',
    nombre: 'Roles y Permisos (RBAC)',
    descripcion: 'Definición de roles sectoriales y asignación de permisos',
    icono: '🛡️',
  },
];

export interface RolAdministrativo {
  id: string;
  nombre: string;
  descripcion: string;
  permisos: ModuloAdmin[];
  activo: boolean;
  esSistema?: boolean;
  creadoEn: string;
}

export interface UsuarioConRolAdmin {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  nombreCompleto?: string;
  rol: string;
  rolGeneral?: string;
  rolAdminId?: string | null;
  rolAdminNombre?: string;
  permisos?: ModuloAdmin[];
}
