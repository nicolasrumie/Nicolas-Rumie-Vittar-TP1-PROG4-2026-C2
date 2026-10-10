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

  historialPuntos = signal<HistorialPuntoItem[]>([]);
  cargandoHistorial = signal<boolean>(false);
  mensajeOperacion = signal<{ tipo: 'exito' | 'error'; texto: string } | null>(null);

  ngOnInit(): void {
    this.cargarHistorial();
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
   * Recarga el saldo en pesos ARS de la billetera virtual del usuario (RN-09).
   */
  async onRecargarSaldo(monto: number): Promise<void> {
    const usr = this.authService.usuario();
    if (!usr) return;

    const saldoActual = usr.saldoCredito ?? usr.saldoBilletera ?? 0;
    const res = await this.usuarioRepository.recargarSaldo(usr.id, saldoActual, monto);
    if (res.exito) {
      this.authService.usuario.update((prev) => {
        if (!prev) return null;
        return { ...prev, saldoCredito: res.nuevoSaldo, saldoBilletera: res.nuevoSaldo };
      });
      this.mensajeOperacion.set({
        tipo: 'exito',
        texto: `¡Recarga exitosa! Se acreditaron $${monto} ARS en tu Billetera Virtual (Saldo Crédito). Saldo actual: $${res.nuevoSaldo}.`,
      });
    } else {
      this.mensajeOperacion.set({
        tipo: 'error',
        texto: res.mensaje || 'Error al recargar saldo.',
      });
    }
  }

  onCerrarSesion(): void {
    this.authService.logout();
  }
}

