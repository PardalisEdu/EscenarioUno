// Un manojo de orégano con volumen, como su dibujo (item_oregano): tres ramitas paradas, abiertas en abanico
// hacia los lados, con hojitas chiquitas que se alternan a cada lado del tallo, amarradas abajo con una cinta rosa.
//
// Va parado a propósito: acostado y con hojas grandes y redondas, desde arriba se veía como un rábano
// (una bola rosa con hojas), y en la verdulería se juega a encontrar cada cosa por su dibujo.

import { Group, Vector3 } from 'three';
import { COLORES } from '../escena3d/materiales.ts';
import { formaDeBola, formaDeTorno, formaDeTubo, pieza } from '../escena3d/piezas3d.ts';

/** Los dos verdes de las hojitas del dibujo: se alternan para que cada hojita se distinga de su vecina. */
const COLORES_DE_LAS_HOJITAS = ['#8fb04a', '#a5c25a'] as const;
const COLOR_DE_LAS_RAMITAS = '#5a7a2a';
/** Hacia qué lado se abre cada ramita, en radianes (0 es derecho hacia arriba); un poco más que en el dibujo (unos 20°), para que no se encimen. */
const ABERTURAS_DE_LAS_RAMITAS = [-0.36, 0, 0.36];
/** Las ramitas se echan tantito para atrás: así, vista desde arriba, la mesa deja ver los tallos. */
const INCLINACION_HACIA_ATRAS = -0.25;
const LARGO_DE_UNA_RAMITA = 1;
const GROSOR_DEL_TALLO = 0.025;
/** Dónde empiezan las hojitas, medido desde la base de la ramita: abajo queda el tallo pelón con la cinta. */
const ALTURA_DE_LA_PRIMERA_HOJITA = 0.38;
const HOJITAS_POR_RAMITA = 8;
const RADIO_DE_UNA_HOJITA = 0.085;
/** Qué tan lejos del tallo queda cada hojita y qué tan inclinada (en radianes), como las del dibujo. */
const SEPARACION_DE_LA_HOJITA = 0.075;
const GIRO_DE_LA_HOJITA = 0.52;
const RADIO_DE_LA_PUNTA = 0.07;
/** La cinta que amarra el manojo: delgada, alrededor de los tallos y arriba del piso, para que no parezca una bola. */
const ALTURA_DE_LA_CINTA = 0.26;
const RADIO_DE_LA_CINTA = 0.085;
const ALTO_DE_LA_CINTA = 0.07;

/** El manojo apoyado en el piso (su base está en y = 0). Mide más o menos 1 de alto y casi 1 de ancho. */
export function crearOregano(): Group {
  const manojo = new Group();
  for (const abertura of ABERTURAS_DE_LAS_RAMITAS) {
    const ramita = crearRamita();
    ramita.rotation.order = 'XZY';
    ramita.rotation.x = INCLINACION_HACIA_ATRAS;
    ramita.rotation.z = abertura;
    manojo.add(ramita);
  }
  manojo.add(crearCinta());
  return manojo;
}

/** Una ramita parada, con su base en el origen: el tallo, sus hojitas alternadas y una hojita en la punta. */
function crearRamita(): Group {
  const ramita = new Group();
  const tallo = formaDeTubo([new Vector3(0, 0, 0), new Vector3(0, LARGO_DE_UNA_RAMITA, 0)], GROSOR_DEL_TALLO);
  ramita.add(pieza(tallo, COLOR_DE_LAS_RAMITAS));
  const tramoConHojitas = LARGO_DE_UNA_RAMITA - ALTURA_DE_LA_PRIMERA_HOJITA - RADIO_DE_LA_PUNTA;
  for (let i = 0; i < HOJITAS_POR_RAMITA; i++) {
    const color = COLORES_DE_LAS_HOJITAS[i % COLORES_DE_LAS_HOJITAS.length]!; // el índice siempre está dentro de la lista
    const hojita = pieza(formaDeBola(RADIO_DE_UNA_HOJITA), color);
    // Una elipse aplanada, no una bola: así se ve como hojita y no como fruta.
    hojita.scale.set(1.1, 0.6, 0.4);
    // Una a la izquierda, una a la derecha, y cada vez más arriba; cada una apunta hacia afuera y para arriba.
    const lado = i % 2 === 0 ? -1 : 1;
    const altura = ALTURA_DE_LA_PRIMERA_HOJITA + (i / (HOJITAS_POR_RAMITA - 1)) * tramoConHojitas;
    hojita.position.set(lado * SEPARACION_DE_LA_HOJITA, altura, 0);
    hojita.rotation.z = -lado * GIRO_DE_LA_HOJITA;
    ramita.add(hojita);
  }
  const punta = pieza(formaDeBola(RADIO_DE_LA_PUNTA), COLORES_DE_LAS_HOJITAS[1]);
  punta.scale.set(0.8, 1, 0.5);
  punta.position.y = LARGO_DE_UNA_RAMITA;
  ramita.add(punta);
  return ramita;
}

/** Un cilindro chaparro alrededor de los tallos, del rosa de la cinta del dibujo. */
function crearCinta(): Group {
  const cinta = new Group();
  const mitad = ALTO_DE_LA_CINTA / 2;
  const forma = formaDeTorno([[0, -mitad], [RADIO_DE_LA_CINTA, -mitad], [RADIO_DE_LA_CINTA, mitad], [0, mitad]], false);
  const pedazo = pieza(forma, COLORES.rosaMexicano);
  pedazo.position.y = ALTURA_DE_LA_CINTA;
  cinta.add(pedazo);
  return cinta;
}
