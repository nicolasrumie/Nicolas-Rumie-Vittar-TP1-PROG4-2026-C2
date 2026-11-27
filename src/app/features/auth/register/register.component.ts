/**
 * ============================================================================
 * Componente de Registro de Clientes (RegisterComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Registrar nuevos clientes en el sistema (RF-02) capturando los datos requeridos
 * para el perfil y acreditando automáticamente el programa de fidelización de puntos (RN-08).
 *
 * Mejoras aplicadas según observaciones docentes:
 * - Migración a Reactive Forms (FormGroup / FormBuilder).
 * - Control y validación reactiva de fecha de nacimiento con edadMinimaValidator(13) (RN-01).
 * - Restricción de fecha máxima (imposibilita seleccionar fechas futuras).
 * - Feedback visual de error inmediato si el usuario no tiene la edad mínima requerida.
 */

import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { GrupoSanguineo } from '../../../core/models/user.model';
import { edadMinimaValidator } from '../../../shared/validators/edad.validator';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  // Fecha máxima permitida (hoy) para impedir fechas futuras
  readonly maxFechaNacimiento = new Date().toISOString().split('T')[0];

  errorMensaje = signal<string | null>(null);

  // Formulario Reactivo con Validación Estricta de Edad (RN-01)
  readonly registerForm: FormGroup = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(2)]],
    apellido: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required]],
    fechaNacimiento: ['2000-01-01', [Validators.required, edadMinimaValidator(13)]],
    grupoSanguineo: ['0+', [Validators.required]],
    colorOjos: ['Castaño', [Validators.required]],
    diasVacaciones: [14, [Validators.required, Validators.min(0), Validators.max(60)]],
  });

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

    // Validación de Edad Minima (RN-01)
    const controlFecha = this.registerForm.get('fechaNacimiento');
    if (controlFecha?.hasError('edadInsuficiente')) {
      const err = controlFecha.getError('edadInsuficiente');
      this.errorMensaje.set(
        `Debes tener al menos ${err.edadRequerida} años para registrarte según la normativa del INCAA (RN-01). Edad actual: ${err.edadActual} años.`
      );
      return;
    }

    if (this.registerForm.invalid) {
      this.errorMensaje.set('Por favor completa todos los campos obligatorios con un formato válido.');
      return;
    }

    const val = this.registerForm.value;

    if (val.password !== val.confirmPassword) {
      this.errorMensaje.set('Las contraseñas no coinciden.');
      return;
    }

    const dto = {
      email: val.email.trim().toLowerCase(),
      password: val.password,
      nombre: this.capitalizarTexto(val.nombre),
      apellido: this.capitalizarTexto(val.apellido),
      fechaNacimiento: val.fechaNacimiento,
      grupoSanguineo: val.grupoSanguineo as GrupoSanguineo,
      colorOjos: val.colorOjos,
      diasVacacionesAnuales: Number(val.diasVacaciones),
    };

    const resultado = await this.authService.registro(dto);
    if (resultado.exito) {
      this.router.navigate(['/perfil']);
    } else {
      this.errorMensaje.set(resultado.mensaje || 'Ocurrió un error durante el registro.');
    }
  }

  /**
   * Registro e inicio de sesión federado con Google OAuth vía Supabase.
   */
  async iniciarConGoogle(): Promise<void> {
    this.errorMensaje.set(null);
    const resultado = await this.authService.loginConGoogle();
    if (!resultado.exito && resultado.mensaje) {
      this.errorMensaje.set(resultado.mensaje);
    }
  }

  /**
   * Registro e inicio de sesión federado con GitHub OAuth vía Supabase (RF-01 Corregido).
   */
  async iniciarConGitHub(): Promise<void> {
    this.errorMensaje.set(null);
    const resultado = await this.authService.loginConGitHub();
    if (!resultado.exito && resultado.mensaje) {
      this.errorMensaje.set(resultado.mensaje);
    }
  }
}
