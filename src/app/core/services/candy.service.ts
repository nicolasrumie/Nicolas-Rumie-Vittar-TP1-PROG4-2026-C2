/**
 * ============================================================================
 * Servicio de Candy Bar (CandyService) - Capa de Servicio MVC
 * ============================================================================
 *
 * Propósito:
 * Administrar el carrito de compras de confitería, el cálculo de totales en ARS y la
 * acumulación de puntos de fidelidad (RN-08), consumiendo los datos provenientes de
 * `CandyRepository` sin realizar consultas directas a la DB.
 *
 * Arquitectura MVC:
 * - Capa de Servicio / Controlador Dominio.
 * - Consume `CandyRepository` (Data Access Layer).
 * - Expone Angular Signals al componente visual CandyBarComponent.
 */

import { Injectable, signal, computed } from '@angular/core';
import { CandyRepository } from '../repositories/candy.repository';

export interface CandyItem {
  id: string;
  nombre: string;
  descripcion: string;
  precioArs: number;
  imagenUrl: string;
  categoria: 'combos' | 'pochoclos' | 'bebidas' | 'golosinas';
  puntosOtorgados: number; // RN-08 (1 punto por cada $1 ARS)
  disponible: boolean;
}

export interface CarritoItem {
  producto: CandyItem;
  cantidad: number;
}

@Injectable({
  providedIn: 'root',
})
export class CandyService {
  /**
   * Signal interna con el catálogo de productos de confitería.
   */
  private readonly _productos = signal<CandyItem[]>([]);

  /**
   * Categoría de filtro activa seleccionada por el usuario.
   */
  readonly categoriaSeleccionada = signal<string>('todos');

  /**
   * Carrito de compras reactivo de confitería.
   */
  readonly carrito = signal<CarritoItem[]>([]);

  /**
   * Estado de carga de productos.
   */
  readonly cargando = signal<boolean>(false);

  constructor(private candyRepository: CandyRepository) {
    this.cargarProductos();
  }

  /**
   * Listado de productos filtrados reactivamente por categoría.
   */
  readonly productosFiltrados = computed(() => {
    const todos = this._productos();
    const cat = this.categoriaSeleccionada();

    if (cat === 'todos') {
      return todos;
    }
    return todos.filter((p) => p.categoria.toLowerCase() === cat.toLowerCase());
  });

  /**
   * Cálculo reactivo del monto total en ARS del carrito.
   */
  readonly totalCarritoArs = computed(() => {
    return this.carrito().reduce(
      (sum, item) => sum + item.producto.precioArs * item.cantidad,
      0
    );
  });

  /**
   * Cálculo reactivo del total de puntos acumulados (RN-08: 1 punto por cada $1 ARS).
   */
  readonly totalPuntosAcumulados = computed(() => {
    return this.carrito().reduce(
      (sum, item) => sum + item.producto.puntosOtorgados * item.cantidad,
      0
    );
  });

  /**
   * Cantidad total de unidades en el carrito.
   */
  readonly totalUnidadesCarrito = computed(() => {
    return this.carrito().reduce((sum, item) => sum + item.cantidad, 0);
  });

  /**
   * Invoca a `CandyRepository` para cargar los productos desde la base de datos.
   * Cumple con el patrón MVC sin consultas directas a la DB en esta función.
   */
  async cargarProductos(): Promise<void> {
    this.cargando.set(true);

    try {
      const productos = await this.candyRepository.obtenerTodos();
      this._productos.set(productos);
    } catch (e) {
      console.error('CandyService: Error al invocar al repositorio:', e);
      this._productos.set([]);
    } finally {
      this.cargando.set(false);
    }
  }

  /**
   * Agrega o incrementa la cantidad de un producto en el carrito.
   */
  agregarAlCarrito(producto: CandyItem, cantidad: number = 1): void {
    if (cantidad <= 0) return;

    this.carrito.update((actuales) => {
      const index = actuales.findIndex((i) => i.producto.id === producto.id);
      if (index >= 0) {
        const copia = [...actuales];
        copia[index] = {
          ...copia[index],
          cantidad: copia[index].cantidad + cantidad,
        };
        return copia;
      }
      return [...actuales, { producto, cantidad }];
    });
  }

  /**
   * Decrementa la cantidad de un producto en el carrito.
   */
  decrementarDelCarrito(productoId: string): void {
    this.carrito.update((actuales) => {
      const index = actuales.findIndex((i) => i.producto.id === productoId);
      if (index >= 0) {
        const item = actuales[index];
        if (item.cantidad > 1) {
          const copia = [...actuales];
          copia[index] = { ...item, cantidad: item.cantidad - 1 };
          return copia;
        } else {
          return actuales.filter((i) => i.producto.id !== productoId);
        }
      }
      return actuales;
    });
  }

  /**
   * Elimina un producto por completo del carrito.
   */
  eliminarDelCarrito(productoId: string): void {
    this.carrito.update((actuales) =>
      actuales.filter((i) => i.producto.id !== productoId)
    );
  }

  /**
   * Vacía el carrito de compras.
   */
  vaciarCarrito(): void {
    this.carrito.set([]);
  }

  /**
   * Crea un nuevo producto de confitería y recarga la lista.
   */
  async crearProducto(item: Partial<CandyItem>): Promise<{ exito: boolean; mensaje?: string }> {
    const res = await this.candyRepository.crear(item);
    if (res.exito) {
      await this.cargarProductos();
      return { exito: true };
    }

    const nuevoProd: CandyItem = {
      id: crypto.randomUUID(),
      nombre: item.nombre || 'Nuevo Producto Candy',
      descripcion: item.descripcion || '',
      precioArs: Number(item.precioArs || 1500),
      imagenUrl: item.imagenUrl || 'https://images.unsplash.com/photo-1585647347483-22b66260dfff?q=80&w=800',
      categoria: item.categoria || 'combos',
      puntosOtorgados: Number(item.precioArs || 1500),
      disponible: item.disponible ?? true,
    };

    this._productos.update((lista) => [nuevoProd, ...lista]);
    return { exito: true, mensaje: 'Producto creado en memoria (Ejecutá politicas_rls.sql en Supabase para persistir en la nube).' };
  }

  /**
   * Actualiza un producto existente en Supabase DB con fallback reactivo en memoria.
   */
  async actualizarProducto(id: string, item: Partial<CandyItem>): Promise<{ exito: boolean; mensaje?: string }> {
    const res = await this.candyRepository.actualizar(id, item);
    if (res.exito) {
      await this.cargarProductos();
      return { exito: true };
    }

    this._productos.update((lista) =>
      lista.map((p) => (p.id === id ? { ...p, ...item } : p))
    );
    return { exito: true, mensaje: 'Producto actualizado en memoria.' };
  }

  /**
   * Elimina un producto de confitería de Supabase DB con fallback reactivo en memoria.
   */
  async eliminarProducto(id: string): Promise<{ exito: boolean; mensaje?: string }> {
    const res = await this.candyRepository.eliminar(id);
    if (res.exito) {
      await this.cargarProductos();
      return { exito: true };
    }

    this._productos.update((lista) => lista.filter((p) => p.id !== id));
    return { exito: true, mensaje: 'Producto eliminado de la vista.' };
  }
}



