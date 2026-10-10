/**
 * ============================================================================
 * Componente de Selección de Butacas y Compra (ComprarComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Módulo de reserva interactiva de asientos para funciones de cine (Paso 1 del Checkout):
 * 1. Selección de butacas con grilla geométrica de 20 filas (A a T según RN-02).
 * 2. Filas accesibles J y K (RN-03).
 * 3. Filas VIP R, S y T con recargo de $3.000 ARS (RN-04).
 * 4. Resumen en tiempo real del subtotal y butacas seleccionadas.
 * 5. Transición fluida al Paso 2 (Candy Bar).
 */

import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { PeliculaService, PeliculaCompleta } from '../../core/services/pelicula.service';
import { FuncionRepository, FuncionItem } from '../../core/repositories/funcion.repository';
import { AuthService } from '../../core/services/auth.service';
import { CandyService } from '../../core/services/candy.service';
import { CompraService } from '../../core/services/compra.service';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { PrecioArsPipe } from '../../shared/pipes/precio-ars.pipe';

export interface SeatItem {
  id: string;
  fila: string;
  numero: number;
  codigo: string; // Ej. "A1", "J10", "R15"
  bloque: 'izquierdo' | 'central' | 'derecho';
  tipo: 'estandar' | 'accesible' | 'vip';
  precio: number;
  estado: 'libre' | 'ocupada' | 'seleccionada';
}

export interface FilaAsientos {
  letra: string;
  bloqueIzquierdo: SeatItem[];
  bloqueCentral: SeatItem[];
  bloqueDerecho: SeatItem[];
}

