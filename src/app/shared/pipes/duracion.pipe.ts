/**
 * ============================================================================
 * Pipe Personalizado: Duración (duracion.pipe.ts) - Angular Standalone Pipe
 * ============================================================================
 *
 * Propósito:
 * Transformar de forma declarativa el valor numérico de duración de una película
 * (expresado en minutos) en una representación legible en horas y minutos
 * (ej. 145 minutos -> "2h 25m").
 *
 * ¿Cómo funciona?
 * 1. Es un `Pipe` de Angular con `standalone: true`, lo que permite importarlo
 *    directamente en el arreglo `imports` de cualquier componente standalone.
 * 2. `pure: true`: Optimizado para el rendimiento del ciclo de detección de cambios;
 *    solo se re-evalúa cuando el valor primitivo de entrada cambia.
 * 3. Uso en plantillas HTML:
 *    `<span>{{ pelicula.duracionMinutos | duracion }}</span>`
 */

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'duracion',
  standalone: true,
})
export class DuracionPipe implements PipeTransform {
  transform(minutos: number | null | undefined): string {
    if (minutos == null || isNaN(minutos) || minutos <= 0) {
      return 'Duración no disponible';
    }

    const horas = Math.floor(minutos / 60);
    const minsRestantes = minutos % 60;

    if (horas === 0) {
      return `${minsRestantes}m`;
    }

    if (minsRestantes === 0) {
      return `${horas}h`;
    }

    return `${horas}h ${minsRestantes}m`;
  }
}
