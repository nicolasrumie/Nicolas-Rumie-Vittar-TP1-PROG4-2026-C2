/**
 * ============================================================================
 * Pipe Personalizado: Formato de Clasificación Etaria (formato-clasificacion.pipe.ts)
 * ============================================================================
 *
 * Propósito:
 * Transforma el código de clasificación ('ATP', '+13', '+16', '+18') en una
 * etiqueta explicativa detallada para el usuario, complementando la regla RN-01
 * y cumpliendo con la Matriz Técnica de la Cátedra (Sección 8).
 *
 * Uso en plantillas:
 * {{ pelicula.clasificacionEtaria | formatoClasificacion }}
 */

import { Pipe, PipeTransform } from '@angular/core';
import { ClasificacionEtaria } from '../../core/models/database.types';

@Pipe({
  name: 'formatoClasificacion',
  standalone: true,
})
export class FormatoClasificacionPipe implements PipeTransform {
  transform(clasificacion: ClasificacionEtaria | string | null | undefined): string {
    switch (clasificacion) {
      case 'ATP':
        return 'Apta para Todo Público (ATP)';
      case '+13':
        return 'Apta para Mayores de 13 Años (+13)';
      case '+16':
        return 'Apta para Mayores de 16 Años (+16)';
      case '+18':
        return 'Exclusiva para Mayores de 18 Años (+18)';
      default:
        return 'Clasificación Pendiente';
    }
  }
}
