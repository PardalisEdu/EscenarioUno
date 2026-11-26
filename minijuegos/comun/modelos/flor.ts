// Una flor con volumen: cinco pétalos rosas alrededor de un centro amarillo, vista de frente.

import { Group } from 'three';
import { COLORES } from '../escena3d/materiales.ts';
import { formaDeBola, pieza } from '../escena3d/piezas3d.ts';

const PETALOS = 5;
const VUELTA_COMPLETA = 2 * Math.PI;

/** La flor con su centro en el origen, mirando hacia quien juega. Mide más o menos 1 de ancho. */
export function crearFlor(): Group {
  const flor = new Group();
  for (let i = 0; i < PETALOS; i++) {
    const direccion = (i / PETALOS) * VUELTA_COMPLETA;
    const petalo = pieza(formaDeBola(0.27), COLORES.rosaMexicano);
    petalo.scale.set(1, 1, 0.45);
    petalo.position.set(Math.cos(direccion) * 0.3, Math.sin(direccion) * 0.3, 0);
    flor.add(petalo);
  }
  const centro = pieza(formaDeBola(0.2), COLORES.amarillo);
  centro.scale.set(1, 1, 0.7);
  centro.position.z = 0.1;
  flor.add(centro);
  return flor;
}
