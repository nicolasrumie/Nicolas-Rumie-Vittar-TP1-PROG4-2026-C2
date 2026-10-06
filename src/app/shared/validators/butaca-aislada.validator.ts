/**
 * ============================================================================
 * Validador: Prevención de Asiento Aislado (butaca-aislada.validator.ts)
 * ============================================================================
 *
 * Propósito:
 * Implementar la regla de negocio RN-06 e Historia de Usuario HU-01:
 * "Se aplica un algoritmo estricto en la selección de butacas que bloquea la
 * confirmación de compras que dejen un único asiento libre o desparejado entre
 * dos reservas confirmadas o entre una reserva y el borde físico de la fila."
 *
 * ¿Cómo funciona?
 * 1. Analiza el arreglo booleano o de estados de una fila completa.
 * 2. Simula el estado resultante tras la selección de las butacas del usuario.
 * 3. Identifica huecos de asientos libres contiguos:
 *    - Si existe un hueco de exactamente 1 butaca libre entre ocupados o contra la pared,
 *      invalida la selección retornando `{ butacaAisladaDetectada: true }`.
 * 4. Permite inhabilitar el botón "Continuar" del checkout y emitir alertas visuales.
 */

export interface ValidacionFilaResultado {
  valido: boolean;
  indicesAislados: number[];
  mensaje?: string;
}

/**
 * Función pura utilitaria para validar la contigüidad de asientos en una fila.
 *
 * @param estadosFila Array de estados: true si está ocupado/seleccionado, false si queda libre.
 */
export function validarContiguidadFila(estadosFila: boolean[]): ValidacionFilaResultado {
  const n = estadosFila.length;
  const indicesAislados: number[] = [];

  for (let i = 0; i < n; i++) {
    // Si el asiento queda libre (false), verificar si queda aislado (hueco de 1)
    if (!estadosFila[i]) {
      const izquierdaBloqueada = i === 0 || estadosFila[i - 1] === true;
      const derechaBloqueada = i === n - 1 || estadosFila[i + 1] === true;

      // Si ambos lados están bloqueados (ocupados o borde), el asiento queda aislado
      if (izquierdaBloqueada && derechaBloqueada) {
        indicesAislados.push(i);
      }
    }
  }

  const valido = indicesAislados.length === 0;

  return {
    valido,
    indicesAislados,
    mensaje: valido
      ? undefined
      : 'No es posible dejar un único asiento desocupado aislado (RN-06).',
  };
}
