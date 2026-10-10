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

import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PeliculaService, PeliculaCompleta } from '../../core/services/pelicula.service';
import { FuncionRepository, FuncionItem } from '../../core/repositories/funcion.repository';
import { AuthService } from '../../core/services/auth.service';
import { DuracionPipe } from '../../shared/pipes/duracion.pipe';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { PrecioArsPipe } from '../../shared/pipes/precio-ars.pipe';

@Component({
  selector: 'app-cartelera',
  standalone: true,
  imports: [CommonModule, FormsModule, DuracionPipe, HeaderComponent, PrecioArsPipe],
  templateUrl: './cartelera.component.html',
  styleUrl: './cartelera.component.css',
})
export class CarteleraComponent {
  readonly peliculaService = inject(PeliculaService);
  readonly authService = inject(AuthService);
  private readonly funcionRepository = inject(FuncionRepository);
  private readonly router = inject(Router);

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

  // ESTADO Y MODAL DE FUNCIONES PROGRAMADAS (IMAGEN 1)
  modalFuncionesAbierto = signal<boolean>(false);
  peliculaSeleccionadaModal = signal<PeliculaCompleta | null>(null);
  funcionesPeliculaModal = signal<FuncionItem[]>([]);

  async abrirModalFunciones(peli: PeliculaCompleta): Promise<void> {
    this.peliculaSeleccionadaModal.set(peli);

    const todas = await this.funcionRepository.obtenerFunciones();
    const filtradas = todas.filter(
      (f) =>
        (f.peliculaId && f.peliculaId === peli.id) ||
        (f.peliculaTitulo && peli.titulo && f.peliculaTitulo.toLowerCase().trim() === peli.titulo.toLowerCase().trim())
    );

    this.funcionesPeliculaModal.set(filtradas);
    this.modalFuncionesAbierto.set(true);
  }

  cerrarModalFunciones(): void {
    this.modalFuncionesAbierto.set(false);
  }

  seleccionarButacasParaFuncion(funcionId: string): void {
    this.modalFuncionesAbierto.set(false);
    this.router.navigate(['/comprar', funcionId]);
  }
}
