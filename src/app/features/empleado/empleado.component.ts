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

@Component({
  selector: 'app-empleado',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent],
  templateUrl: './empleado.component.html',
  styleUrl: './empleado.component.css',
})
export class EmpleadoComponent {
  readonly authService = inject(AuthService);

  codigoQrInput = signal<string>('');
  resultadoEscaneo = signal<{ valido: boolean; mensaje: string; ticket?: any } | null>(null);

  onEscanear(): void {
    const cod = this.codigoQrInput().trim();
    if (!cod) return;

    // Simulación de escaneo QR de operaciones
    this.resultadoEscaneo.set({
      valido: true,
      mensaje: 'ENTRADA VÁLIDA - ACCESO APROBADO',
      ticket: {
        codigo: cod,
        pelicula: 'Spider-Man: Beyond the Spider-Verse',
        sala: 'Sala 01 - 4D E-Motion',
        butaca: 'Fila J - Asiento 12 (Accesible)',
        horario: '19:30 hs',
        comboCandy: 'Combo Pareja Candy',
      },
    });
  }

  onLimpiar(): void {
    this.codigoQrInput.set('');
    this.resultadoEscaneo.set(null);
  }
}
