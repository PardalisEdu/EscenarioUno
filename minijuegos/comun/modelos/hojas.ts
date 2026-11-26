// Hojitas y tallos verdes que comparten varias verduras: las del rábano, la zanahoria, el jitomate y los chiles.

import { Vector3 } from 'three';
import type { Mesh } from 'three';
import { COLORES } from '../escena3d/materiales.ts';
import { formaDeBola, formaDeTubo, pieza } from '../escena3d/piezas3d.ts';

/**
 * Una hoja alargada: una bola aplastada y estirada, con su base en el origen y la punta hacia arriba.
 * Para acomodarla se le cambian `position` y `rotation`.
 */
export function crearHojaLarga(largo: number, ancho: number, color: string = COLORES.verde): Mesh {
  const RADIO = 0.5;
  const hoja = pieza(formaDeBola(RADIO), color);
  // La bola mide 1 de lado a lado: con esta escala queda del largo y ancho pedidos, y delgadita.
  hoja.scale.set(ancho, largo, ancho * 0.35);
  // La forma se recorre hacia arriba para que la hoja gire desde su base, no desde su centro.
  hoja.geometry.translate(0, RADIO, 0);
  return hoja;
}

/** Un tallito curvo que sale del origen hacia arriba y se ladea tantito. */
export function crearTallo(largo: number, grosor: number, color: string = COLORES.verde): Mesh {
  return pieza(formaDeTubo([new Vector3(0, 0, 0), new Vector3(largo * 0.08, largo * 0.5, 0), new Vector3(largo * 0.3, largo, 0)], grosor), color);
}
