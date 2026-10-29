/**
 * ============================================================================
 * Directiva Personalizada: Highlight de Butacas (appHighlightButaca)
 * ============================================================================
 *
 * Propósito:
 * Manipular el DOM de manera dinámica para estilizar las butacas del mapa interactivo
 * de sala según su categoría geométrica (RN-02, RN-03, RN-04) y su estado en tiempo real.
 *
 * Categorías:
 * - Estándar: Filas convencionales.
 * - Accesible (RN-03): Filas J y K, adaptadas a personas con movilidad reducida.
 * - VIP (RN-04): Filas R, S y T, con recargo tarifario diferenciado.
 *
 * ¿Cómo funciona?
 * 1. Utiliza `ElementRef` y `Renderer2` para manipular clases y atributos del elemento
 *    del DOM sin acceder de forma directa e insegura a `document` (buenas prácticas Angular).
 * 2. `input` reactivo: Recibe el tipo y estado de la butaca y aplica las clases CSS correspondientes:
 *    - `butaca-estandar`, `butaca-accesible`, `butaca-vip`
 *    - `butaca-libre`, `butaca-ocupada`, `butaca-seleccionada`
 * 3. Uso en plantillas HTML:
 *    `<button [appHighlightButaca]="tipoButaca" [estado]="estadoButaca"></button>`
 */

import { Directive, ElementRef, Input, OnChanges, Renderer2, SimpleChanges } from '@angular/core';
import { EstadoButaca, TipoButaca } from '../../core/models/database.types';

@Directive({
  selector: '[appHighlightButaca]',
  standalone: true,
})
export class HighlightButacaDirective implements OnChanges {
  @Input('appHighlightButaca') tipo: TipoButaca = 'estandar';
  @Input() estado: EstadoButaca = 'libre';

  constructor(
    private readonly el: ElementRef,
    private readonly renderer: Renderer2
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    this.aplicarEstilos();
  }

  private aplicarEstilos(): void {
    const elemento = this.el.nativeElement;

    // Limpieza de clases previas
    this.renderer.removeClass(elemento, 'seat-estandar');
    this.renderer.removeClass(elemento, 'seat-accesible');
    this.renderer.removeClass(elemento, 'seat-vip');
    this.renderer.removeClass(elemento, 'seat-libre');
    this.renderer.removeClass(elemento, 'seat-ocupada');
    this.renderer.removeClass(elemento, 'seat-seleccionada');
    this.renderer.removeClass(elemento, 'seat-bloqueada');
    this.renderer.removeClass(elemento, 'seat-bloqueada_temporal');
    this.renderer.removeClass(elemento, 'estado-bloqueada');
    this.renderer.removeClass(elemento, 'tipo-accesible');
    this.renderer.removeClass(elemento, 'tipo-vip');
    this.renderer.removeClass(elemento, 'estado-seleccionada');
    this.renderer.removeClass(elemento, 'estado-ocupada');

    // Aplicación de clases según categoría
    this.renderer.addClass(elemento, `seat-${this.tipo}`);
    this.renderer.addClass(elemento, `seat-${this.estado}`);
    if (this.tipo === 'accesible') this.renderer.addClass(elemento, 'tipo-accesible');
    if (this.tipo === 'vip') this.renderer.addClass(elemento, 'tipo-vip');
    if (this.estado === 'seleccionada') this.renderer.addClass(elemento, 'estado-seleccionada');
    if (this.estado === 'ocupada') this.renderer.addClass(elemento, 'estado-ocupada');
    if (this.estado === 'bloqueada_temporal') {
      this.renderer.addClass(elemento, 'seat-bloqueada');
      this.renderer.addClass(elemento, 'estado-bloqueada');
    }

    // Atributos de accesibilidad ARIA
    const textoEstado = this.estado === 'bloqueada_temporal' ? 'bloqueada temporalmente por otro usuario' : this.estado;
    this.renderer.setAttribute(
      elemento,
      'aria-label',
      `Butaca ${this.tipo.toUpperCase()}, estado: ${textoEstado}`
    );
  }
}
