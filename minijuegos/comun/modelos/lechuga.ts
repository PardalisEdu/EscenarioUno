// La lechuga con volumen: un corazón claro rodeado de dos vueltas de hojas, como una flor vista desde arriba.
// Hay tres: la fresca, la chiquita (igual pero más chica) y la marchita (amarillenta, caída y con manchas).

import { Group } from 'three';
import type { Object3D } from 'three';
import { COLORES } from '../escena3d/materiales.ts';
import { formaDeBola, pieza } from '../escena3d/piezas3d.ts';

export type TipoDeLechuga = 'fresca' | 'chica' | 'marchita';

/** Cómo es cada tipo de lechuga: sus colores, qué tan abiertas tiene las hojas y su tamaño. */
interface AspectoDeLechuga {
  readonly colorDeAfuera: string;
  readonly colorDeAdentro: string;
  /** Qué tanto se echan hacia afuera las hojas, en radianes: una lechuga fresca las tiene paraditas. */
  readonly caidaDeLasHojas: number;
  /** Qué tan alta es comparada con la fresca: la marchita está aplastada. */
  readonly altura: number;
  readonly tamano: number;
  readonly conManchas: boolean;
}

const ASPECTOS: Readonly<Record<TipoDeLechuga, AspectoDeLechuga>> = {
  fresca: { colorDeAfuera: COLORES.verde, colorDeAdentro: COLORES.verdeClaro, caidaDeLasHojas: 0.5, altura: 1, tamano: 1, conManchas: false },
  chica: { colorDeAfuera: COLORES.verde, colorDeAdentro: COLORES.verdeClaro, caidaDeLasHojas: 0.5, altura: 1, tamano: 0.5, conManchas: false },
  marchita: { colorDeAfuera: '#a39a3c', colorDeAdentro: '#cfc56a', caidaDeLasHojas: 1.05, altura: 0.7, tamano: 0.92, conManchas: true },
};

const HOJAS_DE_AFUERA = 7;
const HOJAS_DE_ADENTRO = 5;
const COLOR_DE_LAS_MANCHAS = '#7a5a26';
const VUELTA_COMPLETA = 2 * Math.PI;

/** Una lechuga apoyada en el piso (su base está en y = 0). Mide más o menos 1 de ancho. */
export function crearLechuga(tipo: TipoDeLechuga): Group {
  const aspecto = ASPECTOS[tipo];
  const lechuga = new Group();

  for (let i = 0; i < HOJAS_DE_AFUERA; i++) {
    lechuga.add(crearHoja({ direccion: (i / HOJAS_DE_AFUERA) * VUELTA_COMPLETA, lejania: 0.3, altura: 0.3, radio: 0.34, caida: aspecto.caidaDeLasHojas, color: aspecto.colorDeAfuera }));
  }
  for (let i = 0; i < HOJAS_DE_ADENTRO; i++) {
    // Media hoja de desfase, para que las de adentro queden entre las de afuera.
    const direccion = ((i + 0.5) / HOJAS_DE_ADENTRO) * VUELTA_COMPLETA;
    lechuga.add(crearHoja({ direccion, lejania: 0.17, altura: 0.4, radio: 0.26, caida: aspecto.caidaDeLasHojas * 0.6, color: aspecto.colorDeAdentro }));
  }
  const corazon = pieza(formaDeBola(0.2), aspecto.colorDeAdentro);
  corazon.position.y = 0.46;
  lechuga.add(corazon);

  if (aspecto.conManchas) {
    for (const [x, y, z] of [[0.38, 0.3, 0.2], [-0.3, 0.26, 0.36], [0.05, 0.3, -0.48]] as const) {
      const mancha = pieza(formaDeBola(0.07), COLOR_DE_LAS_MANCHAS);
      mancha.position.set(x, y, z);
      lechuga.add(mancha);
    }
  }

  lechuga.scale.set(aspecto.tamano, aspecto.tamano * aspecto.altura, aspecto.tamano);
  return lechuga;
}

/** Dónde va una hoja y cómo es. */
interface Hoja {
  /** Hacia qué lado del corazón está, en radianes. */
  readonly direccion: number;
  /** Qué tan lejos del corazón. */
  readonly lejania: number;
  readonly altura: number;
  readonly radio: number;
  /** Qué tanto se echa hacia afuera. */
  readonly caida: number;
  readonly color: string;
}

/** Una hoja: una bola aplastada como tortilla, parada alrededor del corazón y echada hacia afuera. */
function crearHoja(hoja: Hoja): Object3D {
  const figura = pieza(formaDeBola(hoja.radio), hoja.color);
  figura.scale.set(1, 0.85, 0.3);
  figura.position.set(Math.sin(hoja.direccion) * hoja.lejania, hoja.altura, Math.cos(hoja.direccion) * hoja.lejania);
  // Primero se voltea hacia su lado del corazón (giro «y») y luego se echa hacia afuera (giro «x»): ese es el orden 'YXZ'.
  figura.rotation.order = 'YXZ';
  figura.rotation.y = hoja.direccion;
  figura.rotation.x = hoja.caida;
  return figura;
}
