// Las cosas que caen del cielo en el minijuego «Chiles»: cómo se crean, cómo caen dando vueltas y cómo se van.
// Cada cosa es una figura con volumen (los chiles, un jitomate, una flor) con su sombra en el piso,
// que crece cuando la cosa se acerca: así se adivina dónde va a caer.
//
// Las posiciones se guardan como fracciones del «cielo» (0 es arriba o la orilla izquierda; 1 es el piso o la
// orilla derecha). Así el juego se comporta igual en una pantalla grande que en un teléfono.

import type { Group, Mesh, Object3D } from 'three';
import { animarDurante } from '../comun/animar-durante.ts';
import { centrar, sombraDePiso } from '../comun/escena3d/piezas3d.ts';
import { crearChile } from '../comun/modelos/chile.ts';
import { crearFlor } from '../comun/modelos/flor.ts';
import { crearJitomate } from '../comun/modelos/jitomate.ts';
import { crear, enteroAlAzar } from '../comun/piezas.ts';
import type { Cielo } from './cielo.ts';

export type TipoDeChile = 'guajillo' | 'ancho';

export const TIPOS_DE_CHILE: readonly TipoDeChile[] = ['guajillo', 'ancho'];

/** Los dibujos planos de cada chile: se usan en los contadores de arriba. */
export const DIBUJO_DE_CADA_CHILE: Readonly<Record<TipoDeChile, string>> = {
  guajillo: 'item_chile_guajillo',
  ancho: 'item_chile_ancho',
};

/** Cosas del puesto que también salieron volando pero no hacen falta: si caen en la canasta, rebotan. */
const FIGURAS_DE_LOS_ESTORBOS: readonly (() => Object3D)[] = [crearJitomate, () => crearChile('verde'), crearFlor];

/** Cómo se va una cosa: cae dentro de la canasta, rebota en ella o se aplasta en el piso. */
export type Despedida = 'atrapada' | 'rebota' | 'se-va';

/** Dónde aparece una cosa: un poco arriba del cielo, para que entre cayendo y no de golpe. */
const ALTURA_AL_APARECER = -0.12;
/** A esta altura está el piso, donde se dibujan las sombras. */
const ALTURA_DE_LAS_SOMBRAS = 0.95;
/** Las cosas no aparecen pegadas a las orillas: ahí la canasta no alcanza a ponerse debajo. */
const ORILLA_LIBRE_EN_CENTESIMAS = 10;
/** Caída lenta, para 6 años: una cosa tarda entre 5 y 6 segundos en llegar al piso. */
const CAIDA_MINIMA_EN_MILESIMAS_POR_SEGUNDO = 180;
const CAIDA_MAXIMA_EN_MILESIMAS_POR_SEGUNDO = 220;
/** Cada cosa gira como una rueda (el «giro») y además da maromas hacia el frente (el «vuelco»). */
const GIRO_MAXIMO_EN_GRADOS_POR_SEGUNDO = 140;
const VUELCO_MAXIMO_EN_GRADOS_POR_SEGUNDO = 110;
const TAMANO_DE_LAS_COSAS = 1.1;
const RADIO_DE_LA_SOMBRA = 0.5;
/** La sombra se ve de canto, como una raya gorda: esto es lo que mide de alto comparada con su ancho. */
const ALTO_DE_LA_SOMBRA = 0.22;
/** Qué tan chica es la sombra cuando la cosa apenas aparece, comparada con cuando llega al piso. */
const SOMBRA_MAS_CHICA = 0.35;
const GRADOS_POR_RADIAN = 180 / Math.PI;

const DURACION_AL_SER_ATRAPADA_EN_MILISEGUNDOS = 250;
const DURACION_DEL_REBOTE_EN_MILISEGUNDOS = 700;
const DURACION_AL_IRSE_EN_MILISEGUNDOS = 300;
/** El rebote: cuánto se va de lado, qué tan alto sube y cuántas vueltas da, en unidades del mundo. */
const AVANCE_DEL_REBOTE = 1.6;
const ALTURA_DEL_REBOTE = 2;
const VUELTAS_DEL_REBOTE = 1.2;

export interface CosaQueCae {
  /**
   * Un elemento de HTML que no se ve, puesto donde va la cosa. Lo que se dibuja es la figura; el elemento
   * sirve para que una prueba automática (o quien revise el juego) sepa dónde está cada cosa y qué es.
   */
  readonly elemento: HTMLElement;
  /** La figura con volumen que se ve caer. */
  readonly figura: Group;
  readonly sombra: Mesh;
  /** El chile que es, o `null` si es un estorbo. */
  readonly chile: TipoDeChile | null;
  /** Dónde está su centro a lo ancho del cielo, de 0 a 1. No cambia: las cosas caen derecho. */
  readonly x: number;
  /** Altura de su centro, de 0 (arriba) a 1 (el piso). */
  y: number;
  /** Fracción del alto del cielo que baja cada segundo. */
  readonly caidaPorSegundo: number;
  giroEnGrados: number;
  readonly giroPorSegundo: number;
  vuelcoEnGrados: number;
  readonly vuelcoPorSegundo: number;
  /** `true` cuando ya bajó más que la boca de la canasta: ya no se puede atrapar. */
  yaPasoLaCanasta: boolean;
}

