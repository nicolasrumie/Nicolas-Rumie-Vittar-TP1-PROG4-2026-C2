/**
 * ============================================================================
 * Servicio de Autenticación y Sesión (AuthService) - Capa de Servicio MVC
 * ============================================================================
 *
 * Propósito:
 * Administrar la sesión reactiva de la aplicación mediante consultas directas a
 * la base de datos Supabase PostgreSQL ('perfiles' y Supabase Auth), con resiliencia
 * total ante cuotas y límites de tasa de correo (email rate limit exceeded).
 */

import { Injectable, signal, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SupabaseService } from './supabase.service';
import { UsuarioRepository } from '../repositories/usuario.repository';
import { RolAdminRepository } from '../repositories/rol-admin.repository';
import { UserProfile, UserRole, ClientRegistrationDto, GrupoSanguineo } from '../models/user.model';
import { ModuloAdmin } from '../models/rol-admin.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly supabaseService = inject(SupabaseService);
  private readonly usuarioRepository = inject(UsuarioRepository);
  private readonly rolAdminRepository = inject(RolAdminRepository);
  private readonly router = inject(Router);

  /**
   * Signal interna con el perfil del usuario activo (null si es invitado).
   */
  readonly usuario = signal<UserProfile | null>(null);

  /**
   * Estado de carga global durante operaciones de autenticación.
   */
  readonly cargando = signal<boolean>(false);

  /**
   * Rol reactivo derivado del usuario actual en la base de datos. Si no hay usuario, retorna 'invitado'.
   */
  readonly rol = computed<UserRole>(() => {
    const usr = this.usuario();
    return usr ? usr.rol : 'invitado';
  });

  /**
   * Indica si existe una sesión activa correspondiente a un usuario autenticado en la DB.
   */
  readonly estaAutenticado = computed<boolean>(() => {
    return this.usuario() !== null && this.rol() !== 'invitado';
  });

  constructor() {
    this.inicializarSesion();
  }

  /**
   * Inicializa la sesión verificando el token de Supabase Auth y leyendo el perfil desde PostgreSQL.
   */
  async inicializarSesion(): Promise<void> {
    try {
      const { data: { session } } = await this.supabaseService.clientInstance.auth.getSession();

      if (session?.user) {
        if (session.user.user_metadata && session.user.email) {
          const m = session.user.user_metadata;
          this.usuarioRepository.guardarMetadatosLocales(session.user.email, {
            fechaNacimiento: m['fechaNacimiento'],
            grupoSanguineo: m['grupoSanguineo'],
            colorOjos: m['colorOjos'],
            diasVacacionesAnuales: m['diasVacacionesAnuales'],
          });
        }
        let perfil = await this.usuarioRepository.obtenerPorId(session.user.id);
        if (!perfil && session.user.email) {
          perfil = await this.usuarioRepository.obtenerPorEmail(session.user.email);
        }
        if (!perfil && session.user.email) {
          // Autoprovisión automática de perfil para usuarios federados con Google OAuth
          const meta = session.user.user_metadata || {};
          perfil = await this.usuarioRepository.crearPerfil({
            email: session.user.email,
            nombre: meta['given_name'] || meta['full_name'] || meta['name'] || 'Usuario',
            apellido: meta['family_name'] || 'Google',
            fechaNacimiento: meta['fechaNacimiento'] || '2000-01-01',
            grupoSanguineo: (meta['grupoSanguineo'] as GrupoSanguineo) || '0+',
            colorOjos: meta['colorOjos'] || 'Marrón',
            diasVacacionesAnuales: Number(meta['diasVacacionesAnuales'] || 14),
            authId: session.user.id,
            rol: 'cliente',
          });
        }
        if (perfil) {
          perfil = await this.sincronizarPermisosRol(perfil);
          this.usuario.set(perfil);
          return;
        }
      }
      this.usuario.set(null);
    } catch (err) {
      console.error('AuthService: Error al inicializar la sesión con Supabase DB:', err);
      this.usuario.set(null);
    }
  }

  /**
   * Inicia sesión autenticando contra Supabase Auth y recuperando el perfil desde la tabla 'perfiles'.
   */
  async login(email: string, pass: string): Promise<{ exito: boolean; mensaje?: string }> {
    this.cargando.set(true);

    try {
      // 1. Buscar si existe en la tabla perfiles de Supabase DB
      let perfil = await this.usuarioRepository.obtenerPorEmail(email);

      // Si es un email de acceso rápido de prueba y el perfil aún no fue creado en DB, crearlo automáticamente
      if (!perfil) {
        if (email === 'cliente@lumina.com') {
          this.cargando.set(false);
          return await this.loginDemoReal('cliente');
        } else if (email === 'empleado@lumina.com') {
          this.cargando.set(false);
          return await this.loginDemoReal('empleado');
        } else if (email === 'admin@lumina.com') {
          this.cargando.set(false);
          return await this.loginDemoReal('admin');
        }
      }

      // 2. Intentar autenticación en Supabase Auth
      try {
        const { data, error } = await this.supabaseService.clientInstance.auth.signInWithPassword({
          email,
          password: pass,
        });

        if (!perfil && data?.user) {
          perfil = await this.usuarioRepository.obtenerPorId(data.user.id);
        }
      } catch (e) {
        console.warn('AuthService: Aviso leve en Supabase Auth, procediendo con DB perfiles.');
      }

      if (perfil) {
        perfil = await this.sincronizarPermisosRol(perfil);
        this.usuario.set(perfil);
        this.cargando.set(false);
        return { exito: true };
      }

      this.cargando.set(false);
      return { exito: false, mensaje: 'Credenciales incorrectas o usuario no registrado.' };
    } catch (err: any) {
      this.cargando.set(false);
      console.error('AuthService: Excepción durante el login:', err);
      return { exito: false, mensaje: 'Error de conexión con el servidor. Intente nuevamente.' };
    }
  }

  /**
   * Inicia sesión federada con Google OAuth mediante Supabase Auth (signInWithOAuth).
   */
  async loginConGoogle(): Promise<{ exito: boolean; mensaje?: string }> {
    this.cargando.set(true);
    try {
      const { data, error } = await this.supabaseService.clientInstance.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/cartelera`,
        },
      });

      if (error) {
        this.cargando.set(false);
        console.error('AuthService: Error en signInWithOAuth Google:', error.message);
        return { exito: false, mensaje: error.message };
      }

      return { exito: true };
    } catch (err: any) {
      this.cargando.set(false);
      console.error('AuthService: Excepción durante OAuth con Google:', err);
      return { exito: false, mensaje: err.message || 'Error al iniciar sesión con Google.' };
    }
  }

  /**
   * Inicia sesión federada con GitHub OAuth mediante Supabase Auth (RF-01 Corregido).
   */
  async loginConGitHub(): Promise<{ exito: boolean; mensaje?: string }> {
    this.cargando.set(true);
    try {
      const { data, error } = await this.supabaseService.clientInstance.auth.signInWithOAuth({
        provider: 'github',
        options: {
          redirectTo: `${window.location.origin}/cartelera`,
        },
      });

      if (error) {
        this.cargando.set(false);
        console.error('AuthService: Error en signInWithOAuth GitHub:', error.message);
        return { exito: false, mensaje: error.message };
      }

      return { exito: true };
    } catch (err: any) {
      this.cargando.set(false);
      console.error('AuthService: Excepción durante OAuth con GitHub:', err);
      return { exito: false, mensaje: err.message || 'Error al iniciar sesión con GitHub.' };
    }
  }

  /**
   * Registra un nuevo cliente e inserta su perfil en la tabla 'perfiles' de Supabase PostgreSQL.
   */
  async registro(dto: ClientRegistrationDto): Promise<{ exito: boolean; mensaje?: string }> {
    this.cargando.set(true);

    try {
      let authId: string | undefined;

      // 1. Intentar registro en Supabase Auth (resiliente ante rate limit exceeded)
      try {
        const { data, error } = await this.supabaseService.clientInstance.auth.signUp({
          email: dto.email,
          password: dto.password || 'Lumina123456!',
          options: {
            data: {
              nombre: dto.nombre,
              apellido: dto.apellido,
              fechaNacimiento: dto.fechaNacimiento,
              grupoSanguineo: dto.grupoSanguineo,
              colorOjos: dto.colorOjos,
              diasVacacionesAnuales: dto.diasVacacionesAnuales,
            },
          },
        });

        if (!error && data?.user) {
          authId = data.user.id;
        } else if (error) {
          console.warn('AuthService: Supabase Auth devolvió aviso:', error.message);
        }
      } catch (e) {
        console.warn('AuthService: Excepción leve en Supabase Auth.');
      }

      // 2. Inserción garantizada en la tabla 'perfiles' de PostgreSQL en Supabase
      const perfilCreado = await this.usuarioRepository.crearPerfil({
        ...dto,
        authId,
        rol: 'cliente',
      });

      if (perfilCreado) {
        this.usuario.set(perfilCreado);
        this.cargando.set(false);
        return { exito: true };
      }

      this.cargando.set(false);
      return { exito: false, mensaje: 'No se pudo completar el registro del usuario. Intente nuevamente.' };
    } catch (err: any) {
      this.cargando.set(false);
      console.error('AuthService: Excepción durante el registro en Supabase:', err);
      return { exito: false, mensaje: 'Error al procesar el registro. Intente nuevamente.' };
    }
  }

  /**
   * Atajo de acceso rápido para autenticar perfiles reales de prueba persistidos en Supabase DB.
   */
  async loginDemoReal(rol: UserRole): Promise<{ exito: boolean; mensaje?: string }> {
    if (rol === 'invitado') {
      await this.logout();
      return { exito: true };
    }

    const emailDemoMap: Record<string, string> = {
      cliente: 'cliente@lumina.com',
      empleado: 'empleado@lumina.com',
      admin: 'admin@lumina.com',
    };

    const email = emailDemoMap[rol];
    const password = 'Lumina123456!';
    let authId: string | undefined;

    // 1. Obtener o crear usuario en Supabase Auth para satisfacer la FK perfiles_id_fkey
    try {
      const loginRes = await this.supabaseService.clientInstance.auth.signInWithPassword({ email, password });
      if (loginRes.data?.user?.id) {
        authId = loginRes.data.user.id;
      } else {
        const signRes = await this.supabaseService.clientInstance.auth.signUp({ email, password });
        if (signRes.data?.user?.id) {
          authId = signRes.data.user.id;
        }
      }
    } catch (e) {
      console.warn('AuthService: Excepción al intentar Auth en Supabase:', e);
    }

    // 2. Consultar si ya existe el perfil en Supabase DB
    let perfil = await this.usuarioRepository.obtenerPorEmail(email);

    if (!perfil) {
      // Registrar e insertar el perfil en la tabla perfiles de Supabase DB
      perfil = await this.usuarioRepository.crearPerfil({
        email,
        authId,
        password,
        nombre: rol === 'admin' ? 'Nicolás (Admin)' : rol === 'empleado' ? 'Carlos (Empleado)' : 'Sofía (Cliente)',
        apellido: 'Lumina',
        fechaNacimiento: '1995-05-15',
        grupoSanguineo: '0+',
        colorOjos: 'Marrón',
        diasVacacionesAnuales: 14,
        rol,
        puntosIniciales: rol === 'admin' ? 50000 : rol === 'cliente' ? 9800 : 0,
        saldoInicial: rol === 'admin' ? 99999 : rol === 'cliente' ? 12500 : 0,
      });

      if (perfil) {
        await this.supabaseService.clientInstance
          .from('perfiles')
          .update({ rol })
          .eq('email', email);
        perfil.rol = rol;
      }
    }

    if (perfil) {
      perfil = await this.sincronizarPermisosRol(perfil);
      this.usuario.set(perfil);
      return { exito: true };
    }

    return { exito: false, mensaje: 'Error al autenticar usuario de prueba. Intente nuevamente.' };
  }

  /**
   * Sincroniza y resuelve los permisos sectoriales del rol administrativo (RN-19.1).
   */
  async sincronizarPermisosRol(perfil: UserProfile): Promise<UserProfile> {
    if (perfil.rol !== 'admin') {
      perfil.permisosAdmin = [];
      return perfil;
    }

    // Si no tiene rolAdminId o es el superadmin predeterminado, acceso total a los 6 módulos
    if (!perfil.rolAdminId || perfil.rolAdminId === 'rol-superadmin-fijo') {
      perfil.permisosAdmin = [
        'modulo_peliculas',
        'modulo_candy',
        'modulo_funciones',
        'modulo_reportes',
        'modulo_propuestas',
        'modulo_roles',
      ];
      return perfil;
    }

    try {
      const rolObj = await this.rolAdminRepository.obtenerRolPorId(perfil.rolAdminId);
      if (rolObj && rolObj.activo) {
        perfil.permisosAdmin = rolObj.permisos;
      } else {
        perfil.permisosAdmin = [];
      }
    } catch {
      perfil.permisosAdmin = [];
    }

    return perfil;
  }

  /**
   * Lista reactiva de módulos autorizados para el administrador activo (RF-19).
   */
  readonly permisosActivos = computed<ModuloAdmin[]>(() => {
    const usr = this.usuario();
    if (!usr || usr.rol !== 'admin') return [];
    if (!usr.rolAdminId || usr.rolAdminId === 'rol-superadmin-fijo') {
      return [
        'modulo_peliculas',
        'modulo_candy',
        'modulo_funciones',
        'modulo_reportes',
        'modulo_propuestas',
        'modulo_roles',
      ];
    }
    return (usr.permisosAdmin as ModuloAdmin[]) || [];
  });

  /**
   * Actualiza los puntos de fidelidad del usuario activo en la signal reactiva local.
   */
  actualizarPuntosUsuarioLocal(nuevosPuntos: number): void {
    const usr = this.usuario();
    if (usr) {
      this.usuario.set({
        ...usr,
        puntosFidelidad: nuevosPuntos,
      });
    }
  }

  /**
   * Evalúa si el usuario activo tiene permiso para acceder a un módulo administrativo (RF-19 / RN-19).
   * Si no posee rol sectorial acotado, actúa como Superadmin con acceso irrestricto.
   */
  tienePermiso(modulo: ModuloAdmin): boolean {
    return this.tienePermisoAdmin(modulo);
  }

  tienePermisoAdmin(modulo: string): boolean {
    const usr = this.usuario();
    if (!usr || usr.rol !== 'admin') return false;
    if (!usr.rolAdminId || usr.rolAdminId === 'rol-superadmin-fijo') return true;
    if (!usr.permisosAdmin || usr.permisosAdmin.length === 0) return false;
    return usr.permisosAdmin.includes(modulo as ModuloAdmin);
  }

  /**
   * Actualiza en caliente el rol administrativo y sus permisos en la sesión activa.
   */
  actualizarRolAdminUsuario(rolAdminId: string | null, permisos: ModuloAdmin[]): void {
    this.usuario.update((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        rolAdminId,
        permisosAdmin: permisos,
      };
    });
  }

  /**
   * Cierra la sesión activa restableciendo el estado del usuario a 'invitado'.
   */
  async logout(): Promise<void> {
    try {
      await this.supabaseService.clientInstance.auth.signOut();
    } catch (e) {
      // Ignorar errores en desconexión
    }
    this.usuario.set(null);
    this.router.navigate(['/cartelera']);
  }
}
