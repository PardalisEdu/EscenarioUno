// Un manojo de tres rábanos con volumen: cada uno es una bolita rosa con su colita blanca y dos hojas verdes.
// Están acostados en abanico, con las hojas hacia atrás.

import { Group } from 'three';
import { COLORES } from '../escena3d/materiales.ts';
import { formaDeTorno, pieza } from '../escena3d/piezas3d.ts';
import { crearHojaLarga } from './hojas.ts';

const COLOR_DEL_RABANO = '#e0335f';
/** Hacia dónde apunta cada rábano del abanico, en radianes (0 es derecho hacia el frente). */
const DIRECCIONES_DEL_ABANICO = [-0.55, 0, 0.55];
const CUARTO_DE_VUELTA = Math.PI / 2;

/** El manojo apoyado en el piso (su base está en y = 0). Mide más o menos 1 de ancho. */
export function crearRabanos(): Group {
  const manojo = new Group();
  for (const direccion of DIRECCIONES_DEL_ABANICO) {
    const rabano = crearRabano();
    // Se acuesta (su punta mira al frente) y luego se abre hacia su lado del abanico.
    rabano.rotation.order = 'YXZ';
    rabano.rotation.x = CUARTO_DE_VUELTA;
    rabano.rotation.y = direccion;
    rabano.position.set(Math.sin(direccion) * 0.3, 0.22, 0.12 + Math.cos(direccion) * 0.2);
    manojo.add(rabano);
  }
  return manojo;
}

/** Un rábano parado de cabeza: la colita hacia arriba y las hojas hacia abajo, con el centro de la bolita en el origen. */
function crearRabano(): Group {
  const rabano = new Group();
  const bolita = pieza(formaDeTorno([[0, -0.2], [0.14, -0.17], [0.215, 0], [0.16, 0.16], [0.05, 0.26], [0, 0.3]]), COLOR_DEL_RABANO);
  const colita = pieza(formaDeTorno([[0, 0.24], [0.045, 0.26], [0.02, 0.4], [0, 0.46]], false), COLORES.crema);
  rabano.add(bolita, colita);

  for (const lado of [-1, 1]) {
    const hoja = crearHojaLarga(0.5, 0.2);
    hoja.position.y = -0.16;
    // Las hojas salen por el lado contrario a la colita, abiertas en «V».
    hoja.rotation.z = Math.PI + lado * 0.4;
    rabano.add(hoja);
  }
  return rabano;
}