@Component({
  selector: 'app-comprar',
  standalone: true,
  imports: [CommonModule, HeaderComponent, PrecioArsPipe],
  templateUrl: './comprar.component.html',
  styleUrl: './comprar.component.css',
})
export class ComprarComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly peliculaService = inject(PeliculaService);
  private readonly funcionRepository = inject(FuncionRepository);
  readonly authService = inject(AuthService);
  readonly candyService = inject(CandyService);
  readonly compraService = inject(CompraService);

  // ID de función activa
  funcionId = signal<string>('');

  // Película y Función cargadas
  pelicula = signal<PeliculaCompleta | null>(null);
  funcion = signal<FuncionItem | null>(null);

  // Precio base de la entrada
  precioBase = signal<number>(9500);

  // Mapa de filas y asientos
  filas = signal<FilaAsientos[]>([]);

  // Asientos seleccionados reactivos
  asientosSeleccionados = computed(() => {
    const list: SeatItem[] = [];
    for (const fila of this.filas()) {
      for (const seat of [...fila.bloqueIzquierdo, ...fila.bloqueCentral, ...fila.bloqueDerecho]) {
        if (seat.estado === 'seleccionada') {
          list.push(seat);
        }
      }
    }
    return list;
  });

  // Total acumulado por butacas seleccionadas
  totalButacasArs = computed(() => {
    return this.asientosSeleccionados().reduce((sum, s) => sum + s.precio, 0);
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('funcionId');
    if (idParam) {
      this.funcionId.set(idParam);
    }
    this.cargarDatosFuncion();
  }

  async cargarDatosFuncion(): Promise<void> {
    const targetFnId = this.funcionId() || 'fn-demo';
    await this.compraService.iniciarSeleccionFuncion(targetFnId);

    const fnEncontrada = this.compraService.funcionActiva();
    const peliEncontrada = this.compraService.peliculaActiva();

    if (fnEncontrada) {
      this.funcion.set(fnEncontrada);
      this.precioBase.set(fnEncontrada.precioBase || 9500);
      if (peliEncontrada) {
        this.pelicula.set(peliEncontrada);
      }
    } else {
      // Fallback demo si se entra directamente por la URL sin ID en DB
      const pelis = this.peliculaService.peliculas();
      const peliDemo = pelis.length > 0 ? pelis[0] : null;
      this.pelicula.set(peliDemo);

      const fnDemoItem: FuncionItem = {
        id: targetFnId,
        peliculaId: peliDemo?.id || 'peli-demo',
        peliculaTitulo: peliDemo?.titulo || 'Spider-Man: Beyond the Spider-Verse',
        salaId: 'sala-3',
        salaNombre: 'Sala 3 - 4D E-Motion Sensations',
        fechaHora: new Date().toISOString(),
        formato: '4D',
        idioma: 'castellano',
        precioBase: 9500,
      };
      this.funcion.set(fnDemoItem);
      this.precioBase.set(9500);
      this.compraService.funcionActiva.set(fnDemoItem);
    }

    // Consultar butacas ya reservadas en la DB para esta función específica
    const reservadas = await this.compraService.obtenerButacasReservadas(targetFnId);
    this.generarMapaButacas(new Set(reservadas));
  }

  /**
   * Genera el mapa geométrico de 20 filas (A a T según RN-02) integrando butacas reservadas en DB.
   */
  generarMapaButacas(ocupadasSet: Set<string>): void {
    const letrasFilas = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'];
    const pBase = this.precioBase();
    const mapaFilas: FilaAsientos[] = [];

    for (const letra of letrasFilas) {
      let tipo: 'estandar' | 'accesible' | 'vip' = 'estandar';
      let precioFila = pBase;

      if (letra === 'J' || letra === 'K') {
        tipo = 'accesible'; // RN-03: Filas J y K Accesibles
      } else if (letra === 'R' || letra === 'S' || letra === 'T') {
        tipo = 'vip'; // RN-04: Filas R, S, T VIP con recargo
        precioFila = pBase + 3000;
      }

      const blqIzquierdo: SeatItem[] = [];
      const blqCentral: SeatItem[] = [];
      const blqDerecho: SeatItem[] = [];

      if (letra === 'J' || letra === 'K') {
        // Filas Accesibles J y K tienen formato especial con espacios amplios
        for (let i = 1; i <= 2; i++) {
          const cod = `${letra}${i}`;
          blqIzquierdo.push({
            id: cod,
            fila: letra,
            numero: i,
            codigo: cod,
            bloque: 'izquierdo',
            tipo,
            precio: precioFila,
            estado: ocupadasSet.has(cod) ? 'ocupada' : 'libre',
          });
        }
        for (let i = 3; i <= 14; i++) {
          const cod = `${letra}${i}`;
          blqCentral.push({
            id: cod,
            fila: letra,
            numero: i,
            codigo: cod,
            bloque: 'central',
            tipo,
            precio: precioFila,
            estado: ocupadasSet.has(cod) ? 'ocupada' : 'libre',
          });
        }
      } else {
        // Filas Regulares (A-I, L-T): Bloque Izq (1-4), Bloque Central (5-24), Bloque Der (25-28)
        for (let i = 1; i <= 4; i++) {
          const cod = `${letra}${i}`;
          blqIzquierdo.push({
            id: cod,
            fila: letra,
            numero: i,
            codigo: cod,
            bloque: 'izquierdo',
            tipo,
            precio: precioFila,
            estado: ocupadasSet.has(cod) ? 'ocupada' : 'libre',
          });
        }
        for (let i = 5; i <= 24; i++) {
          const cod = `${letra}${i}`;
          blqCentral.push({
            id: cod,
            fila: letra,
            numero: i,
            codigo: cod,
            bloque: 'central',
            tipo,
            precio: precioFila,
            estado: ocupadasSet.has(cod) ? 'ocupada' : 'libre',
          });
        }
        for (let i = 25; i <= 28; i++) {
          const cod = `${letra}${i}`;
          blqDerecho.push({
            id: cod,
            fila: letra,
            numero: i,
            codigo: cod,
            bloque: 'derecho',
            tipo,
            precio: precioFila,
            estado: ocupadasSet.has(cod) ? 'ocupada' : 'libre',
          });
        }
      }

      mapaFilas.push({
        letra,
        bloqueIzquierdo: blqIzquierdo,
        bloqueCentral: blqCentral,
        bloqueDerecho: blqDerecho,
      });
    }

    this.filas.set(mapaFilas);
  }

  /**
   * Conmuta la selección de una butaca en la grilla.
   */
  toggleButaca(seat: SeatItem): void {
    if (seat.estado === 'ocupada') return;

    const nuevoEstado = seat.estado === 'seleccionada' ? 'libre' : 'seleccionada';

    this.filas.update((actuales) =>
      actuales.map((fila) => {
        if (fila.letra !== seat.fila) return fila;
        return {
          ...fila,
          bloqueIzquierdo: fila.bloqueIzquierdo.map((s) => (s.id === seat.id ? { ...s, estado: nuevoEstado } : s)),
          bloqueCentral: fila.bloqueCentral.map((s) => (s.id === seat.id ? { ...s, estado: nuevoEstado } : s)),
          bloqueDerecho: fila.bloqueDerecho.map((s) => (s.id === seat.id ? { ...s, estado: nuevoEstado } : s)),
        };
      })
    );
  }

  /**
   * Transición al Paso 2: Candy Bar
   */
  continuarAlCandyBar(): void {
    const seleccionadas = this.asientosSeleccionados();
    if (seleccionadas.length === 0) return;

    this.compraService.setButacasSeleccionadas(
      seleccionadas.map((s) => ({
        id: s.id,
        codigo: s.codigo,
        fila: s.fila,
        numero: s.numero,
        tipo: s.tipo,
        precio: s.precio,
      }))
    );

    this.router.navigate(['/candy-bar']);
  }

  volverACartelera(): void {
    this.router.navigate(['/cartelera']);
  }
}

