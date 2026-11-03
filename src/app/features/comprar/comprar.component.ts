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

import { Component, inject, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { PeliculaService, PeliculaCompleta } from '../../core/services/pelicula.service';
import { FuncionRepository, FuncionItem } from '../../core/repositories/funcion.repository';
import { AuthService } from '../../core/services/auth.service';
import { CandyService } from '../../core/services/candy.service';
import { CompraService } from '../../core/services/compra.service';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { PrecioArsPipe } from '../../shared/pipes/precio-ars.pipe';
import { HighlightButacaDirective } from '../../shared/directives/highlight-butaca.directive';
import { RestrictEdadDirective } from '../../shared/directives/restrict-edad.directive';
import { validarContiguidadFila } from '../../shared/validators/butaca-aislada.validator';
import { EstadoButaca } from '../../core/models/database.types';

export interface SeatItem {
  id: string;
  fila: string;
  numero: number;
  codigo: string; // Ej. "A1", "J10", "R15"
  bloque: 'izquierdo' | 'central' | 'derecho';
  tipo: 'estandar' | 'accesible' | 'vip';
  precio: number;
  estado: EstadoButaca;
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
  imports: [CommonModule, HeaderComponent, PrecioArsPipe, HighlightButacaDirective, RestrictEdadDirective],
  templateUrl: './comprar.component.html',
  styleUrl: './comprar.component.css',
})
export class ComprarComponent implements OnInit, OnDestroy {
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

  // Preventa y tarifa diferencial (RN-10)
  esPreventaVigente = signal<boolean>(false);
  ahorroPreventa = signal<number>(0);
  precioRegularSinDescuento = signal<number>(9500);

  // Mapa geométrico base
  readonly mapaBase = signal<FilaAsientos[]>([]);
  readonly butacasOcupadasDB = signal<Set<string>>(new Set());
  readonly asientosSeleccionadosCodigos = signal<Set<string>>(new Set());

  // Mapa reactivo derivado puro: sincroniza en vivo estados 'libre', 'seleccionada', 'bloqueada_temporal' y 'ocupada'
  readonly filas = computed<FilaAsientos[]>(() => {
    const base = this.mapaBase();
    if (base.length === 0) return [];

    const ocupadasDB = this.butacasOcupadasDB();
    const seleccionadas = this.asientosSeleccionadosCodigos();
    const bloqueadasOtros = this.compraService.butacasBloqueadasPorOtros();
    const ocupadasRealtime = this.compraService.butacasOcupadasRealtime();

    const resolverEstado = (cod: string): EstadoButaca => {
      if (ocupadasDB.has(cod) || ocupadasRealtime.has(cod)) {
        return 'ocupada';
      }
      if (seleccionadas.has(cod)) {
        return 'seleccionada';
      }
      if (bloqueadasOtros.has(cod)) {
        return 'bloqueada_temporal';
      }
      return 'libre';
    };

    return base.map((fila) => ({
      ...fila,
      bloqueIzquierdo: fila.bloqueIzquierdo.map((s) => ({ ...s, estado: resolverEstado(s.codigo) })),
      bloqueCentral: fila.bloqueCentral.map((s) => ({ ...s, estado: resolverEstado(s.codigo) })),
      bloqueDerecho: fila.bloqueDerecho.map((s) => ({ ...s, estado: resolverEstado(s.codigo) })),
    }));
  });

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

  // Mensaje reactivo de error por butaca aislada (RN-06)
  errorAisladaMensaje = signal<string | null>(null);

  // Verificación reactiva si el usuario es menor para la calificación oficial (RN-01)
  esMenorParaPelicula = computed(() => {
    const peli = this.pelicula();
    const usr = this.authService.usuario();
    if (!peli || !usr?.fechaNacimiento || peli.clasificacionEtaria === 'ATP') return false;

    const nac = new Date(usr.fechaNacimiento);
    const hoy = new Date();
    let edad = hoy.getFullYear() - nac.getFullYear();
    const m = hoy.getMonth() - nac.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;

    const minima = peli.clasificacionEtaria === '+18' ? 18 : peli.clasificacionEtaria === '+16' ? 16 : 13;
    return edad < minima;
  });

  // Bandera para diferenciar navegación al paso 2 (Candy Bar) de abandono de la sala
  private avanzandoACandyBar = false;

