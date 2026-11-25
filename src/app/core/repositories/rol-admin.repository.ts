/**
 * ============================================================================
 * Repositorio de Roles Administrativos (RolAdminRepository) - RF-19 / RN-19
 * ============================================================================
 *
 * Propósito:
 * Gestionar la persistencia de roles administrativos y su asignación granular
 * a usuarios en Supabase DB ('roles_administrativos' y 'perfiles.rol_admin_id'),
 * con resiliencia total y almacenamiento local autónomo ('lumina_roles_admin_db').
 */

import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import {
  RolAdministrativo,
  ModuloAdmin,
  UsuarioConRolAdmin,
} from '../models/rol-admin.model';

const STORAGE_KEY = 'lumina_roles_admin_db';

const ROLES_DEFAULT: RolAdministrativo[] = [
  {
    id: 'rol-superadmin-fijo',
    nombre: 'Superadministrador',
    descripcion: 'Acceso total irrestricto a todos los módulos y configuración del sistema.',
    permisos: [
      'modulo_peliculas',
      'modulo_candy',
      'modulo_funciones',
      'modulo_reportes',
      'modulo_propuestas',
      'modulo_roles',
    ],
    activo: true,
    esSistema: true,
    creadoEn: new Date().toISOString(),
  },
  {
    id: 'rol-gerente-operaciones',
    nombre: 'Gerente de Operaciones',
    descripcion: 'Control operativo de cartelera, salas, confitería y reportes estadísticos.',
    permisos: ['modulo_peliculas', 'modulo_candy', 'modulo_funciones', 'modulo_reportes'],
    activo: true,
    esSistema: false,
    creadoEn: new Date().toISOString(),
  },
  {
    id: 'rol-encargado-candy',
    nombre: 'Encargado de Confitería',
    descripcion: 'Gestión exclusiva de productos, precios y combos del Candy Bar.',
    permisos: ['modulo_candy'],
    activo: true,
    esSistema: false,
    creadoEn: new Date().toISOString(),
  },
  {
    id: 'rol-programador-salas',
    nombre: 'Programador de Salas',
    descripcion: 'Programación de funciones de cine respetando los 30 min de limpieza.',
    permisos: ['modulo_funciones', 'modulo_peliculas'],
    activo: true,
    esSistema: false,
    creadoEn: new Date().toISOString(),
  },
  {
    id: 'rol-curador-contenidos',
    nombre: 'Curador de Contenidos',
    descripcion: 'Revisión y dictamen de propuestas de películas enviadas por los clientes.',
    permisos: ['modulo_propuestas', 'modulo_peliculas'],
    activo: true,
    esSistema: false,
    creadoEn: new Date().toISOString(),
  },
  {
    id: 'rol-auditor-financiero',
    nombre: 'Auditor Financiero',
    descripcion: 'Acceso de solo lectura a métricas de facturación, taquilla y ocupación.',
    permisos: ['modulo_reportes'],
    activo: true,
    esSistema: false,
    creadoEn: new Date().toISOString(),
  },
];

@Injectable({
  providedIn: 'root',
})
export class RolAdminRepository {
  private readonly supabaseService = inject(SupabaseService);

