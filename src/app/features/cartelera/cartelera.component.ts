/**
 * ============================================================================
 * Componente de Cartelera Principal (CarteleraComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Pantalla de aterrizaje (Landing) y catálogo principal del sistema Lumina Cine.
 * Presenta el banner institucional, buscador en tiempo real, Top 3 de películas
 * más populares (RF-06), catálogo filtrable con paginación progresiva ("Ver más películas"),
 * navegación pública (Cartelera y Candy Bar en estado deslogueado) y pie de página.
 *
 * Requisitos y Reglas de Negocio Implementadas:
 * - RF-04: Publicación de películas con ficha técnica, duración y clasificación etaria.
 * - RF-05: Búsqueda en tiempo real por título/sinopsis y filtrado dinámico.
 * - RF-06: Ranking dinámico Top 3 de películas destacadas por espectadores.
 * - RN-01: Control de restricciones etarias visuales.
 * - Paginación diferida: Muestra un lote inicial de películas y permite cargar más
 *   mediante el botón "Ver más películas".
 * - Reseteo total de filtros: Sincronización bidireccional mediante `ngModel`
 *   para garantizar que al presionar "Restablecer Filtros" se limpien todos los controles
 *   (Género, Formato, Edad e Idioma).
 */

import { Component, inject, signal, computed, OnInit, OnDestroy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { PeliculaService, PeliculaCompleta } from '../../core/services/pelicula.service';
import { FuncionRepository, FuncionItem } from '../../core/repositories/funcion.repository';
import { ListaEsperaRepository } from '../../core/repositories/lista-espera.repository';
import { InscripcionListaEspera } from '../../core/models/lista-espera.model';
import { AuthService } from '../../core/services/auth.service';
import { ResenaService } from '../../core/services/resena.service';
import { DuracionPipe } from '../../shared/pipes/duracion.pipe';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { PrecioArsPipe } from '../../shared/pipes/precio-ars.pipe';
import { RestrictEdadDirective } from '../../shared/directives/restrict-edad.directive';

@Component({
  selector: 'app-cartelera',
  standalone: true,
  imports: [CommonModule, FormsModule, DuracionPipe, HeaderComponent, PrecioArsPipe, RestrictEdadDirective],
  templateUrl: './cartelera.component.html',
  styleUrl: './cartelera.component.css',
})
export class CarteleraComponent implements OnInit, OnDestroy {
  readonly peliculaService = inject(PeliculaService);
  readonly authService = inject(AuthService);
  readonly resenaService = inject(ResenaService);
  private readonly funcionRepository = inject(FuncionRepository);
  private readonly listaEsperaRepo = inject(ListaEsperaRepository);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // RF-20 / RN-20: Turno activo en Lista de Espera con cuenta regresiva visible en Cartelera
  readonly turnoEsperaActivo = signal<InscripcionListaEspera | null>(null);
  readonly tiempoTurnoCartelera = signal<string>('15:00');
  private timerCarteleraRef: ReturnType<typeof setInterval> | null = null;

  constructor() {
    effect(() => {
      const usr = this.authService.usuario();
      if (usr) {
        this.verificarTurnoListaEspera(usr.id);
      } else {
        this.turnoEsperaActivo.set(null);
      }
    });
  }

  ngOnInit(): void {
    this.iniciarRelojTurnoCartelera();
    this.route.queryParams.subscribe(async (params) => {
      const peliculaId = params['peliculaId'] || params['pelicula'];
      const peliculaTitulo = params['peliculaTitulo'] || params['titulo'];
      const tab = params['tab'] || 'funciones';

      if (peliculaId || peliculaTitulo) {
        if (this.peliculaService.peliculas().length === 0) {
          await this.peliculaService.cargarPeliculas();
        }
        const pelis = this.peliculaService.peliculas();
        const encontrada = pelis.find((p) =>
          (peliculaId && p.id === peliculaId) ||
          (peliculaTitulo && p.titulo && p.titulo.toLowerCase().trim() === String(peliculaTitulo).toLowerCase().trim())
        );

        if (encontrada) {
          await this.abrirModalFunciones(encontrada, tab === 'resenas' ? 'resenas' : 'funciones');
        }
      }
    });
  }


  /**
   * Límite de películas visibles actualmente en la grilla para la paginación progresiva.
   * Inicia en 8 películas para mantener una grilla limpia de 2 filas de 4 columnas.
   */
  readonly limiteVisibles = signal<number>(8);

  /**
   * Cantidad incremental de películas a sumar al presionar "Ver más películas".
   */
  private readonly incrementoCarga = 4;

  /**
   * Películas que se mostrarán efectivamente en la grilla recortadas según el límite reactivo.
   */
  readonly peliculasMostradas = computed(() => {
    const filtradas = this.peliculaService.peliculasFiltradas();
    return filtradas.slice(0, this.limiteVisibles());
  });

  /**
   * Determina si aún existen más películas disponibles por cargar fuera del límite actual.
   */
  readonly tieneMasPeliculas = computed(() => {
    return this.limiteVisibles() < this.peliculaService.peliculasFiltradas().length;
  });

  /**
   * Getter reactivo para la consulta de búsqueda ingresada por el usuario.
   */
  get busquedaText(): string {
    return this.peliculaService.busquedaQuery();
  }

  /**
   * Setter reactivo que actualiza la signal de búsqueda en tiempo real y reinicia la paginación.
   */
  set busquedaText(val: string) {
    this.peliculaService.busquedaQuery.set(val);
    this.limiteVisibles.set(8);
  }

  /**
   * Incrementa el límite de películas visibles para cargar el siguiente lote en pantalla.
   */
  cargarMasPeliculas(): void {
    this.limiteVisibles.update((prev) => prev + this.incrementoCarga);
  }

  /**
   * Handlers directos para cambios de selectores con 2-way binding ngModel.
   */
  onCambiarGenero(val: string): void {
    this.peliculaService.filtroGenero.set(val || 'todos');
    this.limiteVisibles.set(8);
  }

  onCambiarFormato(val: string): void {
    this.peliculaService.filtroFormato.set(val || 'todos');
    this.limiteVisibles.set(8);
  }

  onCambiarClasificacion(val: string): void {
    this.peliculaService.filtroClasificacion.set(val || 'todos');
    this.limiteVisibles.set(8);
  }

  onCambiarIdioma(val: string): void {
    this.peliculaService.filtroIdioma.set(val || 'todos');
    this.limiteVisibles.set(8);
  }

  /**
   * Limpia todos los filtros activos devolviendo el catálogo a su estado completo inicial,
   * reseteando género, formato de proyección, clasificación etaria e idioma.
   */
  limpiarFiltros(): void {
    this.peliculaService.busquedaQuery.set('');
    this.peliculaService.filtroGenero.set('todos');
    this.peliculaService.filtroFormato.set('todos');
    this.peliculaService.filtroClasificacion.set('todos');
    this.peliculaService.filtroIdioma.set('todos');
    this.limiteVisibles.set(8);
  }

  // ESTADO Y MODAL DE FUNCIONES Y RESEÑAS
  modalFuncionesAbierto = signal<boolean>(false);
  peliculaSeleccionadaModal = signal<PeliculaCompleta | null>(null);
  funcionesPeliculaModal = signal<FuncionItem[]>([]);
  pestanaModal = signal<'funciones' | 'resenas'>('funciones');

  // Formulario interactivo de reseña
  nuevaCalificacion = signal<number>(5);
  calificacionHover = signal<number>(0);
  nuevoComentario = signal<string>('');
  mensajeResena = signal<{ tipo: 'exito' | 'error'; texto: string } | null>(null);
  guardandoResena = signal<boolean>(false);

  async abrirModalFunciones(peli: PeliculaCompleta, pestana: 'funciones' | 'resenas' = 'funciones'): Promise<void> {
    this.peliculaSeleccionadaModal.set(peli);
    this.pestanaModal.set(pestana);
    this.mensajeResena.set(null);

    // Cargar funciones
    const todas = await this.funcionRepository.obtenerFunciones();
    const filtradas = todas.filter(
      (f) =>
        (f.peliculaId && f.peliculaId === peli.id) ||
        (f.peliculaTitulo && peli.titulo && f.peliculaTitulo.toLowerCase().trim() === peli.titulo.toLowerCase().trim())
    );
    this.funcionesPeliculaModal.set(filtradas);

    // Cargar reseñas de la película
    await this.resenaService.cargarResenasDePelicula(peli.id, peli.titulo);

    // Si el usuario ya tenía una reseña, pre-cargar el formulario para que pueda editarla
    const propia = this.resenaService.resenaPropia();
    if (propia) {
      this.nuevaCalificacion.set(propia.calificacion);
      this.nuevoComentario.set(propia.comentario);
    } else {
      this.nuevaCalificacion.set(5);
      this.nuevoComentario.set('');
    }

    this.modalFuncionesAbierto.set(true);
  }

  abrirModalResenas(peli: PeliculaCompleta): void {
    this.abrirModalFunciones(peli, 'resenas');
  }

  cambiarPestanaModal(pestana: 'funciones' | 'resenas'): void {
    this.pestanaModal.set(pestana);
  }

  calcularHoraFin(fn: FuncionItem): string {
    const inicio = new Date(fn.fechaHora).getTime();
    if (isNaN(inicio)) return '';
    const duracion = Number(fn.duracionMinutos || this.peliculaSeleccionadaModal()?.duracionMinutos || 120);
    const fin = new Date(inicio + duracion * 60 * 1000);
    return fin.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  }

  setHoverCalificacion(n: number): void {
    this.calificacionHover.set(n);
  }

  setCalificacion(n: number): void {
    this.nuevaCalificacion.set(n);
  }

  async onPublicarResena(): Promise<void> {
    const peli = this.peliculaSeleccionadaModal();
    if (!peli) return;

    this.guardandoResena.set(true);
    this.mensajeResena.set(null);

    const res = await this.resenaService.publicarResena(
      peli.id,
      this.nuevaCalificacion(),
      this.nuevoComentario(),
      peli.titulo
    );

    this.guardandoResena.set(false);
    if (res.exito) {
      this.mensajeResena.set({ tipo: 'exito', texto: res.mensaje });
    } else {
      this.mensajeResena.set({ tipo: 'error', texto: res.mensaje });
    }
  }

  async onEliminarResena(resenaId: string): Promise<void> {
    const peli = this.peliculaSeleccionadaModal();
    if (!peli) return;

    await this.resenaService.eliminarResena(resenaId, peli.id, peli.titulo);
    this.nuevaCalificacion.set(5);
    this.nuevoComentario.set('');
    this.mensajeResena.set({
      tipo: 'exito',
      texto: 'Tu reseña fue eliminada con éxito.',
    });
  }

  cerrarModalFunciones(): void {
    this.modalFuncionesAbierto.set(false);
    this.mensajeResena.set(null);
  }

  seleccionarButacasParaFuncion(funcionId: string): void {
    this.modalFuncionesAbierto.set(false);
    this.router.navigate(['/comprar', funcionId]);
  }

  proponerPelicula(): void {
    if (this.authService.estaAutenticado()) {
      this.router.navigate(['/perfil'], { queryParams: { tab: 'propuestas' } });
    } else {
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl: '/perfil?tab=propuestas' } });
    }
  }

  ngOnDestroy(): void {
    if (this.timerCarteleraRef) {
      clearInterval(this.timerCarteleraRef);
      this.timerCarteleraRef = null;
    }
  }

  async verificarTurnoListaEspera(usuarioId: string): Promise<void> {
    const lista = await this.listaEsperaRepo.obtenerPorUsuario(usuarioId);
    const activo = lista.find(
      (i) => i.estado === 'notificado' && i.expiraEn && new Date(i.expiraEn).getTime() > Date.now()
    ) || null;
    this.turnoEsperaActivo.set(activo);
    this.actualizarTextoRelojCartelera();
  }

  private actualizarTextoRelojCartelera(): void {
    const t = this.turnoEsperaActivo();
    if (!t?.expiraEn) return;
    const seg = Math.max(0, Math.floor((new Date(t.expiraEn).getTime() - Date.now()) / 1000));
    const m = String(Math.floor(seg / 60)).padStart(2, '0');
    const s = String(seg % 60).padStart(2, '0');
    this.tiempoTurnoCartelera.set(`${m}:${s}`);
  }

  private iniciarRelojTurnoCartelera(): void {
    if (this.timerCarteleraRef) clearInterval(this.timerCarteleraRef);
    this.timerCarteleraRef = setInterval(async () => {
      const t = this.turnoEsperaActivo();
      if (!t?.expiraEn) return;
      const seg = Math.floor((new Date(t.expiraEn).getTime() - Date.now()) / 1000);
      if (seg <= 0) {
        this.turnoEsperaActivo.set(null);
        const usr = this.authService.usuario();
        if (usr) await this.verificarTurnoListaEspera(usr.id);
        return;
      }
      this.actualizarTextoRelojCartelera();
    }, 1000);
  }

  irAComprarTurnoEspera(funcionId: string): void {
    this.router.navigate(['/comprar', funcionId]);
  }
}
