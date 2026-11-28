// Si dos bolsas de tostadas se enciman en la pantalla. Las bolsas colgadas y la enganchada se dibujan casi a la
// misma profundidad: si se enciman, una parece atravesar a la otra. Por eso las que se mueven (descolgar.ts y
// puesto.ts) preguntan aquí antes de quedarse donde quedaron, y se regresan o se hacen a un lado.
//
// Cada bolsa se mide como un rectángulo que va de su aro a su fondo (la etiqueta de arriba y el celofán), girado
// igual que la bolsa. Se comparan con la prueba de los ejes que separan: dos rectángulos no se tocan si hay una
// dirección en la que sus sombras no se enciman.

import { Vector2 } from 'three';
import type { Vector3 } from 'three';
import { ALTO_DE_LA_BOLSA, ANCHO_DE_LA_BOLSA } from './bolsa-de-tostadas.ts';

/** Una bolsa entera, vista de frente: dónde está su centro y cuánto está girada (en radianes). */
export interface CuerpoDeBolsa {
  readonly centro: Vector2;
  readonly angulo: number;
}

/**
 * La bolsa se mide tantito más ancha y más alta de lo que es: así se topan justo antes de tocarse, y el
 * vaivén chiquito de las colgadas (que no cuenta en su ángulo) no alcanza a encimarlas.
 */
const HOLGURA = 1.06;
const MEDIO_ANCHO = (ANCHO_DE_LA_BOLSA / 2) * HOLGURA;
const MEDIO_ALTO = (ALTO_DE_LA_BOLSA / 2) * HOLGURA;
/** Del aro al centro de la bolsa: la bolsa va del aro hacia abajo. */
const DEL_ARO_AL_CENTRO = ALTO_DE_LA_BOLSA / 2;

/** La bolsa que cuelga de `aro` con ese ángulo (positivo: el fondo se va a la derecha). */
export function cuerpoDeLaBolsa(aro: Vector3, angulo: number): CuerpoDeBolsa {
  const centro = new Vector2(aro.x + DEL_ARO_AL_CENTRO * Math.sin(angulo), aro.y - DEL_ARO_AL_CENTRO * Math.cos(angulo));
  return { centro, angulo };
}

/** Verdadero si las dos bolsas se enciman en la pantalla. */
export function seEnciman(una: CuerpoDeBolsa, otra: CuerpoDeBolsa): boolean {
  const deUnaALaOtra = otra.centro.clone().sub(una.centro);
  // Basta con revisar los lados de cada rectángulo: si alguno los separa, no se tocan.
  for (const eje of [...ejesDe(una), ...ejesDe(otra)]) {
    const distancia = Math.abs(deUnaALaOtra.dot(eje));
    if (distancia >= sombra(una, eje) + sombra(otra, eje)) return false;
  }
  return true;
}

/** Las dos direcciones de los lados de una bolsa: a lo ancho y a lo alto. */
function ejesDe(cuerpo: CuerpoDeBolsa): [Vector2, Vector2] {
  const coseno = Math.cos(cuerpo.angulo);
  const seno = Math.sin(cuerpo.angulo);
  return [new Vector2(coseno, seno), new Vector2(-seno, coseno)];
}

/** La mitad de la sombra que hace una bolsa sobre `eje`. */
function sombra(cuerpo: CuerpoDeBolsa, eje: Vector2): number {
  const [aLoAncho, aLoAlto] = ejesDe(cuerpo);
  return MEDIO_ANCHO * Math.abs(aLoAncho.dot(eje)) + MEDIO_ALTO * Math.abs(aLoAlto.dot(eje));
}
