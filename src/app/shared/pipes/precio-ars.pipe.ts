/**
 * ============================================================================
 * Pipe Personalizado: Precio en ARS (precio-ars.pipe.ts) - Standalone Pipe
 * ============================================================================
 *
 * Propósito:
 * Formatear montos numéricos al estándar monetario de la República Argentina (ARS),
 * aplicando separador de miles con punto y decimales con coma.
 *
 * ¿Cómo funciona?
 * 1. Emplea la API nativa `Intl.NumberFormat('es-AR')` para dar un formato
 *    internacionalizado consistente y de alto rendimiento.
 * 2. Standalone: Puede consumirse directamente en componentes de cartelera,
 *    checkout y administración.
 * 3. Uso en plantillas HTML:
 *    `<p>{{ funcion.precioBase | precioArs }}</p>`
 *    Resultado: "$ 4.500,00"
 */

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'precioArs',
  standalone: true,
})
export class PrecioArsPipe implements PipeTransform {
  private readonly formatter = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  transform(monto: number | null | undefined): string {
    if (monto == null || isNaN(monto)) {
      return '$ 0,00';
    }

    return this.formatter.format(monto);
  }
}
