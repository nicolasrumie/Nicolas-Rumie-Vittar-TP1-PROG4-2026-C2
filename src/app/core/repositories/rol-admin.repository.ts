/**
 * ============================================================================
 * Repositorio de Roles Administrativos (RolAdminRepository) - RF-19 / RN-19
 * ============================================================================
 *
 * Propósito:
 * Gestionar la persistencia de roles administrativos y su asignación granular
 * a usuarios en Supabase DB ('roles_administrativos' y 'perfiles'), con
 * directorio unificado y almacenamiento local resiliente.
 */

import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import {
  RolAdministrativo,
  ModuloAdmin,
  UsuarioConRolAdmin,
} from '../models/rol-admin.model';

const STORAGE_KEY = 'lumina_roles_admin_db';
export const RBAC_ASIGNACIONES_KEY = 'lumina_rbac_asignaciones_db';
export const DIRECTORIO_USUARIOS_KEY = 'lumina_directorio_usuarios_db';

export interface AsignacionRbacOverride {
  rolGeneral: 'cliente' | 'empleado' | 'admin';
  rolAdminId: string | null;
  actualizadoEn: string;
}

function esUuidValido(val?: string | null): boolean {
  if (!val || typeof val !== 'string') return false;
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(val);
}

export const ROLES_DEFAULT: RolAdministrativo[] = [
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

  // =========================================================================
  // MAPA LOCAL DE ASIGNACIONES Y DIRECTORIO DE USUARIOS CONOCIDOS
  // =========================================================================

  leerMapaAsignaciones(): Record<string, AsignacionRbacOverride> {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    try {
      const raw = localStorage.getItem(RBAC_ASIGNACIONES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  private guardarMapaAsignaciones(mapa: Record<string, AsignacionRbacOverride>): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      localStorage.setItem(RBAC_ASIGNACIONES_KEY, JSON.stringify(mapa));
    } catch {}
  }

  obtenerAsignacionOverride(
    usuarioId?: string | null,
    email?: string | null
  ): AsignacionRbacOverride | null {
    const mapa = this.leerMapaAsignaciones();
    if (usuarioId && mapa[`id:${usuarioId}`]) {
      return mapa[`id:${usuarioId}`];
    }
    if (email && mapa[`email:${email.trim().toLowerCase()}`]) {
      return mapa[`email:${email.trim().toLowerCase()}`];
    }
    // Compatibilidad con clave previa
    if (usuarioId && typeof window !== 'undefined' && window.localStorage) {
      const legacy = localStorage.getItem(`lumina_user_rol_admin_${usuarioId}`);
      if (legacy) {
        return {
          rolGeneral: 'admin',
          rolAdminId: legacy,
          actualizadoEn: new Date().toISOString(),
        };
      }
    }
    return null;
  }

  private leerDirectorioLocal(): Array<{
    id: string;
    email: string;
    nombre: string;
    apellido: string;
    rol: string;
  }> {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    try {
      const raw = localStorage.getItem(DIRECTORIO_USUARIOS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  registrarEnDirectorioLocal(usr: {
    id: string;
    email: string;
    nombre: string;
    apellido: string;
    rol: string;
  }): void {
    if (!usr.email || typeof window === 'undefined' || !window.localStorage) return;
    try {
      const dir = this.leerDirectorioLocal();
      const emailNorm = usr.email.trim().toLowerCase();
      const idx = dir.findIndex(
        (x) => x.id === usr.id || x.email.trim().toLowerCase() === emailNorm
      );
      if (idx >= 0) {
        dir[idx] = { ...dir[idx], ...usr };
      } else {
        dir.push(usr);
      }
      localStorage.setItem(DIRECTORIO_USUARIOS_KEY, JSON.stringify(dir));
    } catch {}
  }

  // =========================================================================
  // ABM DE ROLES ADMINISTRATIVOS
  // =========================================================================

  async obtenerRoles(): Promise<RolAdministrativo[]> {
    const locales = this.obtenerLocales();
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('roles_administrativos')
        .select('*')
        .order('creado_en', { ascending: true });

      if (!error && data && data.length > 0) {
        const remotos: RolAdministrativo[] = data.map((r: any) => ({
          id: r.id,
          nombre: r.nombre,
          descripcion: r.descripcion || '',
          permisos: Array.isArray(r.permisos) ? r.permisos : [],
          activo: Boolean(r.activo ?? true),
          esSistema: r.nombre?.toLowerCase().includes('superadmin'),
          creadoEn: r.creado_en || new Date().toISOString(),
        }));

        // Combinar con roles locales que aún no estén en DB remota
        const porNombre = new Map<string, RolAdministrativo>();
        for (const loc of locales) {
          porNombre.set(loc.nombre.trim().toLowerCase(), loc);
        }
        for (const rem of remotos) {
          porNombre.set(rem.nombre.trim().toLowerCase(), rem);
        }
        return Array.from(porNombre.values());
      }
    } catch (err) {
      console.warn('RolAdminRepository: Error al leer roles remotos, usando fallback local:', err);
    }

    return locales;
  }

  async obtenerRolPorId(id: string): Promise<RolAdministrativo | null> {
    const roles = await this.obtenerRoles();
    return roles.find((r) => r.id === id) || null;
  }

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

    roles.push(nuevo);
    this.guardarLocales(roles);

    try {
      const { error } = await this.supabaseService.clientInstance
        .from('roles_administrativos')
        .insert([
          {
            id: nuevo.id,
            nombre: nuevo.nombre,
            descripcion: nuevo.descripcion,
            permisos: nuevo.permisos,
            activo: nuevo.activo,
          },
        ]);

      if (error) {
        console.warn('RolAdminRepository: Error al insertar rol en Supabase DB:', error.message);
      }
    } catch (e) {
      console.warn('RolAdminRepository: Excepción creando rol remoto:', e);
    }

    return { exito: true, rol: nuevo };
  }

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

    // Garantizar que Superadministrador conserve modulo_roles para evitar bloqueo total
    let permisosFinales = dto.permisos;
    if (idx >= 0 && roles[idx].esSistema && permisosFinales && !permisosFinales.includes('modulo_roles')) {
      permisosFinales = [...permisosFinales, 'modulo_roles'];
    }

    if (idx >= 0) {
      const rolActualizado: RolAdministrativo = {
        ...roles[idx],
        ...(dto.nombre ? { nombre: dto.nombre.trim() } : {}),
        ...(dto.descripcion !== undefined ? { descripcion: dto.descripcion.trim() } : {}),
        ...(permisosFinales ? { permisos: permisosFinales } : {}),
        ...(dto.activo !== undefined ? { activo: dto.activo } : {}),
      };
      roles[idx] = rolActualizado;
      this.guardarLocales(roles);
    }

    if (esUuidValido(id)) {
      try {
        const payload: any = {};
        if (dto.nombre) payload.nombre = dto.nombre.trim();
        if (dto.descripcion !== undefined) payload.descripcion = dto.descripcion.trim();
        if (permisosFinales) payload.permisos = permisosFinales;
        if (dto.activo !== undefined) payload.activo = dto.activo;

        await this.supabaseService.clientInstance
          .from('roles_administrativos')
          .update(payload)
          .eq('id', id);
      } catch (e) {
        console.warn('RolAdminRepository: Error actualizando rol remoto:', e);
      }
    }

    return { exito: true };
  }

  async eliminarRol(id: string): Promise<{ exito: boolean; mensaje?: string }> {
    const roles = this.obtenerLocales();
    const rol = roles.find((r) => r.id === id);
    if (rol?.esSistema || id === 'rol-superadmin-fijo') {
      return { exito: false, mensaje: 'No es posible eliminar el rol Superadministrador del sistema.' };
    }

    const filtrados = roles.filter((r) => r.id !== id);
    this.guardarLocales(filtrados);

    if (esUuidValido(id)) {
      try {
        await this.supabaseService.clientInstance
          .from('roles_administrativos')
          .delete()
          .eq('id', id);
      } catch (e) {
        console.warn('RolAdminRepository: Error eliminando rol remoto:', e);
      }
    }

    return { exito: true };
  }

  // =========================================================================
  // ASIGNACIÓN DE ROLES A USUARIOS Y LISTADO COMPLETO (RN-19.2)
  // =========================================================================

  /**
   * Asigna o modifica tanto el rol general ('cliente' | 'empleado' | 'admin')
   * como el rol administrativo sectorial ('rolAdminId') de un usuario.
   */
  async asignarRolAUsuario(
    usuarioId: string,
    rolAdminId: string | null,
    opciones?: {
      email?: string;
      rolGeneral?: 'cliente' | 'empleado' | 'admin';
    }
  ): Promise<{
    exito: boolean;
    rolGeneralAplicado: 'cliente' | 'empleado' | 'admin';
    rolAdminIdAplicado: string | null;
    mensaje?: string;
  }> {
    const rolGeneralFinal: 'cliente' | 'empleado' | 'admin' = rolAdminId
      ? 'admin'
      : opciones?.rolGeneral || 'cliente';
    const rolAdminFinal = rolGeneralFinal === 'admin' ? rolAdminId || 'rol-superadmin-fijo' : null;

    // 1. Persistir asignación inmediatamente por ID y por Email
    const mapa = this.leerMapaAsignaciones();
    const registro: AsignacionRbacOverride = {
      rolGeneral: rolGeneralFinal,
      rolAdminId: rolAdminFinal,
      actualizadoEn: new Date().toISOString(),
    };
    if (usuarioId) {
      mapa[`id:${usuarioId}`] = registro;
    }
    if (opciones?.email) {
      mapa[`email:${opciones.email.trim().toLowerCase()}`] = registro;
    }
    this.guardarMapaAsignaciones(mapa);

    if (typeof window !== 'undefined' && window.localStorage && usuarioId) {
      try {
        const legacyKey = `lumina_user_rol_admin_${usuarioId}`;
        if (rolAdminFinal) {
          localStorage.setItem(legacyKey, rolAdminFinal);
        } else {
          localStorage.removeItem(legacyKey);
        }
      } catch {}
    }

    // Actualizar directorio local si existe
    const dir = this.leerDirectorioLocal();
    const idxDir = dir.findIndex(
      (d) =>
        d.id === usuarioId ||
        (opciones?.email && d.email.trim().toLowerCase() === opciones.email.trim().toLowerCase())
    );
    if (idxDir >= 0) {
      dir[idxDir] = { ...dir[idxDir], rol: rolGeneralFinal };
      try {
        localStorage.setItem(DIRECTORIO_USUARIOS_KEY, JSON.stringify(dir));
      } catch {}
    }

    // 2. Actualizar en Supabase DB (tabla perfiles) tolerando si rol_admin_id aún no fue creada o no es UUID
    try {
      const payloadConRolAdmin: any = {
        rol: rolGeneralFinal,
        rol_admin_id: esUuidValido(rolAdminFinal) ? rolAdminFinal : null,
      };

      let errUpdate: any = null;
      if (esUuidValido(usuarioId)) {
        const res = await this.supabaseService.clientInstance
          .from('perfiles')
          .update(payloadConRolAdmin)
          .eq('id', usuarioId);
        errUpdate = res.error;
      } else if (opciones?.email) {
        const res = await this.supabaseService.clientInstance
          .from('perfiles')
          .update(payloadConRolAdmin)
          .ilike('email', opciones.email.trim());
        errUpdate = res.error;
      }

      // Si la columna rol_admin_id aún no existe en perfiles, actualizar al menos la columna 'rol'
      if (errUpdate) {
        if (esUuidValido(usuarioId)) {
          await this.supabaseService.clientInstance
            .from('perfiles')
            .update({ rol: rolGeneralFinal })
            .eq('id', usuarioId);
        } else if (opciones?.email) {
          await this.supabaseService.clientInstance
            .from('perfiles')
            .update({ rol: rolGeneralFinal })
            .ilike('email', opciones.email.trim());
        }
      }
    } catch (err) {
      console.warn('RolAdminRepository: Respaldo local activo al actualizar rol en perfiles:', err);
    }

    return {
      exito: true,
      rolGeneralAplicado: rolGeneralFinal,
      rolAdminIdAplicado: rolAdminFinal,
      mensaje: 'Rol y permisos actualizados correctamente.',
    };
  }

  /**
   * Incorpora o vincula un usuario por su correo electrónico y le asigna el rol seleccionado.
   */
  async incorporarYAsignarPorEmail(dto: {
    email: string;
    nombre: string;
    apellido: string;
    rolGeneral: 'cliente' | 'empleado' | 'admin';
    rolAdminId: string | null;
  }): Promise<{ exito: boolean; mensaje: string }> {
    const emailLimpio = dto.email.trim().toLowerCase();
    if (!emailLimpio || !emailLimpio.includes('@')) {
      return { exito: false, mensaje: 'Ingresá un correo electrónico válido.' };
    }

    let targetId = `usr-${Date.now()}`;
    let nombreFinal = dto.nombre.trim() || emailLimpio.split('@')[0];
    let apellidoFinal = dto.apellido.trim() || 'Lumina';

    try {
      const { data: existente } = await this.supabaseService.clientInstance
        .from('perfiles')
        .select('*')
        .ilike('email', emailLimpio)
        .maybeSingle();

      if (existente?.id) {
        targetId = existente.id;
        nombreFinal = existente.nombre || nombreFinal;
        apellidoFinal = existente.apellido || apellidoFinal;
      }
    } catch {}

    this.registrarEnDirectorioLocal({
      id: targetId,
      email: emailLimpio,
      nombre: nombreFinal,
      apellido: apellidoFinal,
      rol: dto.rolAdminId ? 'admin' : dto.rolGeneral,
    });

    await this.asignarRolAUsuario(targetId, dto.rolAdminId, {
      email: emailLimpio,
      rolGeneral: dto.rolGeneral,
    });

    return {
      exito: true,
      mensaje: `Rol asignado exitosamente a ${nombreFinal} (${emailLimpio}).`,
    };
  }

  /**
   * Consulta TODOS los usuarios registrados (Supabase 'perfiles' con select('*') + sesión activa + directorio local)
   * resolviendo sus roles generales y sectoriales RBAC.
   */
  async obtenerUsuariosConRol(): Promise<UsuarioConRolAdmin[]> {
    const roles = await this.obtenerRoles();
    const mapaRoles = new Map<string, RolAdministrativo>();
    for (const r of roles) {
      mapaRoles.set(r.id, r);
    }

    const consolidadosPorEmail = new Map<string, any>();

    // 1. Semillas base por defecto (se pisan automáticamente si existen en Supabase DB)
    const semillasBase = [
      {
        id: 'usr-admin-demo',
        email: 'admin@lumina.com',
        nombre: 'Nicolás',
        apellido: 'Admin',
        rol: 'admin',
        rol_admin_id: 'rol-superadmin-fijo',
      },
      {
        id: 'usr-empleado-demo',
        email: 'empleado@lumina.com',
        nombre: 'Carlos',
        apellido: 'Empleado',
        rol: 'empleado',
        rol_admin_id: null,
      },
      {
        id: 'usr-cliente-demo',
        email: 'cliente@lumina.com',
        nombre: 'Sofía',
        apellido: 'Cliente',
        rol: 'cliente',
        rol_admin_id: null,
      },
    ];

    for (const s of semillasBase) {
      consolidadosPorEmail.set(s.email.toLowerCase(), s);
    }

    // 2. Directorio local de usuarios autenticados o incorporados manualmente
    for (const loc of this.leerDirectorioLocal()) {
      if (loc.email) {
        const k = loc.email.trim().toLowerCase();
        const prev = consolidadosPorEmail.get(k);
        consolidadosPorEmail.set(k, { ...prev, ...loc });
      }
    }

    // 3. Usuario de la sesión activa de Supabase Auth (ej. recién logueado por GitHub / Google)
    try {
      const { data: sessionRes } = await this.supabaseService.clientInstance.auth.getSession();
      const sUser = sessionRes?.session?.user;
      if (sUser) {
        const meta = sUser.user_metadata || {};
        const emailSesion =
          sUser.email ||
          meta['email'] ||
          `${meta['user_name'] || sUser.id.slice(0, 8)}@github.lumina.local`;
        const full = String(meta['full_name'] || meta['name'] || '').trim();
        const partes = full ? full.split(/\s+/) : [];
        const k = emailSesion.trim().toLowerCase();
        const prev = consolidadosPorEmail.get(k);
        consolidadosPorEmail.set(k, {
          ...prev,
          id: sUser.id,
          email: emailSesion,
          nombre: prev?.nombre || meta['given_name'] || partes[0] || meta['user_name'] || 'Usuario',
          apellido:
            prev?.apellido ||
            meta['family_name'] ||
            (partes.length > 1 ? partes.slice(1).join(' ') : 'Lumina'),
          rol: prev?.rol || 'cliente',
        });
      }
    } catch {}

    // 4. Consulta real a Supabase 'perfiles' usando select('*') para no fallar si falta rol_admin_id
    try {
      const { data, error } = await this.supabaseService.clientInstance
        .from('perfiles')
        .select('*')
        .order('nombre', { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        for (const u of data) {
          const emailKey = String(u.email || u.id).trim().toLowerCase();
          consolidadosPorEmail.set(emailKey, u);
        }
      }
    } catch (err) {
      console.warn('RolAdminRepository: Aviso leyendo perfiles remotos:', err);
    }

    // 5. Mapear cada usuario resolviendo overrides RBAC y permisos efectivos
    const resultado: UsuarioConRolAdmin[] = Array.from(consolidadosPorEmail.values()).map((u: any) => {
      const override = this.obtenerAsignacionOverride(u.id, u.email);
      const rolGeneral: string = override?.rolGeneral || String(u.rol || 'cliente').toLowerCase();

      let rolAdminId: string | null = null;
      if (rolGeneral === 'admin') {
        rolAdminId =
          override !== null
            ? override.rolAdminId || 'rol-superadmin-fijo'
            : u.rol_admin_id || 'rol-superadmin-fijo';
      }

      const rolObj = rolAdminId ? mapaRoles.get(rolAdminId) : null;
      const nombreCompleto = `${u.nombre || ''} ${u.apellido || ''}`.trim() || u.email;

      let rolAdminNombre = '';
      let permisos: ModuloAdmin[] = [];

      if (rolGeneral === 'admin') {
        if (rolObj) {
          rolAdminNombre = rolObj.nombre;
          permisos = rolObj.permisos;
        } else {
          rolAdminNombre = 'Superadministrador';
          permisos = ROLES_DEFAULT[0].permisos;
        }
      }

      return {
        id: u.id,
        email: u.email,
        nombre: u.nombre || 'Usuario',
        apellido: u.apellido || '',
        nombreCompleto,
        rol: rolGeneral,
        rolGeneral,
        rolAdminId,
        rolAdminNombre,
        permisos,
      };
    });

    const ordenRol: Record<string, number> = { admin: 1, empleado: 2, cliente: 3 };
    return resultado.sort((a, b) => {
      const pA = ordenRol[a.rolGeneral || 'cliente'] || 9;
      const pB = ordenRol[b.rolGeneral || 'cliente'] || 9;
      if (pA !== pB) return pA - pB;
      return (a.nombreCompleto || '').localeCompare(b.nombreCompleto || '');
    });
  }

  async obtenerUsuariosConRoles(): Promise<UsuarioConRolAdmin[]> {
    return this.obtenerUsuariosConRol();
  }
}
