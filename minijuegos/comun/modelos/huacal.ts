// Un huacal con volumen: la cajita de madera donde se exhibe una verdura en el puesto.

import { Group, Mesh, PlaneGeometry } from 'three';
import { COLORES, colorSinLuz } from '../escena3d/materiales.ts';
import { formaDeCaja, pieza } from '../escena3d/piezas3d.ts';

export const ANCHO_DEL_HUACAL = 1.5;
export const FONDO_DEL_HUACAL = 1.35;
const ALTO_DEL_HUACAL = 0.34;
/** A qué altura queda el fondo de adentro: ahí se apoya la verdura. */
export const ALTURA_DE_ADENTRO_DEL_HUACAL = ALTO_DEL_HUACAL + 0.005;
const GROSOR_DE_LAS_TABLAS = 0.12;
const CUARTO_DE_VUELTA = Math.PI / 2;

/** El huacal apoyado en el piso (su base está en y = 0), con el centro de su fondo en el origen. */
export function crearHuacal(): Group {
  const huacal = new Group();
  const caja = pieza(formaDeCaja(ANCHO_DEL_HUACAL, ALTO_DEL_HUACAL, FONDO_DEL_HUACAL, 0.08), COLORES.maderaClara);
  caja.position.y = ALTO_DEL_HUACAL / 2;

  // El hueco de adentro es solo un rectángulo oscuro pintado encima: se ve como caja sin tener que hacer cada tabla.
  const hueco = new Mesh(
    new PlaneGeometry(ANCHO_DEL_HUACAL - 2 * GROSOR_DE_LAS_TABLAS, FONDO_DEL_HUACAL - 2 * GROSOR_DE_LAS_TABLAS),
    colorSinLuz(COLORES.madera),
  );
  hueco.rotation.x = -CUARTO_DE_VUELTA;
  hueco.position.y = ALTURA_DE_ADENTRO_DEL_HUACAL;
  huacal.add(caja, hueco);
  return huacal;
}
