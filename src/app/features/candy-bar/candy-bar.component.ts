/**
 * ============================================================================
 * Componente Módulo Candy Bar (CandyBarComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Renderizar la tienda y catálogo interactivo de confitería, alimentos y combos gastronómicos
 * (RF-08), integrando la gestión del carrito de compras y la acumulación de puntos de fidelidad
 * (RN-08: 1 punto por cada $1 ARS abonado).
 *
 * Requisitos y Reglas de Negocio Implementadas:
 * - RF-08: Expendio coordinado de artículos de confitería (Candy Bar).
 * - RN-08: Programa de Fidelización - Acreditación transparente de puntos de fidelidad.
 * - Navegación pública deslogueada: Header con accesos públicos a "Cartelera" y "Candy Bar".
 * - Carga en tiempo real: Invoca `cargarProductos()` en `ngOnInit()` para asegurar que se
 *   obtengan los productos más recientes cargados en Supabase.
 *
 * Características Técnicas:
 * - Standalone Component de Angular.
 * - Inyección reactiva de `CandyService` y `PrecioArsPipe`.
 */

import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CandyService, CandyItem } from '../../core/services/candy.service';
import { PrecioArsPipe } from '../../shared/pipes/precio-ars.pipe';
import { HeaderComponent } from '../../shared/components/header/header.component';

@Component({
  selector: 'app-candy-bar',
  standalone: true,
  imports: [CommonModule, RouterLink, PrecioArsPipe, HeaderComponent],
  templateUrl: './candy-bar.component.html',
  styleUrl: './candy-bar.component.css',
})
export class CandyBarComponent implements OnInit {
  /**
   * Servicio inyectado de Candy Bar.
   */
  readonly candyService = inject(CandyService);

  /**
   * Límite de productos visibles en la grilla para paginación progresiva.
   */
  readonly limiteVisibles = signal<number>(6);

  /**
   * Cantidad incremental a sumar al presionar "Ver más productos".
   */
  private readonly incrementoCarga = 6;

  /**
   * Productos visibles recortados según el límite reactivo.
   */
  readonly productosMostrados = computed(() => {
    return this.candyService.productosFiltrados().slice(0, this.limiteVisibles());
  });

  /**
   * Determina si existen más productos fuera del límite visible.
   */
  readonly tieneMasProductos = computed(() => {
    return this.limiteVisibles() < this.candyService.productosFiltrados().length;
  });

  /**
   * Hook de inicialización del componente.
   */
  ngOnInit(): void {
    this.candyService.cargarProductos();
  }

  /**
   * Incrementar el límite de productos visibles.
   */
  cargarMasProductos(): void {
    this.limiteVisibles.update((prev) => prev + this.incrementoCarga);
  }

  /**
   * Cambia la categoría de productos visible y reinicia el límite de paginación.
   */
  onSeleccionarCategoria(cat: string): void {
    this.candyService.categoriaSeleccionada.set(cat);
    this.limiteVisibles.set(6);
  }

  /**
   * Agrega una unidad de un producto al carrito de confitería.
   */
  onAgregar(item: CandyItem): void {
    this.candyService.agregarAlCarrito(item, 1);
  }

  /**
   * Decrementa una unidad de un producto en el carrito.
   */
  onDecrementar(productoId: string): void {
    this.candyService.decrementarDelCarrito(productoId);
  }

  /**
   * Elimina un producto por completo del carrito.
   */
  onEliminar(productoId: string): void {
    this.candyService.eliminarDelCarrito(productoId);
  }

  /**
   * Obtiene la cantidad de un determinado producto añadida en el carrito.
   */
  obtenerCantidadEnCarrito(productoId: string): number {
    const item = this.candyService
      .carrito()
      .find((i) => i.producto.id === productoId);
    return item ? item.cantidad : 0;
  }
}