  private readonly onBeforeUnload = () => {
    if (!this.avanzandoACandyBar) {
      this.compraService.liberarSeleccionYDesconectar();
    }
  };

  async ngOnInit(): Promise<void> {
    const idParam = this.route.snapshot.paramMap.get('funcionId');
    if (idParam) {
      this.funcionId.set(idParam);
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', this.onBeforeUnload);
    }

    await this.cargarDatosFuncion();
    // Conectar al canal Realtime de Supabase (Presence + Broadcast + DB Changes)
    await this.compraService.conectarRealtimeSala(this.funcionId() || 'fn-demo');
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('beforeunload', this.onBeforeUnload);
    }

    // Si sale de la pestaña de selección de butacas sin avanzar al Candy Bar:
    // Deseleccionar y liberar de inmediato las butacas en tiempo real para todos los clientes
    if (!this.avanzandoACandyBar) {
      this.asientosSeleccionadosCodigos.set(new Set());
      this.compraService.liberarSeleccionYDesconectar();
    }
  }

  async cargarDatosFuncion(): Promise<void> {
    const targetFnId = this.funcionId() || 'fn-demo';

    // Si el usuario cambió de película o función, limpiar la selección previa
    const fnActiva = this.compraService.funcionActiva();
    if (fnActiva && fnActiva.id !== targetFnId) {
      await this.compraService.liberarSeleccionYDesconectar();
      this.asientosSeleccionadosCodigos.set(new Set());
    }

    await this.compraService.iniciarSeleccionFuncion(targetFnId);

    const fnEncontrada = this.compraService.funcionActiva();
    const peliEncontrada = this.compraService.peliculaActiva();

    if (fnEncontrada) {
      this.funcion.set(fnEncontrada);
      if (peliEncontrada) {
        this.pelicula.set(peliEncontrada);
      }

      const peli = peliEncontrada || this.pelicula();
      let pBase = fnEncontrada.precioBase || 9500;
      this.precioRegularSinDescuento.set(pBase);

      // Evaluación estricta de Preventa Real (RN-10)
      if (peli?.esPreventa) {
        const ahora = new Date();
        const fechaEstreno = peli.fechaEstreno ? new Date(peli.fechaEstreno) : null;
        if (!fechaEstreno || ahora < fechaEstreno) {
          this.esPreventaVigente.set(true);
          // Si tiene un precio_preventa menor al precio base, aplica ese; de lo contrario aplica 30% de descuento (RN-10)
          let tarifaFinal = pBase;
          if (peli.precioPreventa && peli.precioPreventa > 0 && peli.precioPreventa < pBase) {
            tarifaFinal = peli.precioPreventa;
          } else {
            tarifaFinal = Math.round((pBase * 0.7) / 100) * 100;
          }
          this.ahorroPreventa.set(pBase - tarifaFinal);
          pBase = tarifaFinal;
        } else {
          this.esPreventaVigente.set(false);
          this.ahorroPreventa.set(0);
        }
      } else {
        this.esPreventaVigente.set(false);
        this.ahorroPreventa.set(0);
      }

      this.precioBase.set(pBase);
    } else {
      // Fallback demo si se entra directamente por la URL sin ID en DB
      const pelis = this.peliculaService.peliculas();
      const peliDemo = pelis.length > 0 ? pelis[0] : null;
      this.pelicula.set(peliDemo);

      let pBaseDemo = 9500;
      this.precioRegularSinDescuento.set(pBaseDemo);

      if (peliDemo?.esPreventa) {
        this.esPreventaVigente.set(true);
        let tarifaFinalDemo = pBaseDemo;
        if (peliDemo.precioPreventa && peliDemo.precioPreventa > 0 && peliDemo.precioPreventa < pBaseDemo) {
          tarifaFinalDemo = peliDemo.precioPreventa;
        } else {
          tarifaFinalDemo = Math.round((pBaseDemo * 0.7) / 100) * 100;
        }
        this.ahorroPreventa.set(pBaseDemo - tarifaFinalDemo);
        pBaseDemo = tarifaFinalDemo;
      } else {
        this.esPreventaVigente.set(false);
        this.ahorroPreventa.set(0);
      }

      const fnDemoItem: FuncionItem = {
        id: targetFnId,
        peliculaId: peliDemo?.id || 'peli-demo',
        peliculaTitulo: peliDemo?.titulo || 'Spider-Man: Beyond the Spider-Verse',
        salaId: 'sala-3',
        salaNombre: 'Sala 3 - 4D E-Motion Sensations',
        fechaHora: new Date().toISOString(),
        formato: '4D',
        idioma: 'castellano',
        precioBase: pBaseDemo,
      };
      this.funcion.set(fnDemoItem);
      this.precioBase.set(pBaseDemo);
      this.compraService.funcionActiva.set(fnDemoItem);
    }

    // Consultar butacas ya reservadas en la DB para esta función específica
    const reservadas = await this.compraService.obtenerButacasReservadas(targetFnId);
    this.generarMapaButacas(new Set(reservadas));

    // Si ya existían butacas seleccionadas en la sesión de compra activa, restaurar
    const previas = this.compraService.butacasSeleccionadas().map((b) => b.codigo);
    if (previas.length > 0) {
      this.asientosSeleccionadosCodigos.set(new Set(previas));
    }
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

    this.butacasOcupadasDB.set(ocupadasSet);
    this.mapaBase.set(mapaFilas);
  }

  /**
   * Conmuta la selección de una butaca en la grilla.
   */
  toggleButaca(seat: SeatItem): void {
    if (seat.estado === 'ocupada' || seat.estado === 'bloqueada_temporal') return;

    // Al interactuar con la grilla, limpiar avisos de error previos
    this.errorAisladaMensaje.set(null);

    this.asientosSeleccionadosCodigos.update((actuales) => {
      const next = new Set(actuales);
      if (next.has(seat.codigo)) {
        next.delete(seat.codigo);
      } else {
        next.add(seat.codigo);
      }
      return next;
    });

    // RN-07 / RF-07: Notificar a todos los demás clientes la selección en tiempo real
    const asientos = Array.from(this.asientosSeleccionadosCodigos());
    this.compraService.sincronizarSeleccionRealtime(asientos);
  }

  /**
   * RN-06: Valida que ninguna selección deje exactamente 1 butaca desocupada aislada.
   */
  validarContiguidadSeleccion(): { valido: boolean; mensaje?: string } {
    for (const fila of this.filas()) {
      const bloques = [
        { nombre: 'Izquierdo', asientos: fila.bloqueIzquierdo },
        { nombre: 'Central', asientos: fila.bloqueCentral },
        { nombre: 'Derecho', asientos: fila.bloqueDerecho },
      ];

      for (const blq of bloques) {
        if (!blq.asientos || blq.asientos.length === 0) continue;
        const tieneSeleccion = blq.asientos.some((s) => s.estado === 'seleccionada');
        if (!tieneSeleccion) continue;

        // true = asiento bloqueado/ocupado o seleccionado por el usuario, false = libre
        const estadosFila = blq.asientos.map((s) => s.estado === 'ocupada' || s.estado === 'seleccionada');
        const res = validarContiguidadFila(estadosFila);

        if (!res.valido && res.indicesAislados.length > 0) {
          const asientoAislado = blq.asientos[res.indicesAislados[0]];
          const codigoAislado = asientoAislado ? asientoAislado.codigo : `Fila ${fila.letra}`;
          return {
            valido: false,
            mensaje: `No es posible dejar la butaca ${codigoAislado} desocupada y aislada (Regla RN-06). Por favor, seleccioná asientos contiguos.`,
          };
        }
      }
    }
    return { valido: true };
  }

  /**
   * Transición al Paso 2: Candy Bar
   */
  continuarAlCandyBar(): void {
    this.errorAisladaMensaje.set(null);
    const seleccionadas = this.asientosSeleccionados();
    if (seleccionadas.length === 0) return;

    // Validación de la Regla de Negocio RN-06 (Prevención de Butaca Aislada)
    const validacion = this.validarContiguidadSeleccion();
    if (!validacion.valido) {
      this.errorAisladaMensaje.set(validacion.mensaje || 'Selección inválida: se detectaron butacas aisladas (RN-06).');
      return;
    }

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

    this.avanzandoACandyBar = true;
    this.router.navigate(['/candy-bar']);
  }

  async volverACartelera(): Promise<void> {
    this.avanzandoACandyBar = false;
    this.asientosSeleccionadosCodigos.set(new Set());
    await this.compraService.liberarSeleccionYDesconectar();
    this.router.navigate(['/cartelera']);
  }
}

