/**
 * ============================================================================
 * Servicio de Candy Bar (CandyService) - Capa de Servicio MVC
 * ============================================================================
 *
 * Propósito:
 * Administrar el catálogo de confitería, el carrito de compras y el programa
 * de canje de puntos por catálogo oficial (RN-08 Corregido).
 *
 * RN-08 (Fidelización por Catálogo Configurable):
 * Los puntos NO se usan como moneda ni como descuento monetario plano.
 * El cliente puede canjear productos específicos del catálogo por su costo en puntos,
 * ingresando al pedido con precio $0 ARS.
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
  puntosOtorgados: number; // RN-08 (1 punto por cada $1 ARS abonado con dinero real)
  puntosCanje: number; // RN-08 (Costo en puntos para canjear este ítem del catálogo)
  disponible: boolean;
}

export interface CarritoItem {
  producto: CandyItem;
  cantidad: number;
  esCanjePuntos?: boolean; // True si el ítem es canjeado por puntos ($0 ARS)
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
   * Carrito de compras reactivo de confitería (compras en $ y canjes por puntos).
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
   * Cálculo reactivo del monto total en ARS del carrito (solo ítems pagados con dinero).
   */
  readonly totalCarritoArs = computed(() => {
    return this.carrito().reduce((sum, item) => {
      if (item.esCanjePuntos) return sum; // Los canjes por catálogo son $0 ARS
      return sum + item.producto.precioArs * item.cantidad;
    }, 0);
  });

  /**
   * Cálculo reactivo de puntos necesarios para los ítems canjeados por catálogo (RN-08).
   */
  readonly totalPuntosCanjeRequeridos = computed(() => {
    return this.carrito().reduce((sum, item) => {
      if (!item.esCanjePuntos) return sum;
      const costoPuntos = item.producto.puntosCanje || Math.round(item.producto.precioArs * 0.8);
      return sum + costoPuntos * item.cantidad;
    }, 0);
  });

  /**
   * Cálculo reactivo del total de puntos acumulados por compra en dinero real (RN-08: 1 punto por cada $1 ARS).
   */
  readonly totalPuntosAcumulados = computed(() => {
    return this.carrito().reduce((sum, item) => {
      if (item.esCanjePuntos) return sum; // No acumula puntos sobre ítems bonificados por puntos
      return sum + item.producto.puntosOtorgados * item.cantidad;
    }, 0);
  });

  /**
   * Cantidad total de unidades en el carrito.
   */
  readonly totalUnidadesCarrito = computed(() => {
    return this.carrito().reduce((sum, item) => sum + item.cantidad, 0);
  });

  /**
   * Cantidad de ítems canjeados por puntos en el carrito.
   */
  readonly totalItemsCanjeados = computed(() => {
    return this.carrito().filter((i) => i.esCanjePuntos).reduce((sum, item) => sum + item.cantidad, 0);
  });

  /**
   * Invoca a `CandyRepository` para cargar los productos desde la base de datos.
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
   * Agrega o incrementa la cantidad de un producto en el carrito (sea compra normal o canje de puntos).
   */
  agregarAlCarrito(producto: CandyItem, cantidad: number = 1, esCanjePuntos: boolean = false): void {
    if (cantidad <= 0) return;

    this.carrito.update((actuales) => {
      const index = actuales.findIndex(
        (i) => i.producto.id === producto.id && Boolean(i.esCanjePuntos) === Boolean(esCanjePuntos)
      );
      if (index >= 0) {
        const copia = [...actuales];
        copia[index] = {
          ...copia[index],
          cantidad: copia[index].cantidad + cantidad,
        };
        return copia;
      }
      return [...actuales, { producto, cantidad, esCanjePuntos }];
    });
  }

  /**
   * Decrementa la cantidad de un producto en el carrito.
   */
  decrementarDelCarrito(productoId: string, esCanjePuntos: boolean = false): void {
    this.carrito.update((actuales) => {
      const index = actuales.findIndex(
        (i) => i.producto.id === productoId && Boolean(i.esCanjePuntos) === Boolean(esCanjePuntos)
      );
      if (index >= 0) {
        const item = actuales[index];
        if (item.cantidad > 1) {
          const copia = [...actuales];
          copia[index] = { ...item, cantidad: item.cantidad - 1 };
          return copia;
        } else {
          return actuales.filter(
            (i) => !(i.producto.id === productoId && Boolean(i.esCanjePuntos) === Boolean(esCanjePuntos))
          );
        }
      }
      return actuales;
    });
  }

  /**
   * Elimina un producto por completo del carrito (especificando si era canje o compra).
   */
  eliminarDelCarrito(productoId: string, esCanjePuntos: boolean = false): void {
    this.carrito.update((actuales) =>
      actuales.filter(
        (i) => !(i.producto.id === productoId && Boolean(i.esCanjePuntos) === Boolean(esCanjePuntos))
      )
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

    const precio = Number(item.precioArs || 1500);
    const nuevoProd: CandyItem = {
      id: crypto.randomUUID(),
      nombre: item.nombre || 'Nuevo Producto Candy',
      descripcion: item.descripcion || '',
      precioArs: precio,
      imagenUrl: item.imagenUrl || 'https://images.unsplash.com/photo-1585647347483-22b66260dfff?q=80&w=800',
      categoria: item.categoria || 'combos',
      puntosOtorgados: precio,
      puntosCanje: Number(item.puntosCanje || Math.round(precio * 0.8)),
      disponible: item.disponible ?? true,
    };

    this._productos.update((lista) => [nuevoProd, ...lista]);
    return { exito: true, mensaje: 'Producto creado en memoria.' };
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
