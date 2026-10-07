/**
 * ============================================================================
 * Componente de Perfil y Billetera de Puntos (PerfilComponent) - Lumina Cine
 * ============================================================================
 *
 * Propósito:
 * Desplegar la información del perfil del usuario autenticado, mostrando el estado
 * del programa de fidelidad (RN-08: puntos acumulados por consumos), saldo en ARS,
 * historial de canjes/acreditaciones y la tienda de beneficios canjeables por puntos
 * cargada dinámicamente desde la base de datos Supabase (sin arreglos hardcodeados).
 */

import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { UsuarioRepository, HistorialPuntoItem } from '../../../core/repositories/usuario.repository';
import { CuponRepository, CuponBeneficio } from '../../../core/repositories/cupon.repository';
import { PrecioArsPipe } from '../../../shared/pipes/precio-ars.pipe';
import { HeaderComponent } from '../../../shared/components/header/header.component';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, PrecioArsPipe, HeaderComponent],
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.css',
})
export class PerfilComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly usuarioRepository = inject(UsuarioRepository);
  private readonly cuponRepository = inject(CuponRepository);

  historialPuntos = signal<HistorialPuntoItem[]>([]);
  beneficios = signal<CuponBeneficio[]>([]);
  cargandoHistorial = signal<boolean>(false);
  cargandoBeneficios = signal<boolean>(false);
  mensajeOperacion = signal<{ tipo: 'exito' | 'error'; texto: string } | null>(null);

  ngOnInit(): void {
    this.cargarBeneficios();
    this.cargarHistorial();
  }

  /**
   * Carga los beneficios canjeables desde la tabla 'cupones' en Supabase DB.
   */
  async cargarBeneficios(): Promise<void> {
    this.cargandoBeneficios.set(true);
    const cuponesDB = await this.cuponRepository.obtenerTodos();
    this.beneficios.set(cuponesDB);
    this.cargandoBeneficios.set(false);
  }

  /**
   * Carga el historial de movimientos de puntos del usuario actual desde Supabase DB.
   */
  async cargarHistorial(): Promise<void> {
    const usr = this.authService.usuario();
    if (!usr) return;

    this.cargandoHistorial.set(true);
    const items = await this.usuarioRepository.obtenerHistorialPuntos(usr.id);
    this.historialPuntos.set(items);
    this.cargandoHistorial.set(false);
  }

  /**
   * Ejecuta el canje de puntos por un beneficio seleccionado de la DB.
   */
  async onCanjearBeneficio(beneficio: CuponBeneficio): Promise<void> {
    this.mensajeOperacion.set(null);

    const usr = this.authService.usuario();
    if (!usr) return;

    if (usr.puntosFidelidad < beneficio.puntosRequeridos) {
      this.mensajeOperacion.set({
        tipo: 'error',
        texto: `Necesitás ${beneficio.puntosRequeridos} puntos para canjear "${beneficio.descripcion}". Tu saldo actual es de ${usr.puntosFidelidad} pts.`,
      });
      return;
    }

    const res = await this.usuarioRepository.canjearPuntos(
      usr.id,
      usr.puntosFidelidad,
      beneficio.puntosRequeridos,
      beneficio.descripcion
    );

    if (res.exito) {
      // Actualizar el estado reactivo del usuario en el AuthService
      this.authService.usuario.update((prev) => {
        if (!prev) return null;
        return { ...prev, puntosFidelidad: res.nuevoTotal };
      });

      this.mensajeOperacion.set({
        tipo: 'exito',
        texto: `¡Canje exitoso! Obtuviste "${beneficio.descripcion}". Se descontaron ${beneficio.puntosRequeridos} puntos de tu cuenta.`,
      });

      // Recargar historial
      await this.cargarHistorial();
    } else {
      this.mensajeOperacion.set({
        tipo: 'error',
        texto: res.mensaje || 'Error al procesar el canje.',
      });
    }
  }

  onCerrarSesion(): void {
    this.authService.logout();
  }
}
