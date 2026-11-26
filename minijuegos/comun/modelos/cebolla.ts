// La cebolla con volumen: blanca, gordita abajo y con su puntita arriba, de la que sale un brote verde.

import { Group } from 'three';
import { COLORES } from '../escena3d/materiales.ts';
import { formaDeTorno, pieza } from '../escena3d/piezas3d.ts';
import { crearTallo } from './hojas.ts';

const COLOR_DE_LA_CEBOLLA = '#fffaf0';

/** La cebolla apoyada en el piso (su base está en y = 0). Mide más o menos 0.9 de ancho. */
export function crearCebolla(): Group {
  const cebolla = new Group();
  const cuerpo = pieza(formaDeTorno([[0, 0], [0.26, 0.02], [0.43, 0.26], [0.36, 0.52], [0.14, 0.68], [0.06, 0.8], [0, 0.82]]), COLOR_DE_LA_CEBOLLA);
  const brote = crearTallo(0.28, 0.04, COLORES.verdeClaro);
  brote.position.y = 0.78;
  cebolla.add(cuerpo, brote);
  return cebolla;
}
