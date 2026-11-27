/**
 * ============================================================================
 * Componente de Iniciar Sesión (LoginComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Presentar la interfaz de autenticación pública para el ingreso de usuarios con
 * formulario reactivo, accesos rápidos por rol en Supabase DB y diseño Dark Cinema.
 */

import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { UserRole } from '../../../core/models/user.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  emailInput = signal<string>('');
  passwordInput = signal<string>('');
  errorMensaje = signal<string | null>(null);

  constructor() {
    const errOAuth = this.authService.oauthErrorMensaje();
    if (errOAuth) {
      this.errorMensaje.set(errOAuth);
      this.authService.oauthErrorMensaje.set(null);
    }
  }

  /**
   * Procesa el intento de inicio de sesión con las credenciales ingresadas contra Supabase Auth.
   */
  async onSubmit(): Promise<void> {
    this.errorMensaje.set(null);

    const email = this.emailInput().trim();
    const pass = this.passwordInput().trim();

    if (!email || !pass) {
      this.errorMensaje.set('Por favor completa todos los campos requeridos.');
      return;
    }

    const resultado = await this.authService.login(email, pass);
    if (resultado.exito) {
      this.redirigirSegunRol();
    } else {
      this.errorMensaje.set(resultado.mensaje || 'Credenciales incorrectas. Verifique su email y contraseña.');
    }
  }

  /**
   * Inicia sesión federada con Google OAuth vía Supabase.
   */
  async iniciarConGoogle(): Promise<void> {
    this.errorMensaje.set(null);
    const resultado = await this.authService.loginConGoogle();
    if (!resultado.exito && resultado.mensaje) {
      this.errorMensaje.set(resultado.mensaje);
    }
  }

  /**
   * Inicia sesión federada con GitHub OAuth vía Supabase (RF-01 Corregido).
   */
  async iniciarConGitHub(): Promise<void> {
    this.errorMensaje.set(null);
    const resultado = await this.authService.loginConGitHub();
    if (!resultado.exito && resultado.mensaje) {
      this.errorMensaje.set(resultado.mensaje);
    }
  }

  /**
   * Conmutador de accesos rápidos: carga las credenciales en los inputs del formulario sin iniciar sesión directamente.
   */
  onSeleccionarRolDemoReal(rol: UserRole): void {
    this.errorMensaje.set(null);
    const emailMap: Record<string, string> = {
      cliente: 'cliente@lumina.com',
      empleado: 'empleado@lumina.com',
      admin: 'admin@lumina.com',
    };

    if (emailMap[rol]) {
      this.emailInput.set(emailMap[rol]);
      this.passwordInput.set('Lumina123456!');
    } else {
      this.emailInput.set('');
      this.passwordInput.set('');
    }
  }


  /**
   * Redirige al usuario según el rol autenticado o la URL de retorno previa.
   */
  private redirigirSegunRol(): void {
    const returnUrl = this.route.snapshot.queryParams['returnUrl'];
    if (returnUrl) {
      this.router.navigateByUrl(returnUrl);
      return;
    }

    const rol = this.authService.rol();
    switch (rol) {
      case 'admin':
        this.router.navigate(['/admin']);
        break;
      case 'empleado':
        this.router.navigate(['/empleado']);
        break;
      case 'cliente':
        this.router.navigate(['/perfil']);
        break;
      default:
        this.router.navigate(['/cartelera']);
        break;
    }
  }
}
