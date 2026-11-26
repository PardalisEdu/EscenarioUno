// Un manojo de orégano con volumen: varias ramitas llenas de hojitas, amarradas con un listón rosa.
// Está acostado, con las ramitas abiertas en abanico hacia atrás.

import { Group, Mesh, TorusGeometry, Vector3 } from 'three';
import { COLORES, colorPlano, contornoDeTinta } from '../escena3d/materiales.ts';
import { formaDeBola, formaDeTubo, pieza } from '../escena3d/piezas3d.ts';

const COLOR_DE_LAS_HOJITAS = '#8fb04a';
const COLOR_DE_LAS_RAMITAS = '#5d7f2c';
/** Hacia dónde se abre cada ramita, en radianes (0 es derecho hacia atrás). */
const DIRECCIONES_DE_LAS_RAMITAS = [-0.6, -0.2, 0.2, 0.6];
const HOJITAS_POR_RAMITA = 4;
const LARGO_DE_UNA_RAMITA = 0.85;
const CUARTO_DE_VUELTA = Math.PI / 2;

/** El manojo apoyado en el piso (su base está en y = 0). Mide más o menos 1 de ancho. */
export function crearOregano(): Group {
  const manojo = new Group();
  for (const direccion of DIRECCIONES_DE_LAS_RAMITAS) {
    const ramita = crearRamita();
    // Se acuesta hacia atrás y se abre hacia su lado del abanico.
    ramita.rotation.order = 'YXZ';
    ramita.rotation.x = -CUARTO_DE_VUELTA * 0.82;
    ramita.rotation.y = direccion;
    ramita.position.set(0, 0.12, 0.42);
    manojo.add(ramita);
  }

  const forma = new TorusGeometry(0.1, 0.05, 8, 16);
  const liston = new Mesh(forma, colorPlano(COLORES.rosaMexicano));
  liston.add(new Mesh(forma, contornoDeTinta()));
  liston.position.set(0, 0.13, 0.36);
  manojo.add(liston);
  return manojo;
}

/** Una ramita parada, con su base en el origen: el tallo y sus hojitas, que se alternan a los lados. */
function crearRamita(): Group {
  const ramita = new Group();
  ramita.add(pieza(formaDeTubo([new Vector3(0, 0, 0), new Vector3(0, LARGO_DE_UNA_RAMITA, 0)], 0.022), COLOR_DE_LAS_RAMITAS));
  for (let i = 0; i < HOJITAS_POR_RAMITA; i++) {
    const hojita = pieza(formaDeBola(0.13), COLOR_DE_LAS_HOJITAS);
    hojita.scale.set(1, 0.8, 0.45);
    // Una a la izquierda, una a la derecha, y cada vez más arriba.
    const lado = i % 2 === 0 ? -1 : 1;
    hojita.position.set(lado * 0.1, 0.3 + (i / HOJITAS_POR_RAMITA) * (LARGO_DE_UNA_RAMITA - 0.25), 0.02);
    ramita.add(hojita);
  }
  const punta = pieza(formaDeBola(0.11), COLOR_DE_LAS_HOJITAS);
  punta.position.y = LARGO_DE_UNA_RAMITA;
  ramita.add(punta);
  return ramita;
}
