/**
 * ============================================================================
 * Componente de Módulo de Administración (AdminComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Panel de control integral y ABM completo para el rol Administrador:
 * 1. ABM de Películas (Alta, modificación, baja, géneros, formatos y clasificaciones).
 * 2. ABM de Productos de Candy Bar (Alta, modificación, precios, disponibilidad y bajas).
 * 3. Programación de Salas y Funciones (Horarios, formatos, asignación de salas).
 */

import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PeliculaService, PeliculaCompleta } from '../../core/services/pelicula.service';
import { CandyService, CandyItem } from '../../core/services/candy.service';
import { FuncionRepository, FuncionItem, Sala } from '../../core/repositories/funcion.repository';
import { CompraRepository, MetricasGestionDto } from '../../core/repositories/compra.repository';
import { PropuestaRepository } from '../../core/repositories/propuesta.repository';
import { PropuestaPelicula } from '../../core/models/propuesta.model';
import { ListaEsperaRepository } from '../../core/repositories/lista-espera.repository';
import { RolAdminRepository } from '../../core/repositories/rol-admin.repository';
import {
  RolAdministrativo,
  ModuloAdmin,
  MODULOS_SISTEMA,
  UsuarioConRolAdmin,
  ModuloInfo,
} from '../../core/models/rol-admin.model';
import { NotificacionService } from '../../core/services/notificacion.service';
import { FormatoProyeccion } from '../../core/models/database.types';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { PrecioArsPipe } from '../../shared/pipes/precio-ars.pipe';
import { DuracionPipe } from '../../shared/pipes/duracion.pipe';

export type TabAdmin = 'peliculas' | 'candy' | 'funciones' | 'reportes' | 'propuestas' | 'roles';

function obtenerFechaHoraLocal(date: Date = new Date()): string {
  const anio = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const dia = String(date.getDate()).padStart(2, '0');
  const horas = String(date.getHours()).padStart(2, '0');
  const minutos = String(date.getMinutes()).padStart(2, '0');
  return `${anio}-${mes}-${dia}T${horas}:${minutos}`;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HeaderComponent,
    PrecioArsPipe,
    DuracionPipe,
  ],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})
