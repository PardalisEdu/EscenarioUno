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
const RADIO_DE_LAS_HOJAS_DE_AFUERA = 0.34;
const COLOR_DE_LAS_MANCHAS = '#7a5a26';
/** Las hojas de afuera que llevan una mancha en la lechuga marchita: una sí y una no, para repartirlas alrededor. */
const HOJAS_CON_MANCHA = [0, 2, 4];
/** El radio de una mancha, comparado con el de su hoja. */
const TAMANO_DE_LA_MANCHA = 0.3;
/** A qué altura de su hoja va la mancha, comparada con el radio de la hoja (cerca de la punta, que es lo que no tapan las hojas de adentro). */
const ALTURA_DE_LA_MANCHA_EN_LA_HOJA = 0.68;
const VUELTA_COMPLETA = 2 * Math.PI;

/** Una lechuga apoyada en el piso (su base está en y = 0). Mide más o menos 1 de ancho. */
export function crearLechuga(tipo: TipoDeLechuga): Group {
  const aspecto = ASPECTOS[tipo];
  const lechuga = new Group();

  for (let i = 0; i < HOJAS_DE_AFUERA; i++) {
    const hoja = crearHoja({ direccion: (i / HOJAS_DE_AFUERA) * VUELTA_COMPLETA, lejania: 0.3, altura: 0.3, radio: RADIO_DE_LAS_HOJAS_DE_AFUERA, caida: aspecto.caidaDeLasHojas, color: aspecto.colorDeAfuera });
    if (aspecto.conManchas && HOJAS_CON_MANCHA.includes(i)) {
      hoja.add(crearMancha(RADIO_DE_LAS_HOJAS_DE_AFUERA));
    }
    lechuga.add(hoja);
  }
  for (let i = 0; i < HOJAS_DE_ADENTRO; i++) {
    // Media hoja de desfase, para que las de adentro queden entre las de afuera.
    const direccion = ((i + 0.5) / HOJAS_DE_ADENTRO) * VUELTA_COMPLETA;
    lechuga.add(crearHoja({ direccion, lejania: 0.17, altura: 0.4, radio: 0.26, caida: aspecto.caidaDeLasHojas * 0.6, color: aspecto.colorDeAdentro }));
  }
  const corazon = pieza(formaDeBola(0.2), aspecto.colorDeAdentro);
  corazon.position.y = 0.46;
  lechuga.add(corazon);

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

/**
 * Una mancha café pegada a la cara de afuera de una hoja. Va como hija de la hoja: así se inclina y se aplasta
 * con ella y siempre queda sobre la hoja, nunca flotando. La hoja es una bola de radio `radioDeLaHoja`; como
 * se echa hacia afuera, la cara que mira al cielo (la que se ve desde enfrente del puesto) es la de −z
 * (ver `crearHoja`): la mancha se pone sobre esa cara, cerca de la punta.
 */
function crearMancha(radioDeLaHoja: number): Object3D {
  const mancha = pieza(formaDeBola(radioDeLaHoja * TAMANO_DE_LA_MANCHA), COLOR_DE_LAS_MANCHAS);
  const altura = radioDeLaHoja * ALTURA_DE_LA_MANCHA_EN_LA_HOJA;
  const sobreLaCara = Math.sqrt(radioDeLaHoja ** 2 - altura ** 2);
  mancha.position.set(0, altura, -sobreLaCara);
  return mancha;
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
