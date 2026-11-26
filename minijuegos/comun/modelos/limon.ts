// El limón con volumen: una bola verde un poco alargada, con su piquito en una punta.

import { Group } from 'three';
import { formaDeBola, formaDeTorno, pieza } from '../escena3d/piezas3d.ts';

const COLOR_DEL_LIMON = '#8fd14f';
const CUARTO_DE_VUELTA = Math.PI / 2;

/** El limón apoyado en el piso (su base está en y = 0). Mide más o menos 0.8 de ancho. */
export function crearLimon(): Group {
  const limon = new Group();
  const cuerpo = pieza(formaDeBola(0.37), COLOR_DEL_LIMON);
  cuerpo.scale.set(1.12, 1, 1);
  cuerpo.position.y = 0.37;

  const piquito = pieza(formaDeTorno([[0, 0], [0.09, 0.02], [0.05, 0.1], [0, 0.12]]), COLOR_DEL_LIMON);
  // El piquito sale de lado, por la punta derecha del limón.
  piquito.rotation.z = -CUARTO_DE_VUELTA;
  piquito.position.set(0.38, 0.37, 0);
  limon.add(cuerpo, piquito);
  return limon;
}
