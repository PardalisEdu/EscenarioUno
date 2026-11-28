// Cómo dar vida a los sonidos cortos sin grabar más: el mismo «pop» suena un poquito distinto cada vez
// (así un toque repetido no suena a máquina) y una racha de aciertos sube de nota, como una escalera.
// Todo esto se le pide al motor con las opciones de `audio.tocar` ({ tono, volumen }).

import type { ContextoDeMinijuego } from '../../motor.ts';

/** El azar del motor (`contexto.azar`): repetible si el host fija una semilla. */
type Azar = ContextoDeMinijuego['azar'];

/** Lo que se puede pedir al tocar un sonido; es lo mismo que acepta `audio.tocar` del motor. */
export interface OpcionesDeSonido {
  /** De 0 a 1. Sin él, el sonido va a su volumen normal. */
  readonly volumen?: number;
  /** Qué tan agudo: 1 es como está grabado, 2 una octava arriba. */
  readonly tono?: number;
}

/** Cuánto puede alejarse al azar el tono de un toque repetido: un 5 % arriba o abajo apenas se nota. */
const VARIACION_DEL_TONO_AL_AZAR = 0.05;

/**
 * Los escalones de una racha, en semitonos sobre la nota grabada. Es la escala pentatónica (do, re, mi, sol,
 * la): cualquier par de notas suena bien junto, así que la escalera siempre suena alegre. Llega hasta una
 * octava arriba; más agudo, una moneda o un «pop» ya suenan chillones.
 */
const ESCALONES_DE_LA_RACHA_EN_SEMITONOS = [0, 2, 4, 7, 9, 12];
const SEMITONOS_POR_OCTAVA = 12;

/** Un tono cerca de 1, distinto en cada toque. */
export function tonoAlAzar(azar: Azar): number {
  return 1 + (azar() * 2 - 1) * VARIACION_DEL_TONO_AL_AZAR;
}

/**
 * El tono del escalón `paso` de una racha (0 = el primero, como está grabado). Pasado el último escalón se
 * queda arriba: más agudo ya sonaría chillón.
 */
export function tonoDeLaRacha(paso: number): number {
  const ultimo = ESCALONES_DE_LA_RACHA_EN_SEMITONOS.length - 1;
  const escalon = Math.min(Math.max(0, Math.floor(paso)), ultimo);
  const semitonos = ESCALONES_DE_LA_RACHA_EN_SEMITONOS[escalon]!; // `escalon` está dentro de la lista
  return 2 ** (semitonos / SEMITONOS_POR_OCTAVA);
}

/**
 * El «no» de un toque que no va suena bajito: avisa sin regañar, y se oye más la voz amable que lo explica.
 */
export const VOLUMEN_DEL_SONIDO_DE_NO = 0.5;

/** Un sonido que se repite muchas veces seguidas (rascar, crujir) va más bajito para no cansar. */
export const VOLUMEN_DE_UN_SONIDO_MUY_SEGUIDO = 0.45;
