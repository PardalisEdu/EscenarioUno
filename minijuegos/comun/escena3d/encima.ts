// Pone un elemento del DOM (casi siempre un botón transparente) justo encima de una figura de la escena.
//
// Las figuras con volumen son solo un dibujo: no se pueden enfocar con el teclado ni las anuncia un lector
// de pantalla. Por eso lo que se toca sigue siendo un botón de verdad, invisible, colocado donde se ve la figura.

import type { Vector3 } from 'three';
import type { Escena3D } from './escena.ts';

/** Dónde está la figura en el mundo y cuánto mide, para que el elemento la cubra. */
export interface LugarEnElMundo {
  /** El centro de lo que se quiere cubrir. */
  readonly centro: Vector3;
  readonly ancho: number;
  readonly alto: number;
}

/**
 * Coloca `elemento` (que debe tener `position: absolute` y estar en la misma caja que el lienzo) sobre ese lugar
 * del mundo, y lo vuelve a colocar cada vez que la pantalla cambia de tamaño o la cámara se mueve.
 */
export function ponerEncima(escena3d: Escena3D, elemento: HTMLElement, lugar: LugarEnElMundo): void {
  escena3d.alMoverseLaCamara(() => {
    const centro = escena3d.puntoEnElLienzo(lugar.centro);
    const ancho = escena3d.tamanoEnElLienzo(lugar.centro, lugar.ancho);
    const alto = escena3d.tamanoEnElLienzo(lugar.centro, lugar.alto);
    elemento.style.left = `${centro.x - ancho / 2}px`;
    elemento.style.top = `${centro.y - alto / 2}px`;
    elemento.style.width = `${ancho}px`;
    elemento.style.height = `${alto}px`;
  });
}
