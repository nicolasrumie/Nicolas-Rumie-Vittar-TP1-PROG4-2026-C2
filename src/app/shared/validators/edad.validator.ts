/**
 * ============================================================================
 * Validador Reactivo: Cálculo de Edad Exacta (edad.validator.ts)
 * ============================================================================
 *
 * Propósito:
 * Validar en formularios reactivos (`ReactiveFormsModule`) que la fecha de
 * nacimiento ingresada sea válida y que cumpla con una edad mínima requerida
 * según la calificación etaria de la función o registro general (RN-01).
 *
 * ¿Cómo funciona?
 * 1. Es una función factoría que retorna un `ValidatorFn` de Angular.
 * 2. Compara la fecha de nacimiento con la fecha actual del sistema,
 *    computando años cumplidos exactos (considerando día y mes).
 * 3. Si no cumple la edad mínima, retorna el objeto de error `{ edadInsuficiente: { edad, edadMinima } }`.
 * 4. Si es válida, retorna `null`.
 */

import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function edadMinimaValidator(edadMinima: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) {
      return null; // Si está vacío, la validación de requerido ('Validators.required') se encarga
    }

    const fechaNacimiento = new Date(control.value);
    if (isNaN(fechaNacimiento.getTime())) {
      return { fechaInvalida: true };
    }

    const hoy = new Date();
    let edad = hoy.getFullYear() - fechaNacimiento.getFullYear();
    const diferenciaMes = hoy.getMonth() - fechaNacimiento.getMonth();

    if (
      diferenciaMes < 0 ||
      (diferenciaMes === 0 && hoy.getDate() < fechaNacimiento.getDate())
    ) {
      edad--;
    }

    if (edad < edadMinima) {
      return {
        edadInsuficiente: {
          edadActual: edad,
          edadRequerida: edadMinima,
        },
      };
    }

    return null;
  };
}
