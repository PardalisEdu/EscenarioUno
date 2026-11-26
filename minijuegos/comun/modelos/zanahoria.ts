// La zanahoria con volumen: un cono naranja con la punta redondeada y un copete de hojas verdes.
// Está acostada en diagonal, con la punta hacia el frente.

import { Group } from 'three';
import { COLORES } from '../escena3d/materiales.ts';
import { formaDeTorno, pieza } from '../escena3d/piezas3d.ts';
import { crearHojaLarga } from './hojas.ts';

/** Qué tan abierta sale cada hoja del copete, en radianes. */
const ABERTURAS_DEL_COPETE = [-0.5, 0, 0.5];
const CUARTO_DE_VUELTA = Math.PI / 2;

/** La zanahoria apoyada en el piso (su base está en y = 0). Mide más o menos 1.1 de largo. */
export function crearZanahoria(): Group {
  const parada = new Group();
  parada.add(pieza(formaDeTorno([[0, 0], [0.06, 0.05], [0.15, 0.4], [0.21, 0.7], [0.17, 0.8], [0, 0.82]]), COLORES.naranja));
  for (const abertura of ABERTURAS_DEL_COPETE) {
    const hoja = crearHojaLarga(0.42, 0.14);
    hoja.position.y = 0.78;
    hoja.rotation.z = abertura;
    parada.add(hoja);
  }

  // La zanahoria se hizo parada (la punta abajo); aquí se acuesta con la punta al frente y se pone en diagonal.
  parada.rotation.order = 'YXZ';
  parada.rotation.x = -CUARTO_DE_VUELTA;
  parada.rotation.y = 0.5;
  parada.position.set(0.28, 0.21, 0.48);
  const zanahoria = new Group();
  zanahoria.add(parada);
  return zanahoria;
}