/** Suelta una cosa nueva en lo alto del cielo. Con `chile` en `null` suelta un estorbo al azar. */
export function soltarCosa(cielo: Cielo, chile: TipoDeChile | null): CosaQueCae {
  const elemento = crear('div', 'chiles-cosa', cielo.elemento);
  const figura = centrar(figuraDe(chile));
  figura.scale.setScalar(TAMANO_DE_LAS_COSAS);
  const sombra = sombraDePiso(RADIO_DE_LA_SOMBRA);
  // La sombra del piso está acostada; aquí se para de frente y se aplasta, porque el piso se ve de canto.
  sombra.rotation.x = 0;
  cielo.escena3d.mundo.add(figura, sombra);

  const cosa: CosaQueCae = {
    elemento,
    figura,
    sombra,
    chile,
    x: enteroAlAzar(ORILLA_LIBRE_EN_CENTESIMAS, 100 - ORILLA_LIBRE_EN_CENTESIMAS) / 100,
    y: ALTURA_AL_APARECER,
    caidaPorSegundo: enteroAlAzar(CAIDA_MINIMA_EN_MILESIMAS_POR_SEGUNDO, CAIDA_MAXIMA_EN_MILESIMAS_POR_SEGUNDO) / 1000,
    giroEnGrados: enteroAlAzar(0, 359),
    giroPorSegundo: enteroAlAzar(-GIRO_MAXIMO_EN_GRADOS_POR_SEGUNDO, GIRO_MAXIMO_EN_GRADOS_POR_SEGUNDO),
    vuelcoEnGrados: enteroAlAzar(0, 359),
    vuelcoPorSegundo: enteroAlAzar(-VUELCO_MAXIMO_EN_GRADOS_POR_SEGUNDO, VUELCO_MAXIMO_EN_GRADOS_POR_SEGUNDO),
    yaPasoLaCanasta: false,
  };
  elemento.dataset.chile = chile ?? 'estorbo';
  elemento.style.left = `${cosa.x * 100}%`;
  dibujarCosa(cielo, cosa);
  return cosa;
}

/** Hace caer y girar una cosa durante `segundos`. */
export function moverCosa(cielo: Cielo, cosa: CosaQueCae, segundos: number): void {
  cosa.y += cosa.caidaPorSegundo * segundos;
  cosa.giroEnGrados += cosa.giroPorSegundo * segundos;
  cosa.vuelcoEnGrados += cosa.vuelcoPorSegundo * segundos;
  dibujarCosa(cielo, cosa);
}

/** Quita una cosa con un movimiento corto. `senal` se dispara si el minijuego se cierra antes de que termine. */
export async function despedirCosa(cosa: CosaQueCae, despedida: Despedida, senal: AbortSignal): Promise<void> {
  cosa.elemento.remove();
  cosa.sombra.removeFromParent();
  const { figura } = cosa;
  const desde = figura.position.clone();
  const tamano = figura.scale.x;
  const giro = figura.rotation.z;

  if (despedida === 'atrapada') {
    await animarDurante(DURACION_AL_SER_ATRAPADA_EN_MILISEGUNDOS, senal, (avance) => {
      // Se hunde en la canasta haciéndose chiquita.
      figura.position.y = desde.y - 0.5 * avance;
      figura.scale.setScalar(tamano * (1 - 0.7 * avance));
    });
  } else if (despedida === 'rebota') {
    await animarDurante(DURACION_DEL_REBOTE_EN_MILISEGUNDOS, senal, (avance) => {
      // Sale brincando de lado por un arco, dando vueltas, y se achica hasta desaparecer.
      figura.position.x = desde.x + AVANCE_DEL_REBOTE * avance;
      figura.position.y = desde.y + ALTURA_DEL_REBOTE * 4 * avance * (1 - avance);
      figura.rotation.z = giro + VUELTAS_DEL_REBOTE * 2 * Math.PI * avance;
      figura.scale.setScalar(tamano * (1 - 0.8 * avance * avance));
    });
  } else {
    await animarDurante(DURACION_AL_IRSE_EN_MILISEGUNDOS, senal, (avance) => {
      // Se aplasta contra el piso, como una gota.
      figura.scale.set(tamano * (1 + 0.4 * avance), tamano * (1 - 0.8 * avance), tamano);
      figura.position.y = desde.y - 0.3 * avance;
    });
  }
  figura.removeFromParent();
}

function dibujarCosa(cielo: Cielo, cosa: CosaQueCae): void {
  cosa.elemento.style.top = `${cosa.y * 100}%`;
  cosa.figura.position.copy(cielo.lugar(cosa.x, cosa.y));
  cosa.figura.rotation.z = cosa.giroEnGrados / GRADOS_POR_RADIAN;
  cosa.figura.rotation.x = cosa.vuelcoEnGrados / GRADOS_POR_RADIAN;

  cosa.sombra.position.copy(cielo.lugar(cosa.x, ALTURA_DE_LAS_SOMBRAS));
  // Mientras más cerca del piso está la cosa (`y` más cerca de 1), más grande es su sombra.
  const cercaniaAlPiso = Math.min(1, Math.max(0, cosa.y));
  const tamano = SOMBRA_MAS_CHICA + (1 - SOMBRA_MAS_CHICA) * cercaniaAlPiso;
  cosa.sombra.scale.set(tamano, tamano * ALTO_DE_LA_SOMBRA, 1);
}

function figuraDe(chile: TipoDeChile | null): Object3D {
  if (chile !== null) return crearChile(chile);
  const indice = enteroAlAzar(0, FIGURAS_DE_LOS_ESTORBOS.length - 1);
  return FIGURAS_DE_LOS_ESTORBOS[indice]!(); // `indice` siempre está dentro de la lista
}
