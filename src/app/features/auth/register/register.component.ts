/**
 * ============================================================================
 * Componente de Registro de Clientes (RegisterComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Registrar nuevos clientes en el sistema (RF-02) capturando los datos requeridos
 * para el perfil y acreditando automáticamente el programa de fidelización de puntos (RN-08).
 */

import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { GrupoSanguineo } from '../../../core/models/user.model';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  nombre = signal<string>('');
  apellido = signal<string>('');
  email = signal<string>('');
  password = signal<string>('');
  confirmPassword = signal<string>('');
  fechaNacimiento = signal<string>('2000-01-01');
  grupoSanguineo = signal<GrupoSanguineo>('0+');
  colorOjos = signal<string>('Castaño');
  diasVacaciones = signal<number>(14);

  errorMensaje = signal<string | null>(null);

  private capitalizarTexto(texto: string): string {
    if (!texto) return '';
    return texto
      .trim()
      .split(' ')
      .filter((palabra) => palabra.length > 0)
      .map((palabra) => palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase())
      .join(' ');
  }

  async onSubmit(): Promise<void> {
    this.errorMensaje.set(null);

    if (!this.nombre() || !this.apellido() || !this.email() || !this.password()) {
      this.errorMensaje.set('Por favor completa todos los campos obligatorios.');
      return;
    }

    if (this.password() !== this.confirmPassword()) {
      this.errorMensaje.set('Las contraseñas no coinciden.');
      return;
    }

    const dto = {
      email: this.email().trim().toLowerCase(),
      password: this.password(),
      nombre: this.capitalizarTexto(this.nombre()),
      apellido: this.capitalizarTexto(this.apellido()),
      fechaNacimiento: this.fechaNacimiento(),
      grupoSanguineo: this.grupoSanguineo(),
      colorOjos: this.colorOjos(),
      diasVacacionesAnuales: Number(this.diasVacaciones()),
    };

    const resultado = await this.authService.registro(dto);
    if (resultado.exito) {
      this.router.navigate(['/perfil']);
    } else {
      this.errorMensaje.set(resultado.mensaje || 'Ocurrió un error durante el registro.');
    }
  }
}
