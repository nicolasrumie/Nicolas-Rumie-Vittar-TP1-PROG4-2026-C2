/**
 * ============================================================================
 * Componente de Módulo de Empleado (EmpleadoComponent) - Escáner Operaciones
 * ============================================================================
 *
 * Propósito:
 * Desplegar el panel operativo para el rol Empleado (ACT-03), permitiendo el
 * escaneo y validación de entradas digitales por código QR, control de acceso a salas
 * y despacho en confitería Candy Bar.
 */

import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { CompraRepository } from '../../core/repositories/compra.repository';

@Component({
  selector: 'app-empleado',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent],
  templateUrl: './empleado.component.html',
  styleUrl: './empleado.component.css',
})
export class EmpleadoComponent {
  readonly authService = inject(AuthService);
  private readonly compraRepository = inject(CompraRepository);

  codigoQrInput = signal<string>('');
  cargando = signal<boolean>(false);
  resultadoEscaneo = signal<{
    valido: boolean;
    mensaje: string;
    codigoQr?: string;
    compraId?: string;
    medioPago?: string;
    montoTotal?: number;
    peliculaTitulo?: string;
    salaNombre?: string;
    horario?: string;
    entradas: { id?: string; codigoButaca: string; precio: number }[];
    cantidadEntradas: number;
    itemsCandy?: { producto: string; cantidad: number }[];
  } | null>(null);

  async onEscanear(): Promise<void> {
    const cod = this.codigoQrInput().trim();
    if (!cod) return;

    this.cargando.set(true);
    try {
      const res = await this.compraRepository.buscarEntradasPorCodigo(cod);
      this.resultadoEscaneo.set(res);
    } catch (e) {
      this.resultadoEscaneo.set({
        valido: false,
        mensaje: 'Ocurrió un error al verificar la entrada en la base de datos.',
        entradas: [],
        cantidadEntradas: 0,
      });
    } finally {
      this.cargando.set(false);
    }
  }

  onLimpiar(): void {
    this.codigoQrInput.set('');
    this.resultadoEscaneo.set(null);
  }
}
