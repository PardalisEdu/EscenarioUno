// Si dos bolsas de tostadas se enciman en la pantalla. Las bolsas colgadas y la enganchada se dibujan casi a la
// misma profundidad: si se enciman, una parece atravesar a la otra. Por eso las que se mueven (descolgar.ts y
// puesto.ts) preguntan aquí antes de quedarse donde quedaron, y se regresan o se hacen a un lado.
//
// Cada bolsa se mide como un rectángulo que va de su aro a su fondo (la etiqueta de arriba y el celofán), girado
// igual que la bolsa. Se comparan con la prueba de los ejes que separan: dos rectángulos no se tocan si hay una
// dirección en la que sus sombras no se enciman.
//
// La enganchada va adelantada hacia la cámara: con la perspectiva se ve más grande y corrida hacia afuera del centro
// de la pantalla. Por eso se compara donde SE VE (`cuerpoQueSeVe`), pasada al plano de las colgadas, y no donde está.

import { Vector2 } from 'three';
import type { Vector3 } from 'three';
import type { Escena3D } from '../comun/escena3d/escena.ts';
import { ALTO_DE_LA_BOLSA, ANCHO_DE_LA_BOLSA } from './bolsa-de-tostadas.ts';

/**
 * Una bolsa entera, vista de frente: dónde está su centro, cuánto está girada (en radianes) y qué tan grande se ve
 * junto a las colgadas (1: igual que ellas).
 */
export interface CuerpoDeBolsa {
  readonly centro: Vector2;
  readonly angulo: number;
  readonly escala: number;
}

/**
 * La bolsa se mide tantito más ancha y más alta de lo que es: así se topan justo antes de tocarse. Cubre lo que el
 * rectángulo no ve: el contorno de tinta y la cara de enfrente del celofán, que está más cerca de la cámara que el
 * centro de la bolsa y por eso se ve tantito más grande.
 */
const HOLGURA = 1.1;
const MEDIO_ANCHO = (ANCHO_DE_LA_BOLSA / 2) * HOLGURA;
const MEDIO_ALTO = (ALTO_DE_LA_BOLSA / 2) * HOLGURA;
/** Del aro al centro de la bolsa: la bolsa va del aro hacia abajo. */
const DEL_ARO_AL_CENTRO = ALTO_DE_LA_BOLSA / 2;

/** La bolsa que cuelga de `aro` con ese ángulo (positivo: el fondo se va a la derecha), y que se ve de ese tamaño. */
export function cuerpoDeLaBolsa(aro: Vector3, angulo: number, escala = 1): CuerpoDeBolsa {
  const delAroAlCentro = DEL_ARO_AL_CENTRO * escala;
  const centro = new Vector2(aro.x + delAroAlCentro * Math.sin(angulo), aro.y - delAroAlCentro * Math.cos(angulo));
  return { centro, angulo, escala };
}

/**
 * La bolsa que cuelga de `aro` (que puede estar más cerca de la cámara que las colgadas) tal como se ve: su aro se
 * pasa al plano de enfrente, donde cuelgan las colgadas, por la misma línea que va a la cámara, y su tamaño crece
 * lo que la perspectiva la agranda.
 */
export function cuerpoQueSeVe(escena3d: Escena3D, aro: Vector3, angulo: number): CuerpoDeBolsa {
  const enLaPantalla = escena3d.puntoEnElLienzo(aro);
  const { clientWidth: ancho, clientHeight: alto } = escena3d.lienzo;
  if (ancho === 0 || alto === 0) return cuerpoDeLaBolsa(aro, angulo);
  const aroQueSeVe = escena3d.puntoDelMundoEn(enLaPantalla.x / ancho, enLaPantalla.y / alto);
  // Los dos puntos están en la misma línea que sale de la cámara: lo que crece uno respecto al otro es la escala.
  const escala = escena3d.tamanoEnElLienzo(aro, 1) / escena3d.tamanoEnElLienzo(aroQueSeVe, 1);
  return cuerpoDeLaBolsa(aroQueSeVe, angulo, escala);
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
  return cuerpo.escala * (MEDIO_ANCHO * Math.abs(aLoAncho.dot(eje)) + MEDIO_ALTO * Math.abs(aLoAlto.dot(eje)));
}
