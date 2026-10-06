/**
 * ============================================================================
 * Pipe Personalizado: Clasificación Etaria (edad.pipe.ts) - Standalone Pipe
 * ============================================================================
 *
 * Propósito:
 * Convertir el código de calificación de la película ('ATP', '+13', '+16', '+18')
 * en una leyenda informativa comprensible y amigable para el público general,
 * asistiendo en el cumplimiento de la regla de negocio RN-01.
 *
 * ¿Cómo funciona?
 * 1. Mapea códigos de clasificación de la industria cinematográfica a descripciones
 *    legibles.
 * 2. Standalone: Importable en tarjetas de película, detalles y confirmaciones de compra.
 * 3. Uso en plantillas HTML:
 *    `<span class="badge">{{ pelicula.clasificacionEtaria | edad }}</span>`
 */

import { Pipe, PipeTransform } from '@angular/core';
import { ClasificacionEtaria } from '../../core/models/database.types';

@Pipe({
  name: 'edad',
  standalone: true,
})
export class EdadPipe implements PipeTransform {
  transform(clasificacion: ClasificacionEtaria | string | null | undefined): string {
    switch (clasificacion) {
      case 'ATP':
        return 'Apta para Todo Público';
      case '+13':
        return 'Apta para mayores de 13 años';
      case '+16':
        return 'Apta para mayores de 16 años';
      case '+18':
        return 'Exclusiva para mayores de 18 años';
      default:
        return 'Clasificación pendiente';
    }
  }
}
