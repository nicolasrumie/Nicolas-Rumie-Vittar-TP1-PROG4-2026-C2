/**
 * ============================================================================
 * Directiva Personalizada: Restricción Etaria (appRestrictEdad)
 * ============================================================================
 *
 * Propósito:
 * Implementar en la capa visual la advertencia y control preventivo exigido
 * por la regla de negocio RN-01 (Restricción Etaria Estricta).
 *
 * Regla de Negocio RN-01:
 * - El sistema bloquea de forma preventiva la compra de entradas a menores de 13 o 18
 *   años cuando la calificación oficial de la película lo determine.
 * - Debe incluir la leyenda legal: "Menor con obligación de concurrir acompañado de un adulto responsable".
 *
 * ¿Cómo funciona?
 * 1. La directiva evalúa la edad del usuario (o fecha de nacimiento provista)
 *    frente a la calificación requerida por la función.
 * 2. Si el usuario no cumple con la edad mínima:
 *    - Inyecta o muestra un banner de advertencia con la leyenda legal obligatoria.
 *    - Puede deshabilitar el botón de compra o añadir la clase `.restriccion-activa`.
 * 3. Uso en plantillas HTML:
 *    `<div [appRestrictEdad]="pelicula.clasificacionEtaria" [fechaNacimiento]="user.fechaNacimiento"></div>`
 */

import { Directive, ElementRef, Input, OnChanges, Renderer2, SimpleChanges } from '@angular/core';
import { ClasificacionEtaria } from '../../core/models/database.types';

@Directive({
  selector: '[appRestrictEdad]',
  standalone: true,
})
export class RestrictEdadDirective implements OnChanges {
  @Input('appRestrictEdad') clasificacion: ClasificacionEtaria = 'ATP';
  @Input() fechaNacimiento?: string;

  constructor(
    private readonly el: ElementRef,
    private readonly renderer: Renderer2
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    this.verificarRestriccion();
  }

  private verificarRestriccion(): void {
    const elemento = this.el.nativeElement;

    if (this.clasificacion === 'ATP') {
      this.renderer.removeClass(elemento, 'alerta-etaria');
      return;
    }

    if (!this.fechaNacimiento) {
      return;
    }

    const edad = this.calcularEdad(this.fechaNacimiento);
    const edadMinima = this.obtenerEdadMinima(this.clasificacion);

    if (edad < edadMinima) {
      this.renderer.addClass(elemento, 'alerta-etaria');
      this.renderer.setAttribute(
        elemento,
        'title',
        'Menor con obligación de concurrir acompañado de un adulto responsable'
      );
    } else {
      this.renderer.removeClass(elemento, 'alerta-etaria');
    }
  }

  private calcularEdad(fechaIso: string): number {
    const hoy = new Date();
    const nacimiento = new Date(fechaIso);
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const mes = hoy.getMonth() - nacimiento.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    return edad;
  }

  private obtenerEdadMinima(clasificacion: ClasificacionEtaria): number {
    switch (clasificacion) {
      case '+13': return 13;
      case '+16': return 16;
      case '+18': return 18;
      default: return 0;
    }
  }
}