export class AdminComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly peliculaService = inject(PeliculaService);
  readonly candyService = inject(CandyService);
  private readonly funcionRepository = inject(FuncionRepository);
  private readonly compraRepository = inject(CompraRepository);
  private readonly propuestaRepository = inject(PropuestaRepository);
  private readonly listaEsperaRepository = inject(ListaEsperaRepository);
  private readonly notificacionService = inject(NotificacionService);
  private readonly rolAdminRepository = inject(RolAdminRepository);
  private readonly route = inject(ActivatedRoute);

  // Lista fuertemente tipada de formatos y géneros para el bucle del template
  readonly formatosDisponibles: FormatoProyeccion[] = ['2D', '3D', '4D', '5D'];
  readonly generosDisponibles: string[] = [
    'Acción',
    'Animación',
    'Ciencia Ficción',
    'Drama',
    'Terror',
    'Comedia',
    'Aventura',
    'Fantasía',
    'Suspenso',
  ];

  // Tab Activo
  tabActiva = signal<TabAdmin>('peliculas');

  /**
   * Valida si el usuario administrativo activo tiene permiso para ver el módulo (RF-19).
   */
  puedeVerModulo(modulo: string): boolean {
    return this.authService.tienePermisoAdmin(modulo);
  }

  // Métricas y Reportes de Gestión (Observación 17)
  metricas = signal<MetricasGestionDto | null>(null);
  cargandoReportes = signal<boolean>(false);

  // Búsquedas en tiempo real para ABM
  busquedaPeliculaAbm = signal<string>('');
  busquedaCandyAbm = signal<string>('');

  // Notificación flotante
  notificacion = signal<{ tipo: 'exito' | 'error'; texto: string } | null>(null);

  // --- ESTADOS Y BANDEJA DE PROPUESTAS DE LA COMUNIDAD (RF-18 / RN-18) ---
  propuestas = signal<PropuestaPelicula[]>([]);
  cargandoPropuestas = signal<boolean>(false);
  filtroEstadoPropuesta = signal<'todas' | 'pendiente' | 'aprobada' | 'rechazada'>('todas');
  busquedaPropuesta = signal<string>('');
  modalRechazoPropuestaAbierto = signal<boolean>(false);
  propuestaParaRechazar = signal<PropuestaPelicula | null>(null);
  motivoRechazoInput = signal<string>('');
  procesandoPropuesta = signal<boolean>(false);

  readonly propuestasFiltradas = computed(() => {
    let list = this.propuestas();
    const f = this.filtroEstadoPropuesta();
    if (f !== 'todas') {
      list = list.filter((p) => p.estado === f);
    }
    const q = this.busquedaPropuesta().toLowerCase().trim();
    if (q) {
      list = list.filter(
        (p) =>
          p.titulo.toLowerCase().includes(q) ||
          p.usuarioNombre.toLowerCase().includes(q) ||
          p.usuarioEmail.toLowerCase().includes(q) ||
          p.sinopsis.toLowerCase().includes(q)
      );
    }
    return list;
  });

  readonly conteoPropuestas = computed(() => {
    const list = this.propuestas();
    return {
      todas: list.length,
      pendientes: list.filter((p) => p.estado === 'pendiente').length,
      aprobadas: list.filter((p) => p.estado === 'aprobada').length,
      rechazadas: list.filter((p) => p.estado === 'rechazada').length,
    };
  });

  // --- ESTADOS Y MODAL ABM PELÍCULAS ---
  modalPeliculaAbierto = signal<boolean>(false);
  editandoPeliculaId = signal<string | null>(null);
  modalErrorPelicula = signal<string | null>(null);
  peliculaForm = signal<Partial<PeliculaCompleta>>({
    titulo: '',
    sinopsis: '',
    duracionMinutos: 120,
    clasificacionEtaria: 'ATP',
    posterUrl: '',
    esPreventa: false,
    precioPreventa: 0,
    fechaEstreno: new Date().toISOString().substring(0, 10),
    genero: 'Acción',
    generos: ['Acción'],
    formatos: ['2D'],
    idiomas: ['castellano'],
  });

  // --- ESTADOS Y MODAL ABM CANDY BAR ---
  modalCandyAbierto = signal<boolean>(false);
  editandoCandyId = signal<string | null>(null);
  modalErrorCandy = signal<string | null>(null);
  candyForm = signal<Partial<CandyItem>>({
    nombre: '',
    descripcion: '',
    precioArs: 1500,
    puntosOtorgados: 1500,
    puntosCanje: 2000,
    categoria: 'combos',
    imagenUrl: '',
    disponible: true,
  });

  // --- ESTADOS ABM FUNCIONES Y SALAS ---
  salas = signal<Sala[]>([]);
  funciones = signal<FuncionItem[]>([]);
  cargandoFunciones = signal<boolean>(false);
  conteoEsperaFunciones = signal<Record<string, number>>({});
  readonly modalCancelarFuncionAbierto = signal<boolean>(false);
  readonly funcionACancelar = signal<FuncionItem | null>(null);
  readonly motivoCancelacionTecnica = signal<string>('Inconvenientes técnicos en sala de proyección');
  readonly procesandoCancelacionTecnica = signal<boolean>(false);
  funcionForm = signal<{
    peliculaId: string;
    salaId: string;
    fechaHora: string;
    formato: string;
    idioma: string;
    precioBase: number;
  }>({
    peliculaId: '',
    salaId: '',
    fechaHora: obtenerFechaHoraLocal(),
    formato: '2D',
    idioma: 'subtitulada',
    precioBase: 4500,
  });

  // --- ESTADOS Y MÓDULO DE ROLES ADMINISTRATIVOS (RF-19 / RN-19) ---
  readonly modulosDisponibles: ModuloInfo[] = MODULOS_SISTEMA;
  rolesAdmin = signal<RolAdministrativo[]>([]);
  usuariosRoles = signal<UsuarioConRolAdmin[]>([]);
  cargandoRoles = signal<boolean>(false);
  subTabRoles = signal<'roles' | 'usuarios'>('roles');
  modalRolAbierto = signal<boolean>(false);
  editandoRolId = signal<string | null>(null);
  modalErrorRol = signal<string | null>(null);
  rolForm = signal<{
    nombre: string;
    descripcion: string;
    permisos: ModuloAdmin[];
    activo: boolean;
  }>({
    nombre: '',
    descripcion: '',
    permisos: [],
    activo: true,
  });
  modalAsignarRolAbierto = signal<boolean>(false);
  usuarioSeleccionadoAsignar = signal<UsuarioConRolAdmin | null>(null);
  rolBaseParaAsignar = signal<'cliente' | 'empleado' | 'admin'>('admin');
  rolSeleccionadoParaAsignar = signal<string>('rol-superadmin-fijo');
  busquedaUsuarioRbac = signal<string>('');
  modalIncorporarUsuarioAbierto = signal<boolean>(false);
  incorporarUsuarioForm = signal<{
    email: string;
    nombre: string;
    apellido: string;
    rolGeneral: 'cliente' | 'empleado' | 'admin';
    rolAdminId: string;
  }>({
    email: '',
    nombre: '',
    apellido: '',
    rolGeneral: 'admin',
    rolAdminId: 'rol-encargado-candy',
  });
  procesandoRol = signal<boolean>(false);

  readonly usuariosRolesFiltrados = computed(() => {
    const lista = this.usuariosRoles();
    const q = this.busquedaUsuarioRbac().trim().toLowerCase();
    if (!q) return lista;
    return lista.filter(
      (u) =>
        (u.nombreCompleto || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.rolGeneral || '').toLowerCase().includes(q) ||
        (u.rolAdminNombre || '').toLowerCase().includes(q)
    );
  });

  // COMPUTED PROPERTIES Y PAGINACIÓN PROGRESIVA (8 ÍTEMS POR LOTE)
  readonly limitePeliculasAbm = signal<number>(8);
  readonly limiteCandyAbm = signal<number>(8);
  readonly limiteFuncionesAbm = signal<number>(8);

  readonly peliculasFiltradasAbm = computed(() => {
    const list = this.peliculaService.peliculas();
    const query = this.busquedaPeliculaAbm().toLowerCase().trim();
    if (!query) return list;
    return list.filter((p) => p.titulo.toLowerCase().includes(query) || p.genero.toLowerCase().includes(query));
  });

  readonly peliculasMostradasAbm = computed(() => {
    return this.peliculasFiltradasAbm().slice(0, this.limitePeliculasAbm());
  });

  readonly tieneMasPeliculasAbm = computed(() => {
    return this.limitePeliculasAbm() < this.peliculasFiltradasAbm().length;
  });

  readonly candyFiltradoAbm = computed(() => {
    const list = this.candyService.productosFiltrados();
    const query = this.busquedaCandyAbm().toLowerCase().trim();
    if (!query) return list;
    return list.filter((c) => c.nombre.toLowerCase().includes(query) || c.categoria.toLowerCase().includes(query));
  });

  readonly candyMostradoAbm = computed(() => {
    return this.candyFiltradoAbm().slice(0, this.limiteCandyAbm());
  });

  readonly tieneMasCandyAbm = computed(() => {
    return this.limiteCandyAbm() < this.candyFiltradoAbm().length;
  });

  readonly funcionesMostradasAbm = computed(() => {
    return this.funciones().slice(0, this.limiteFuncionesAbm());
  });

  readonly tieneMasFuncionesAbm = computed(() => {
    return this.limiteFuncionesAbm() < this.funciones().length;
  });

  // Fecha y hora mínima (hoy y ahora en horario local) para impedir selección de horarios pasados
  readonly minFechaHora = signal<string>(obtenerFechaHoraLocal());

  // DETECCIÓN REACTIVA EN TIEMPO REAL DE SOLAPAMIENTO DE FUNCIONES (RN-OBS-16)
  readonly conflictoSolapamiento = computed<{
    hayConflicto: boolean;
    peliculaConflicto?: string;
    salaNombre?: string;
    rangoHorario?: string;
    mensaje?: string;
  }>(() => {
    const f = this.funcionForm();
    if (!f.salaId || !f.fechaHora) return { hayConflicto: false };

    const inicioNueva = new Date(f.fechaHora).getTime();
    if (isNaN(inicioNueva)) return { hayConflicto: false };

    const pelis = this.peliculaService.peliculas();
    const peliculaSel = pelis.find((p) => p.id === f.peliculaId);
    const salaSel = this.salas().find((s) => s.id === f.salaId);
    const duracionNuevaMinutos = peliculaSel?.duracionMinutos || 120;
    const TIEMPO_LIMPIEZA_MINUTOS = 30;
    const finNueva = inicioNueva + (duracionNuevaMinutos + TIEMPO_LIMPIEZA_MINUTOS) * 60 * 1000;

    const funcionesEnMismaSala = this.funciones().filter((fn) => fn.salaId === f.salaId);

    for (const fnExistente of funcionesEnMismaSala) {
      const inicioExistente = new Date(fnExistente.fechaHora).getTime();
      if (isNaN(inicioExistente)) continue;

      const peliExistente = pelis.find((p) => p.id === fnExistente.peliculaId);
      const duracionExistente = fnExistente.duracionMinutos || peliExistente?.duracionMinutos || 120;
      const finExistente = inicioExistente + (duracionExistente + TIEMPO_LIMPIEZA_MINUTOS) * 60 * 1000;

      const haySolapamiento = inicioNueva < finExistente && finNueva > inicioExistente;

      if (haySolapamiento) {
        const horaInicioStr = new Date(inicioExistente).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
        const horaFinStr = new Date(finExistente).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
        const fechaStr = new Date(inicioExistente).toLocaleDateString('es-AR');

        return {
          hayConflicto: true,
          peliculaConflicto: fnExistente.peliculaTitulo,
          salaNombre: salaSel?.nombre || 'Sala seleccionada',
          rangoHorario: `${horaInicioStr} a ${horaFinStr} hs`,
          mensaje: `La sala "${salaSel?.nombre || 'seleccionada'}" ya está reservada el ${fechaStr} de ${horaInicioStr} a ${horaFinStr} hs por "${fnExistente.peliculaTitulo}" (${duracionExistente} min film + 30 min limpieza y ventilación).`,
        };
      }
    }

    return { hayConflicto: false };
  });

  /**
   * Película reactiva seleccionada actualmente en el formulario de programación de salas.
   */
  readonly peliculaSeleccionadaProgramacion = computed<PeliculaCompleta | null>(() => {
    const f = this.funcionForm();
    if (!f.peliculaId) return null;
    return this.peliculaService.peliculas().find((p) => p.id === f.peliculaId) || null;
  });

  /**
   * Determina si una película tiene la preventa anticipada vigente (RN-10).
   */
  esPeliculaEnPreventa(peliculaId: string): boolean {
    const peli = this.peliculaService.peliculas().find((p) => p.id === peliculaId);
    if (!peli?.esPreventa) return false;
    const ahora = new Date();
    const fechaEstreno = peli.fechaEstreno ? new Date(peli.fechaEstreno) : null;
    return !fechaEstreno || ahora < fechaEstreno;
  }

  /**
   * Calcula la tarifa final de preventa asegurando un descuento real a favor del espectador (RN-10).
   */
  obtenerTarifaPreventa(peliculaId: string, precioBase: number): number {
    const peli = this.peliculaService.peliculas().find((p) => p.id === peliculaId);
    if (!peli?.esPreventa) return precioBase;
    if (peli.precioPreventa && peli.precioPreventa > 0 && peli.precioPreventa < precioBase) {
      return peli.precioPreventa;
    }
    // Descuento automático de preventa (30% s/ tarifa base según RN-10)
    return Math.round((precioBase * 0.7) / 100) * 100;
  }

  /**
   * Calcula el monto exacto de ahorro obtenido en preventa.
   */
  obtenerAhorroPreventa(peliculaId: string, precioBase: number): number {
    const tarifa = this.obtenerTarifaPreventa(peliculaId, precioBase);
    return Math.max(0, precioBase - tarifa);
  }

  cargarMasPeliculasAbm(): void {
    this.limitePeliculasAbm.update((prev) => prev + 8);
  }

  cargarMasCandyAbm(): void {
    this.limiteCandyAbm.update((prev) => prev + 8);
  }

  cargarMasFuncionesAbm(): void {
    this.limiteFuncionesAbm.update((prev) => prev + 8);
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const t = params['tab'] as TabAdmin;
      if (t && ['peliculas', 'candy', 'funciones', 'reportes', 'propuestas', 'roles'].includes(t)) {
        this.setTab(t);
      } else {
        this.ajustarPestanaPermitida();
      }
    });

    this.cargarDatosProgramacion();
    this.cargarReportes();
    this.cargarPropuestas();
    this.cargarDatosRoles();
  }

  async cargarReportes(): Promise<void> {
    this.cargandoReportes.set(true);
    try {
      const data = await this.compraRepository.obtenerMetricasGestion();
      this.metricas.set(data);
    } catch (err) {
      console.error('AdminComponent: Error al cargar reportes:', err);
    } finally {
      this.cargandoReportes.set(false);
    }
  }

  async cargarDatosProgramacion(): Promise<void> {
    this.cargandoFunciones.set(true);
    const [salasData, funcionesData, esperaMap] = await Promise.all([
      this.funcionRepository.obtenerSalas(),
      this.funcionRepository.obtenerFunciones(),
      this.listaEsperaRepository.obtenerConteoPorFunciones(),
    ]);
    this.salas.set(salasData);
    this.funciones.set(funcionesData);
    this.conteoEsperaFunciones.set(esperaMap);

    if (salasData.length > 0 && !this.funcionForm().salaId) {
      this.funcionForm.update((f) => ({ ...f, salaId: salasData[0].id }));
    }
    const pelis = this.peliculaService.peliculas();
    if (pelis.length > 0 && !this.funcionForm().peliculaId) {
      this.funcionForm.update((f) => ({ ...f, peliculaId: pelis[0].id }));
    }
    this.cargandoFunciones.set(false);
  }

  /**
   * RN-20.6: Retorna la cantidad de clientes actualmente en Lista de Espera para una función.
   */
  obtenerCantidadEnEspera(funcionId: string): number {
    return this.conteoEsperaFunciones()[funcionId] || 0;
  }

  ajustarPestanaPermitida(): void {
    const tabToModulo: Record<TabAdmin, ModuloAdmin> = {
      peliculas: 'modulo_peliculas',
      candy: 'modulo_candy',
      funciones: 'modulo_funciones',
      reportes: 'modulo_reportes',
      propuestas: 'modulo_propuestas',
      roles: 'modulo_roles',
    };
    if (!this.puedeVerModulo(tabToModulo[this.tabActiva()])) {
      const ordenTabs: TabAdmin[] = ['peliculas', 'candy', 'funciones', 'reportes', 'propuestas', 'roles'];
      const permitida = ordenTabs.find((t) => this.puedeVerModulo(tabToModulo[t]));
      if (permitida) {
        this.tabActiva.set(permitida);
      }
    }
  }

  setTab(tab: TabAdmin): void {
    const tabToModulo: Record<TabAdmin, ModuloAdmin> = {
      peliculas: 'modulo_peliculas',
      candy: 'modulo_candy',
      funciones: 'modulo_funciones',
      reportes: 'modulo_reportes',
      propuestas: 'modulo_propuestas',
      roles: 'modulo_roles',
    };
    if (!this.puedeVerModulo(tabToModulo[tab])) {
      this.mostrarNotificacion('error', `Acceso denegado: tu rol no posee permisos para el módulo de ${tab} (RN-19.3).`);
      return;
    }
    this.tabActiva.set(tab);
    this.notificacion.set(null);
    if (tab === 'funciones') {
      this.cargarDatosProgramacion();
    } else if (tab === 'reportes') {
      this.cargarReportes();
    } else if (tab === 'propuestas') {
      this.cargarPropuestas();
    } else if (tab === 'roles') {
      this.cargarDatosRoles();
    }
  }

  mostrarNotificacion(tipo: 'exito' | 'error', texto: string): void {
    this.notificacion.set({ tipo, texto });
    setTimeout(() => {
      this.notificacion.set(null);
    }, 4000);
  }

  // =========================================================================
  // 1. MÉTODOS ABM PELÍCULAS
  // =========================================================================
  abrirModalPelicula(pelicula?: PeliculaCompleta, precarga?: { titulo: string; sinopsis: string }): void {
    this.modalErrorPelicula.set(null);
    if (pelicula) {
      const gList = pelicula.generos && pelicula.generos.length > 0
        ? [...pelicula.generos]
        : (pelicula.genero ? pelicula.genero.split(',').map((g) => g.trim()) : ['Acción']);

      this.editandoPeliculaId.set(pelicula.id);
      this.peliculaForm.set({
        titulo: pelicula.titulo,
        sinopsis: pelicula.sinopsis,
        duracionMinutos: pelicula.duracionMinutos,
        clasificacionEtaria: pelicula.clasificacionEtaria,
        posterUrl: pelicula.posterUrl,
        esPreventa: pelicula.esPreventa,
        precioPreventa: pelicula.precioPreventa || 0,
        fechaEstreno: pelicula.fechaEstreno ? pelicula.fechaEstreno.substring(0, 10) : new Date().toISOString().substring(0, 10),
        genero: gList.join(', '),
        generos: gList,
        formatos: [...pelicula.formatos],
        idiomas: [...pelicula.idiomas],
      });
    } else {
      this.editandoPeliculaId.set(null);
      this.peliculaForm.set({
        titulo: precarga?.titulo || '',
        sinopsis: precarga?.sinopsis || '',
        duracionMinutos: 120,
        clasificacionEtaria: 'ATP',
        posterUrl: '',
        esPreventa: false,
        precioPreventa: 0,
        fechaEstreno: new Date().toISOString().substring(0, 10),
        genero: 'Acción',
        generos: ['Acción'],
        formatos: ['2D'],
        idiomas: ['castellano'],
      });
    }
    this.modalPeliculaAbierto.set(true);
  }

  cerrarModalPelicula(): void {
    this.modalPeliculaAbierto.set(false);
    this.modalErrorPelicula.set(null);
  }

  async guardarPelicula(): Promise<void> {
    this.modalErrorPelicula.set(null);
    const f = this.peliculaForm();
    if (!f.titulo || !f.sinopsis) {
      this.modalErrorPelicula.set('Por favor ingresá el título y la sinopsis.');
      return;
    }

    const payloadPeli = {
      ...f,
      generos: f.generos && f.generos.length > 0 ? f.generos : ['Acción'],
      genero: f.generos && f.generos.length > 0 ? f.generos.join(', ') : 'Acción',
    };

    const editId = this.editandoPeliculaId();
    if (editId) {
      const res = await this.peliculaService.actualizarPelicula(editId, payloadPeli);
      if (res.exito) {
        this.mostrarNotificacion('exito', `Película "${f.titulo}" actualizada exitosamente.`);
        this.cerrarModalPelicula();
      } else {
        this.modalErrorPelicula.set(res.mensaje || 'Error al actualizar la película.');
      }
    } else {
      const res = await this.peliculaService.crearPelicula(payloadPeli);
      if (res.exito) {
        this.mostrarNotificacion('exito', `Película "${f.titulo}" creada exitosamente.`);
        this.cerrarModalPelicula();
      } else {
        this.modalErrorPelicula.set(res.mensaje || 'Error al crear la película.');
      }
    }
  }

  async eliminarPelicula(pelicula: PeliculaCompleta): Promise<void> {
    if (!confirm(`¿Estás seguro de eliminar la película "${pelicula.titulo}"?`)) return;

    const res = await this.peliculaService.eliminarPelicula(pelicula.id);
    if (res.exito) {
      this.mostrarNotificacion('exito', `Película "${pelicula.titulo}" eliminada.`);
    } else {
      this.mostrarNotificacion('error', res.mensaje || 'Error al eliminar película.');
    }
  }

  esFormatoSeleccionado(fmt: FormatoProyeccion): boolean {
    const actuales = this.peliculaForm().formatos || [];
    return actuales.includes(fmt);
  }

  toggleFormatoPelicula(fmt: FormatoProyeccion): void {
    const actuales = this.peliculaForm().formatos || [];
    if (actuales.includes(fmt)) {
      this.peliculaForm.update((f) => ({ ...f, formatos: actuales.filter((x) => x !== fmt) }));
    } else {
      this.peliculaForm.update((f) => ({ ...f, formatos: [...actuales, fmt] }));
    }
  }

  esGeneroSeleccionado(g: string): boolean {
    const actuales = this.peliculaForm().generos || [];
    return actuales.includes(g);
  }

  toggleGeneroPelicula(g: string): void {
    const actuales = this.peliculaForm().generos || [];
    let nuevos: string[];
    if (actuales.includes(g)) {
      nuevos = actuales.filter((x) => x !== g);
      if (nuevos.length === 0) nuevos = ['Acción'];
    } else {
      nuevos = [...actuales, g];
    }
    this.peliculaForm.update((f) => ({
      ...f,
      generos: nuevos,
      genero: nuevos.join(', '),
    }));
  }

  // =========================================================================
  // 2. MÉTODOS ABM CANDY BAR
  // =========================================================================
  abrirModalCandy(item?: CandyItem): void {
    this.modalErrorCandy.set(null);
    if (item) {
      this.editandoCandyId.set(item.id);
      this.candyForm.set({
        nombre: item.nombre,
        descripcion: item.descripcion,
        precioArs: item.precioArs,
        puntosOtorgados: item.precioArs, // 1 ARS = 1 Punto (RN-08)
        puntosCanje: item.puntosCanje || Math.round(item.precioArs * 0.8),
        categoria: item.categoria,
        imagenUrl: item.imagenUrl,
        disponible: item.disponible,
      });
    } else {
      this.editandoCandyId.set(null);
      this.candyForm.set({
        nombre: '',
        descripcion: '',
        precioArs: 1500,
        puntosOtorgados: 1500, // 1 ARS = 1 Punto (RN-08)
        puntosCanje: 2000,
        categoria: 'combos',
        imagenUrl: '',
        disponible: true,
      });
    }
    this.modalCandyAbierto.set(true);
  }

  onPrecioCandyChange(precio: any): void {
    const p = Number(precio || 0);
    this.candyForm.update((f) => ({
      ...f,
      precioArs: p,
      puntosOtorgados: p, // RN-08: 1 ARS = 1 punto
      puntosCanje: f.puntosCanje || Math.round(p * 0.8),
    }));
  }

  cerrarModalCandy(): void {
    this.modalCandyAbierto.set(false);
    this.modalErrorCandy.set(null);
  }

  async guardarCandy(): Promise<void> {
    this.modalErrorCandy.set(null);
    const f = this.candyForm();
    if (!f.nombre || !f.precioArs) {
      this.modalErrorCandy.set('Ingresá el nombre y el precio del producto.');
      return;
    }

    const payloadCandy = {
      ...f,
      precioArs: Number(f.precioArs),
      puntosOtorgados: Number(f.precioArs), // Garantiza 1 ARS = 1 punto al guardar
      puntosCanje: Number(f.puntosCanje || Math.round(Number(f.precioArs) * 0.8)),
    };

    const editId = this.editandoCandyId();
    if (editId) {
      const res = await this.candyService.actualizarProducto(editId, payloadCandy);
      if (res.exito) {
        this.mostrarNotificacion('exito', `Producto "${f.nombre}" actualizado exitosamente.`);
        this.cerrarModalCandy();
      } else {
        this.modalErrorCandy.set(res.mensaje || 'Error al actualizar el producto.');
      }
    } else {
      const res = await this.candyService.crearProducto(payloadCandy);
      if (res.exito) {
        this.mostrarNotificacion('exito', `Producto "${f.nombre}" agregado al Candy Bar exitosamente.`);
        this.cerrarModalCandy();
      } else {
        this.modalErrorCandy.set(res.mensaje || 'Error al crear el producto.');
      }
    }
  }

  async toggleDisponibilidadCandy(item: CandyItem): Promise<void> {
    const res = await this.candyService.actualizarProducto(item.id, { disponible: !item.disponible });
    if (res.exito) {
      this.mostrarNotificacion('exito', `Estado de disponibilidad de "${item.nombre}" modificado.`);
    } else {
      this.mostrarNotificacion('error', res.mensaje || 'No se pudo cambiar la disponibilidad.');
    }
  }

  async eliminarCandy(item: CandyItem): Promise<void> {
    if (!confirm(`¿Eliminar producto "${item.nombre}" del Candy Bar?`)) return;

    const res = await this.candyService.eliminarProducto(item.id);
    if (res.exito) {
      this.mostrarNotificacion('exito', `Producto "${item.nombre}" eliminado.`);
    } else {
      this.mostrarNotificacion('error', res.mensaje || 'Error al eliminar producto.');
    }
  }

  // =========================================================================
  // 3. MÉTODOS PROGRAMACIÓN DE SALAS Y FUNCIONES
  // =========================================================================
  async crearFuncion(): Promise<void> {
    let f = this.funcionForm();

    // Auto-asignar película o sala si faltan en el estado del formulario
    const pelis = this.peliculaService.peliculas();
    const salasData = this.salas();

    if (!f.peliculaId && pelis.length > 0) {
      f.peliculaId = pelis[0].id;
    }
    if (!f.salaId && salasData.length > 0) {
      f.salaId = salasData[0].id;
    }

    if (!f.peliculaId || !f.salaId || !f.fechaHora) {
      this.mostrarNotificacion('error', 'Seleccioná la película, la sala y la fecha/hora de inicio.');
      return;
    }

    const peliculaSel = pelis.find((p) => p.id === f.peliculaId);
    const salaSel = salasData.find((s) => s.id === f.salaId);
    const duracionNuevaMinutos = peliculaSel?.duracionMinutos || 120;
    const TIEMPO_LIMPIEZA_MINUTOS = 30;

    const inicioNueva = new Date(f.fechaHora).getTime();
    if (isNaN(inicioNueva)) {
      this.mostrarNotificacion('error', 'La fecha y hora ingresada no es válida.');
      return;
    }

    const finNueva = inicioNueva + (duracionNuevaMinutos + TIEMPO_LIMPIEZA_MINUTOS) * 60 * 1000;

    // =========================================================================
    // CONTROL DE SOLAPAMIENTO DE FUNCIONES EN SALA (RN-05 / RF-15)
    // Valida que en la sala elegida no exista otra función cuyo intervalo
    // [inicio, fin + 30min limpieza] colisione con el intervalo solicitado.
    // =========================================================================
    const funcionesEnMismaSala = this.funciones().filter((fn) => fn.salaId === f.salaId);

    for (const fnExistente of funcionesEnMismaSala) {
      const inicioExistente = new Date(fnExistente.fechaHora).getTime();
      if (isNaN(inicioExistente)) continue;

      const peliExistente = pelis.find((p) => p.id === fnExistente.peliculaId);
      const duracionExistente = fnExistente.duracionMinutos || peliExistente?.duracionMinutos || 120;
      const finExistente = inicioExistente + (duracionExistente + TIEMPO_LIMPIEZA_MINUTOS) * 60 * 1000;

      // Intersección temporal: (InicioA < FinB) && (FinA > InicioB)
      const haySolapamiento = inicioNueva < finExistente && finNueva > inicioExistente;

      if (haySolapamiento) {
        const horaInicioStr = new Date(inicioExistente).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
        const horaFinStr = new Date(finExistente).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
        const fechaStr = new Date(inicioExistente).toLocaleDateString('es-AR');

        this.mostrarNotificacion(
          'error',
          `⛔ CONFLICTO EN SALA: La sala "${salaSel?.nombre || 'seleccionada'}" ya está reservada el ${fechaStr} de ${horaInicioStr} a ${horaFinStr} hs por "${fnExistente.peliculaTitulo}" (${duracionExistente} min proyección + 30 min limpieza). Por favor seleccioná otro horario o sala.`
        );
        return;
      }
    }

    const res = await this.funcionRepository.crearFuncion({
      ...f,
      peliculaTitulo: peliculaSel?.titulo,
      salaNombre: salaSel?.nombre,
      duracionMinutos: duracionNuevaMinutos,
    });

    if (res.exito) {
      this.mostrarNotificacion('exito', `¡Función para "${peliculaSel?.titulo}" programada exitosamente en ${salaSel?.nombre}!`);
      this.funcionForm.update((prev) => ({
        ...prev,
        fechaHora: obtenerFechaHoraLocal(new Date(inicioNueva + 3 * 3600 * 1000)),
      }));
      await this.cargarDatosProgramacion();
    } else {
      this.mostrarNotificacion('error', res.mensaje || 'Error al registrar la función.');
    }
  }

  async eliminarFuncion(fn: FuncionItem): Promise<void> {
    if (!confirm(`¿Eliminar función de "${fn.peliculaTitulo}" en ${fn.salaNombre} de la programación?`)) return;

    const res = await this.funcionRepository.eliminarFuncion(fn.id);
    if (res.exito) {
      this.mostrarNotificacion('exito', 'Función eliminada.');
      await this.cargarDatosProgramacion();
    } else {
      this.mostrarNotificacion('error', res.mensaje || 'No se pudo eliminar la función.');
    }
  }

  // --- CANCELACIÓN MASIVA POR INCIDENCIA TÉCNICA (RF-21 / RN-21) ---
  abrirModalCancelarTecnica(fn: FuncionItem): void {
    this.funcionACancelar.set(fn);
    this.motivoCancelacionTecnica.set('Inconvenientes técnicos en sala de proyección');
    this.modalCancelarFuncionAbierto.set(true);
  }

  cerrarModalCancelarTecnica(): void {
    this.modalCancelarFuncionAbierto.set(false);
    this.funcionACancelar.set(null);
  }

  async confirmarCancelacionTecnica(): Promise<void> {
    const fn = this.funcionACancelar();
    if (!fn) return;

    const motivo = this.motivoCancelacionTecnica().trim() || 'Inconvenientes técnicos en sala de proyección';
    this.procesandoCancelacionTecnica.set(true);

    try {
      const res = await this.funcionRepository.cancelarFuncionPorCine(fn.id, motivo);
      if (res.exito) {
        this.mostrarNotificacion(
          'exito',
          `⚠️ Función cancelada por incidencia técnica. Reembolsados $${(res.reembolsado || 0).toLocaleString('es-AR')} a ${res.comprasCanceladas || 0} espectadores.`
        );
        this.cerrarModalCancelarTecnica();
        await this.cargarDatosProgramacion();
      } else {
        this.mostrarNotificacion('error', res.mensaje || 'Error al cancelar la función.');
      }
    } catch (e: any) {
      this.mostrarNotificacion('error', e.message || 'Error en la cancelación masiva.');
    } finally {
      this.procesandoCancelacionTecnica.set(false);
    }
  }

  // =========================================================================
  // 5. MÉTODOS DE BANDEJA DE PROPUESTAS DE PELÍCULAS (RF-18 / RN-18)
  // =========================================================================
  async cargarPropuestas(): Promise<void> {
    this.cargandoPropuestas.set(true);
    try {
      const data = await this.propuestaRepository.obtenerTodas();
      this.propuestas.set(data);
    } catch (e) {
      console.error('AdminComponent: Error al cargar propuestas:', e);
    } finally {
      this.cargandoPropuestas.set(false);
    }
  }

  async aceptarPropuesta(propuesta: PropuestaPelicula): Promise<void> {
    this.procesandoPropuesta.set(true);
    try {
      const res = await this.propuestaRepository.aprobarPropuesta(propuesta.id);
      if (res.exito) {
        await this.cargarPropuestas();
        this.mostrarNotificacion(
          'exito',
          `Propuesta "${propuesta.titulo}" aprobada. Redirigiendo a creación de película con datos precargados...`
        );

        // Notificar al cliente que su propuesta fue aceptada (RF-12 / RNF-09)
        await this.notificacionService.crearNotificacion({
          usuarioId: propuesta.usuarioId,
          tipo: 'recordatorio_24h',
          titulo: `✨ ¡Tu propuesta para "${propuesta.titulo}" fue aceptada!`,
          mensaje: `Nuestro equipo de programación aprobó tu sugerencia. Muy pronto estará disponible en la cartelera oficial.`,
          enlace: '/cartelera',
        });

        // RN-18.4: Redirige a pestaña 'peliculas' y abre modal precargando Título y Sinopsis
        this.setTab('peliculas');
        this.abrirModalPelicula(undefined, {
          titulo: propuesta.titulo,
          sinopsis: propuesta.sinopsis,
        });
      } else {
        this.mostrarNotificacion('error', res.mensaje || 'Error al aprobar la propuesta.');
      }
    } finally {
      this.procesandoPropuesta.set(false);
    }
  }

  abrirModalRechazo(propuesta: PropuestaPelicula): void {
    this.propuestaParaRechazar.set(propuesta);
    this.motivoRechazoInput.set('');
    this.modalRechazoPropuestaAbierto.set(true);
  }

  cerrarModalRechazo(): void {
    this.modalRechazoPropuestaAbierto.set(false);
    this.propuestaParaRechazar.set(null);
    this.motivoRechazoInput.set('');
  }

  async confirmarRechazoPropuesta(): Promise<void> {
    const prop = this.propuestaParaRechazar();
    if (!prop) return;

    this.procesandoPropuesta.set(true);
    try {
      const motivo = this.motivoRechazoInput().trim();
      const res = await this.propuestaRepository.rechazarPropuesta(prop.id, motivo);
      if (res.exito) {
        this.mostrarNotificacion('exito', `Propuesta "${prop.titulo}" rechazada.`);

        // Notificar al cliente con el motivo de rechazo (RF-12 / RNF-09)
        await this.notificacionService.crearNotificacion({
          usuarioId: prop.usuarioId,
          tipo: 'cancelacion_cine',
          titulo: `Respuesta a tu propuesta: "${prop.titulo}"`,
          mensaje: motivo
            ? `Tu propuesta fue evaluada: "${motivo}"`
            : `Tu propuesta fue desestimada por el momento para la temporada actual.`,
          enlace: '/perfil?tab=propuestas',
        });

        this.cerrarModalRechazo();
        await this.cargarPropuestas();
      } else {
        this.mostrarNotificacion('error', res.mensaje || 'Error al rechazar la propuesta.');
      }
    } finally {
      this.procesandoPropuesta.set(false);
    }
  }

  // =========================================================================
  // 6. MÉTODOS ABM ROLES ADMINISTRATIVOS Y ASIGNACIÓN (RF-19 / RN-19)
  // =========================================================================
  async cargarDatosRoles(): Promise<void> {
    this.cargandoRoles.set(true);
    try {
      const [roles, usuarios] = await Promise.all([
        this.rolAdminRepository.obtenerRoles(),
        this.rolAdminRepository.obtenerUsuariosConRoles(),
      ]);
      this.rolesAdmin.set(roles);
      this.usuariosRoles.set(usuarios);
    } catch (e) {
      console.error('AdminComponent: Error al cargar roles y usuarios:', e);
      this.mostrarNotificacion('error', 'Error al cargar roles y permisos del sistema.');
    } finally {
      this.cargandoRoles.set(false);
    }
  }

  cambiarSubTabRoles(sub: 'roles' | 'usuarios'): void {
    this.subTabRoles.set(sub);
  }

  obtenerInfoModulo(cod: ModuloAdmin): ModuloInfo | undefined {
    return this.modulosDisponibles.find((m) => m.codigo === cod);
  }

  abrirModalCrearRol(): void {
    this.editandoRolId.set(null);
    this.modalErrorRol.set(null);
    this.rolForm.set({
      nombre: '',
      descripcion: '',
      permisos: [],
      activo: true,
    });
    this.modalRolAbierto.set(true);
  }

  abrirModalEditarRol(rol: RolAdministrativo): void {
    this.editandoRolId.set(rol.id);
    this.modalErrorRol.set(null);
    this.rolForm.set({
      nombre: rol.nombre,
      descripcion: rol.descripcion,
      permisos: [...rol.permisos],
      activo: rol.activo,
    });
    this.modalRolAbierto.set(true);
  }

  cerrarModalRol(): void {
    this.modalRolAbierto.set(false);
    this.editandoRolId.set(null);
    this.modalErrorRol.set(null);
  }

  togglePermisoEnForm(modulo: ModuloAdmin): void {
    const actuales = this.rolForm().permisos;
    if (actuales.includes(modulo)) {
      this.rolForm.update((f) => ({
        ...f,
        permisos: f.permisos.filter((p) => p !== modulo),
      }));
    } else {
      this.rolForm.update((f) => ({
        ...f,
        permisos: [...f.permisos, modulo],
      }));
    }
  }

  tienePermisoEnForm(modulo: ModuloAdmin): boolean {
    return this.rolForm().permisos.includes(modulo);
  }

  async guardarRol(): Promise<void> {
    const f = this.rolForm();
    if (!f.nombre.trim()) {
      this.modalErrorRol.set('Debes ingresar un nombre para el rol.');
      return;
    }
    if (f.permisos.length === 0) {
      this.modalErrorRol.set('Debes seleccionar al menos un módulo/permiso para este rol.');
      return;
    }

    this.procesandoRol.set(true);
    try {
      const editId = this.editandoRolId();
      if (editId) {
        const res = await this.rolAdminRepository.actualizarRol(editId, {
          nombre: f.nombre.trim(),
          descripcion: f.descripcion.trim(),
          permisos: f.permisos,
          activo: f.activo,
        });
        if (res.exito) {
          this.mostrarNotificacion('exito', `Rol "${f.nombre}" actualizado correctamente.`);
          this.cerrarModalRol();
          await this.cargarDatosRoles();
        } else {
          this.modalErrorRol.set(res.mensaje || 'Error al actualizar el rol.');
        }
      } else {
        const res = await this.rolAdminRepository.crearRol({
          nombre: f.nombre.trim(),
          descripcion: f.descripcion.trim(),
          permisos: f.permisos,
          activo: f.activo,
        });
        if (res.exito) {
          this.mostrarNotificacion('exito', `Rol "${f.nombre}" creado exitosamente.`);
          this.cerrarModalRol();
          await this.cargarDatosRoles();
        } else {
          this.modalErrorRol.set(res.mensaje || 'Error al crear el rol.');
        }
      }
    } finally {
      this.procesandoRol.set(false);
    }
  }

  async eliminarRolAdmin(rol: RolAdministrativo): Promise<void> {
    if (rol.esSistema) {
      this.mostrarNotificacion('error', 'No se pueden eliminar los roles predeterminados del sistema.');
      return;
    }

    if (!confirm(`¿Estás seguro de que deseas eliminar el rol "${rol.nombre}"? Los usuarios que lo tengan asignado perderán sus accesos asociados.`)) {
      return;
    }

    this.procesandoRol.set(true);
    try {
      const res = await this.rolAdminRepository.eliminarRol(rol.id);
      if (res.exito) {
        this.mostrarNotificacion('exito', `Rol "${rol.nombre}" eliminado correctamente.`);
        await this.cargarDatosRoles();
      } else {
        this.mostrarNotificacion('error', res.mensaje || 'Error al eliminar rol.');
      }
    } finally {
      this.procesandoRol.set(false);
    }
  }

  abrirModalAsignarRol(usuario: UsuarioConRolAdmin): void {
    this.usuarioSeleccionadoAsignar.set(usuario);
    const rolBase = (usuario.rolGeneral === 'admin' || usuario.rolGeneral === 'empleado'
      ? usuario.rolGeneral
      : 'cliente') as 'cliente' | 'empleado' | 'admin';
    this.rolBaseParaAsignar.set(rolBase);
    const defaultRolAdmin =
      usuario.rolAdminId ||
      this.rolesAdmin().find((r) => r.activo)?.id ||
      'rol-superadmin-fijo';
    this.rolSeleccionadoParaAsignar.set(defaultRolAdmin);
    this.modalAsignarRolAbierto.set(true);
  }

  seleccionarRolBaseEnModal(rolBase: 'cliente' | 'empleado' | 'admin'): void {
    this.rolBaseParaAsignar.set(rolBase);
    if (rolBase === 'admin' && !this.rolSeleccionadoParaAsignar()) {
      const primero = this.rolesAdmin().find((r) => r.activo)?.id || 'rol-superadmin-fijo';
      this.rolSeleccionadoParaAsignar.set(primero);
    }
  }

  onCambioSelectRolAdmin(rolId: string): void {
    this.rolSeleccionadoParaAsignar.set(rolId);
    if (rolId) {
      this.rolBaseParaAsignar.set('admin');
    }
  }

  cerrarModalAsignarRol(): void {
    this.modalAsignarRolAbierto.set(false);
    this.usuarioSeleccionadoAsignar.set(null);
  }

  async confirmarAsignacionRol(): Promise<void> {
    const usr = this.usuarioSeleccionadoAsignar();
    if (!usr) return;

    const rolGeneralElegido = this.rolBaseParaAsignar();
    const rolId =
      rolGeneralElegido === 'admin'
        ? this.rolSeleccionadoParaAsignar() || 'rol-superadmin-fijo'
        : null;

    this.procesandoRol.set(true);
    try {
      const res = await this.rolAdminRepository.asignarRolAUsuario(usr.id, rolId, {
        email: usr.email,
        rolGeneral: rolGeneralElegido,
      });

      if (res.exito) {
        const usuarioActivo = this.authService.usuario();
        const esMismoUsuario =
          usuarioActivo &&
          (usuarioActivo.id === usr.id ||
            usuarioActivo.email.trim().toLowerCase() === usr.email.trim().toLowerCase());

        if (esMismoUsuario) {
          const rolAsignado = this.rolesAdmin().find((r) => r.id === res.rolAdminIdAplicado);
          this.authService.actualizarRolAdminUsuario(
            res.rolAdminIdAplicado,
            rolAsignado ? rolAsignado.permisos : [],
            res.rolGeneralAplicado
          );
          this.ajustarPestanaPermitida();
        }

        this.mostrarNotificacion(
          'exito',
          `Permisos actualizados correctamente para ${usr.nombreCompleto}.`
        );
        this.cerrarModalAsignarRol();
        await this.cargarDatosRoles();
      } else {
        this.mostrarNotificacion('error', res.mensaje || 'Error al asignar rol.');
      }
    } finally {
      this.procesandoRol.set(false);
    }
  }

  abrirModalIncorporarUsuario(): void {
    const primerRol =
      this.rolesAdmin().find((r) => !r.esSistema && r.activo)?.id || 'rol-superadmin-fijo';
    this.incorporarUsuarioForm.set({
      email: '',
      nombre: '',
      apellido: '',
      rolGeneral: 'admin',
      rolAdminId: primerRol,
    });
    this.modalIncorporarUsuarioAbierto.set(true);
  }

  cerrarModalIncorporarUsuario(): void {
    this.modalIncorporarUsuarioAbierto.set(false);
  }

  async confirmarIncorporarUsuario(): Promise<void> {
    const f = this.incorporarUsuarioForm();
    if (!f.email.trim() || !f.email.includes('@')) {
      this.mostrarNotificacion('error', 'Ingresá un correo electrónico válido.');
      return;
    }

    this.procesandoRol.set(true);
    try {
      const res = await this.rolAdminRepository.incorporarYAsignarPorEmail({
        email: f.email,
        nombre: f.nombre,
        apellido: f.apellido,
        rolGeneral: f.rolGeneral,
        rolAdminId: f.rolGeneral === 'admin' ? f.rolAdminId : null,
      });

      if (res.exito) {
        this.mostrarNotificacion('exito', res.mensaje);
        this.cerrarModalIncorporarUsuario();
        await this.cargarDatosRoles();
      } else {
        this.mostrarNotificacion('error', res.mensaje);
      }
    } finally {
      this.procesandoRol.set(false);
    }
  }
}