  private obtenerLocales(): RolAdministrativo[] {
    if (typeof window === 'undefined' || !window.localStorage) return ROLES_DEFAULT;
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(ROLES_DEFAULT));
        return ROLES_DEFAULT;
      }
      return JSON.parse(data);
    } catch {
      return ROLES_DEFAULT;
    }
  }

  private guardarLocales(roles: RolAdministrativo[]): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(roles));
    } catch (e) {
      console.warn('RolAdminRepository: Error guardando en LocalStorage:', e);
    }
  }

  /**
   * Obtiene la lista de roles administrativos disponibles.
   */
  async obtenerRoles(): Promise<RolAdministrativo[]> {
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('roles_administrativos')
        .select('*')
        .order('creado_en', { ascending: true });

      if (!error && data && data.length > 0) {
        return data.map((r: any) => ({
          id: r.id,
          nombre: r.nombre,
          descripcion: r.descripcion || '',
          permisos: Array.isArray(r.permisos) ? r.permisos : [],
          activo: Boolean(r.activo ?? true),
          esSistema: r.nombre?.toLowerCase().includes('superadmin'),
          creadoEn: r.creado_en || new Date().toISOString(),
        }));
      }
    } catch (err) {
      console.warn('RolAdminRepository: Error al leer roles remotos, usando fallback local:', err);
    }

    return this.obtenerLocales();
  }

  /**
   * Obtiene un rol por su ID.
   */
  async obtenerRolPorId(id: string): Promise<RolAdministrativo | null> {
    const roles = await this.obtenerRoles();
    return roles.find((r) => r.id === id) || null;
  }

  /**
   * Crea un nuevo rol administrativo.
   */
  async crearRol(dto: {
    nombre: string;
    descripcion: string;
    permisos: ModuloAdmin[];
    activo?: boolean;
  }): Promise<{ exito: boolean; rol?: RolAdministrativo; mensaje?: string }> {
    const roles = this.obtenerLocales();
    const existe = roles.some(
      (r) => r.nombre.trim().toLowerCase() === dto.nombre.trim().toLowerCase()
    );
    if (existe) {
      return { exito: false, mensaje: `Ya existe un rol con el nombre "${dto.nombre}".` };
    }

    const nuevo: RolAdministrativo = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'rol-' + Date.now(),
      nombre: dto.nombre.trim(),
      descripcion: dto.descripcion.trim(),
      permisos: dto.permisos || [],
      activo: dto.activo !== undefined ? dto.activo : true,
      esSistema: false,
      creadoEn: new Date().toISOString(),
    };

    // 1. Guardar localmente
    roles.push(nuevo);
    this.guardarLocales(roles);

    // 2. Guardar en Supabase DB
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('roles_administrativos')
        .insert([
          {
            id: nuevo.id,
            nombre: nuevo.nombre,
            descripcion: nuevo.descripcion,
            permisos: nuevo.permisos,
            activo: nuevo.activo,
          },
        ])
        .select()
        .maybeSingle();

      if (error) {
        console.warn('RolAdminRepository: Error al insertar rol en Supabase DB:', error.message);
      }
    } catch (e) {
      console.warn('RolAdminRepository: Excepción creando rol remoto:', e);
    }

    return { exito: true, rol: nuevo };
  }

  /**
   * Actualiza un rol existente.
   */
  async actualizarRol(
    id: string,
    dto: {
      nombre?: string;
      descripcion?: string;
      permisos?: ModuloAdmin[];
      activo?: boolean;
    }
  ): Promise<{ exito: boolean; rol?: RolAdministrativo; mensaje?: string }> {
    const roles = this.obtenerLocales();
    const idx = roles.findIndex((r) => r.id === id);
    if (idx === -1) {
      return { exito: false, mensaje: 'El rol especificado no existe.' };
    }

    const rolActualizado: RolAdministrativo = {
      ...roles[idx],
      ...(dto.nombre ? { nombre: dto.nombre.trim() } : {}),
      ...(dto.descripcion !== undefined ? { descripcion: dto.descripcion.trim() } : {}),
      ...(dto.permisos ? { permisos: dto.permisos } : {}),
      ...(dto.activo !== undefined ? { activo: dto.activo } : {}),
    };

    roles[idx] = rolActualizado;
    this.guardarLocales(roles);

    try {
      const payload: any = {};
      if (dto.nombre) payload.nombre = dto.nombre.trim();
      if (dto.descripcion !== undefined) payload.descripcion = dto.descripcion.trim();
      if (dto.permisos) payload.permisos = dto.permisos;
      if (dto.activo !== undefined) payload.activo = dto.activo;

      await this.supabaseService.clientInstance
        .from('roles_administrativos')
        .update(payload)
        .eq('id', id);
    } catch (e) {
      console.warn('RolAdminRepository: Error actualizando rol remoto:', e);
    }

    return { exito: true, rol: rolActualizado };
  }

  /**
   * Elimina un rol administrativo (no se permite si es de sistema).
   */
  async eliminarRol(id: string): Promise<{ exito: boolean; mensaje?: string }> {
    const roles = this.obtenerLocales();
    const rol = roles.find((r) => r.id === id);
    if (rol?.esSistema) {
      return { exito: false, mensaje: 'No es posible eliminar un rol base del sistema.' };
    }

    const filtrados = roles.filter((r) => r.id !== id);
    this.guardarLocales(filtrados);

    try {
      await this.supabaseService.clientInstance
        .from('roles_administrativos')
        .delete()
        .eq('id', id);
    } catch (e) {
      console.warn('RolAdminRepository: Error eliminando rol remoto:', e);
    }

    return { exito: true };
  }

  /**
   * Asocia un rol administrativo a un usuario en perfiles (RN-19.2).
   */
  async asignarRolAUsuario(
    usuarioId: string,
    rolAdminId: string | null
  ): Promise<{ exito: boolean; mensaje?: string }> {
    // 1. Guardar en almacenamiento local para resiliencia
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const key = `lumina_user_rol_admin_${usuarioId}`;
        if (rolAdminId) {
          localStorage.setItem(key, rolAdminId);
        } else {
          localStorage.removeItem(key);
        }
      } catch {}
    }

    // 2. Actualizar en Supabase DB (tabla perfiles)
    try {
      const { error } = await this.supabaseService.clientInstance
        .from('perfiles')
        .update({ rol_admin_id: rolAdminId })
        .eq('id', usuarioId);

      if (error) {
        console.warn('RolAdminRepository: Error al asignar rol en perfiles Supabase:', error.message);
      }
    } catch (err) {
      console.warn('RolAdminRepository: Excepción asignando rol en perfiles:', err);
    }

    return { exito: true, mensaje: 'Rol administrativo actualizado exitosamente.' };
  }

  /**
   * Consulta la lista de usuarios del sistema con sus roles asignados.
   */
  async obtenerUsuariosConRol(): Promise<UsuarioConRolAdmin[]> {
    const roles = await this.obtenerRoles();
    const mapaRoles = new Map<string, RolAdministrativo>();
    for (const r of roles) {
      mapaRoles.set(r.id, r);
    }

    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('perfiles')
        .select('id, email, nombre, apellido, rol, rol_admin_id')
        .order('nombre', { ascending: true });

      if (!error && data && data.length > 0) {
        return data.map((u: any) => {
          let rolAdminId = u.rol_admin_id || null;
          if (!rolAdminId && typeof window !== 'undefined' && window.localStorage) {
            rolAdminId = localStorage.getItem(`lumina_user_rol_admin_${u.id}`) || null;
          }
          const rolObj = rolAdminId ? mapaRoles.get(rolAdminId) : null;
          const nombreCompleto = `${u.nombre || ''} ${u.apellido || ''}`.trim() || u.email;
          return {
            id: u.id,
            email: u.email,
            nombre: u.nombre,
            apellido: u.apellido,
            nombreCompleto,
            rol: u.rol || 'cliente',
            rolGeneral: u.rol || 'cliente',
            rolAdminId,
            rolAdminNombre: rolObj?.nombre || (u.rol === 'admin' ? 'Superadministrador (Default)' : 'Sin Rol Especial'),
            permisos: rolObj?.permisos || (u.rol === 'admin' ? ROLES_DEFAULT[0].permisos : []),
          };
        });
      }
    } catch (err) {
      console.warn('RolAdminRepository: Error consultando usuarios remotos, usando demo:', err);
    }

    // Usuarios demo de reserva si la DB aún no responde
    return [
      {
        id: 'usr-admin-demo',
        email: 'admin@lumina.com',
        nombre: 'Administrador',
        apellido: 'General',
        nombreCompleto: 'Administrador General',
        rol: 'admin',
        rolGeneral: 'admin',
        rolAdminId: 'rol-superadmin-fijo',
        rolAdminNombre: 'Superadministrador',
        permisos: ROLES_DEFAULT[0].permisos,
      },
      {
        id: 'usr-empleado-demo',
        email: 'empleado@lumina.com',
        nombre: 'Personal',
        apellido: 'de Sala',
        nombreCompleto: 'Personal de Sala',
        rol: 'empleado',
        rolGeneral: 'empleado',
        rolAdminId: null,
        rolAdminNombre: 'Sin Rol Especial',
        permisos: [],
      },
    ];
  }

  /**
   * Alias plural para conveniencia de componentes y servicios.
   */
  async obtenerUsuariosConRoles(): Promise<UsuarioConRolAdmin[]> {
    return this.obtenerUsuariosConRol();
  }
}
