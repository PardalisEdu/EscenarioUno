// Las cosas que caen del cielo en el minijuego «Chiles»: cómo se crean, cómo caen dando vueltas y cómo se van.
// Cada cosa es una figura con volumen (los chiles, un jitomate, una flor) con su sombra en el piso,
// que crece cuando la cosa se acerca: así se adivina dónde va a caer.
//
// Casi todo cae derecho desde arriba. Lo que sale con un estornudo de Doña Igu, en cambio, sale disparado
// hacia arriba y de lado, frena, y luego baja igual de despacio que lo demás.
//
// Las posiciones se guardan como fracciones del «cielo» (0 es arriba o la orilla izquierda; 1 es el piso o la
// orilla derecha). Así el juego se comporta igual en una pantalla grande que en un teléfono.

import type { Group, Mesh, Object3D } from 'three';
import { animarDurante } from '../comun/animar-durante.ts';
import type { RelojDelJuego } from '../comun/reloj.ts';
import { centrar, sombraDePiso } from '../comun/escena3d/piezas3d.ts';
import { crearChile } from '../comun/modelos/chile.ts';
import { crearFlor } from '../comun/modelos/flor.ts';
import { crearJitomate } from '../comun/modelos/jitomate.ts';
import { crear, enteroAlAzar } from '../comun/piezas.ts';
import { ALTO_DEL_CIELO } from './cielo.ts';
import type { Cielo } from './cielo.ts';

export type TipoDeChile = 'guajillo' | 'ancho';

export const TIPOS_DE_CHILE: readonly TipoDeChile[] = ['guajillo', 'ancho'];

/** Los dibujos planos de cada chile: se usan en los contadores de arriba. */
export const DIBUJO_DE_CADA_CHILE: Readonly<Record<TipoDeChile, string>> = {
  guajillo: 'item_chile_guajillo',
  ancho: 'item_chile_ancho',
};

/** Cosas del puesto que también salieron volando pero no hacen falta: si caen en la canasta, rebotan. */
export type Estorbo = 'jitomate' | 'verde' | 'flor';
const ESTORBOS: readonly Estorbo[] = ['jitomate', 'verde', 'flor'];
const FIGURA_DE_CADA_ESTORBO: Readonly<Record<Estorbo, () => Object3D>> = {
  jitomate: crearJitomate,
  verde: () => crearChile('verde'),
  flor: crearFlor,
};

/**
 * Cómo se va una cosa: cae dentro de la canasta, rebota en ella, se aplasta en el piso, o hace «puf» y
 * desaparece en el aire (un chile que ya no hace falta porque su contador se llenó).
 */
export type Despedida = 'atrapada' | 'rebota' | 'se-va' | 'puf';

/** Desde dónde sale disparada una cosa con un estornudo, y hasta dónde llega de lado antes de bajar. */
export interface Estornudo {
  /** El lugar de salida, en fracciones del cielo. */
  readonly x: number;
  readonly y: number;
  /** A qué lugar del ancho del cielo llega al frenar de lado. */
  readonly haciaX: number;
}

/** Dónde aparece una cosa: un poco arriba del cielo, para que entre cayendo y no de golpe. */
const ALTURA_AL_APARECER = -0.12;
/** A esta altura está el piso, donde se dibujan las sombras. */
const ALTURA_DE_LAS_SOMBRAS = 0.95;
/** Las cosas no aparecen pegadas a las orillas: ahí la canasta no alcanza a ponerse debajo. */
const ORILLA_LIBRE_EN_CENTESIMAS = 10;
/**
 * Y nunca tan cerca que la orilla las recorte: media cosa de las más largas (el guajillo, acostado), con su
 * contorno, en unidades del mundo. Importa en un cielo angosto, y a la derecha, donde el cielo termina junto a Bobby.
 */
const MEDIO_LARGO_DE_LA_COSA_MAS_LARGA = 0.7;
/** Caída lenta, para 6 años: una cosa tarda entre 5 y 6 segundos en llegar al piso. */
const CAIDA_MINIMA_EN_MILESIMAS_POR_SEGUNDO = 180;
const CAIDA_MAXIMA_EN_MILESIMAS_POR_SEGUNDO = 220;
/** Cada cosa gira como una rueda (el «giro») y además da maromas hacia el frente (el «vuelco»). */
const GIRO_MAXIMO_EN_GRADOS_POR_SEGUNDO = 140;
const VUELCO_MAXIMO_EN_GRADOS_POR_SEGUNDO = 110;
/**
 * La flor es plana: dando maromas, de canto se ve como una raya rosa y deja de parecer flor. Por eso no da
 * maromas: solo gira como rueda, de frente, apenas inclinada hasta tantos grados.
 */
const INCLINACION_MAXIMA_DE_LA_FLOR_EN_GRADOS = 25;
const TAMANO_DE_LAS_COSAS = 1.1;
/**
 * Lo que mide de alto una cosa antes de agrandarla, más o menos: un chile parado mide 1 y uno acostado mucho
 * menos; como van dando vueltas, se toma algo en medio.
 */
const ALTO_COMUN_DE_UNA_COSA = 0.85;
/** Media cosa de alto, en unidades del mundo y en fracción del alto del cielo. */
const MEDIO_ALTO_EN_EL_MUNDO = (TAMANO_DE_LAS_COSAS * ALTO_COMUN_DE_UNA_COSA) / 2;
const MEDIO_ALTO_EN_EL_CIELO = MEDIO_ALTO_EN_EL_MUNDO / ALTO_DEL_CIELO;
/**
 * Cuando el centro de una cosa llega a esta altura, su parte de abajo ya toca su sombra en el piso: ahí deja de
 * caer y se despide. Si se esperara a que llegara su centro, se vería hundiéndose en el piso.
 */
export const ALTURA_A_LA_QUE_TOCA_EL_PISO = ALTURA_DE_LAS_SOMBRAS - MEDIO_ALTO_EN_EL_CIELO;
const RADIO_DE_LA_SOMBRA = 0.5;
/** La sombra se ve de canto, como una raya gorda: esto es lo que mide de alto comparada con su ancho. */
const ALTO_DE_LA_SOMBRA = 0.22;
/** Qué tan chica es la sombra cuando la cosa apenas aparece, comparada con cuando llega al piso. */
const SOMBRA_MAS_CHICA = 0.35;
const GRADOS_POR_RADIAN = 180 / Math.PI;

const DURACION_AL_SER_ATRAPADA_EN_MILISEGUNDOS = 250;
const DURACION_DEL_REBOTE_EN_MILISEGUNDOS = 700;
const DURACION_AL_IRSE_EN_MILISEGUNDOS = 380;
/** Al tocar el piso, la cosa se aplasta hasta quedar de este alto (comparada con el suyo) y se ensancha esto. */
const ALTO_AL_APLASTARSE = 0.2;
const ENSANCHE_AL_APLASTARSE = 0.4;
/** Antes de aplastarse, da un saltito: tanto de alto en unidades del mundo, en esta parte de la despedida. */
const ALTURA_DEL_SALTITO_EN_EL_PISO = 0.25;
const PARTE_DEL_SALTITO = 0.45;
const DURACION_DEL_PUF_EN_MILISEGUNDOS = 320;
/** En el «puf» la cosa se infla tantito antes de desaparecer, como una burbuja que revienta. */
const INFLADA_DEL_PUF = 0.35;
const SUBIDA_DEL_PUF = 0.4;
/**
 * El vuelo del estornudo: con qué rapidez sale hacia arriba (fracción del alto del cielo por segundo),
 * qué tanto la jala el piso y qué tan rápido frena de lado (cada segundo conserva `e` elevado a menos esto).
 */
const SUBIDA_DEL_ESTORNUDO_POR_SEGUNDO = 0.9;
const GRAVEDAD_POR_SEGUNDO_AL_CUADRADO = 1.2;
const FRENADO_DE_LADO_POR_SEGUNDO = 1.6;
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
  /** El estorbo que es, o `null` si es un chile. */
  readonly estorbo: Estorbo | null;
  /** Si salió con un estornudo de Doña Igu (no entra cayendo desde arriba). */
  readonly delEstornudo: boolean;
  /** Dónde está su centro a lo ancho del cielo, de 0 a 1. Solo cambia mientras sale disparada de un estornudo. */
  x: number;
  /** Altura de su centro, de 0 (arriba) a 1 (el piso). */
  y: number;
  /** Fracción del alto del cielo que baja cada segundo cuando ya cae parejo: nunca baja más rápido que esto. */
  readonly caidaPorSegundo: number;
  /** Lo que baja (o sube, si es negativo) y lo que se mueve de lado ahora mismo, en fracciones del cielo por segundo. */
  velocidadHaciaAbajo: number;
  velocidadDeLado: number;
  giroEnGrados: number;
  readonly giroPorSegundo: number;
  vuelcoEnGrados: number;
  readonly vuelcoPorSegundo: number;
  /** `true` cuando ya bajó más que la boca de la canasta: ya no se puede atrapar. */
  yaPasoLaCanasta: boolean;
}

/**
 * Suelta una cosa nueva en lo alto del cielo. Con `chile` en `null` suelta un estorbo al azar.
 * Con `estornudo`, la cosa sale disparada desde ese lugar en vez de entrar cayendo.
 */
export function soltarCosa(cielo: Cielo, chile: TipoDeChile | null, estornudo?: Estornudo): CosaQueCae {
  const elemento = crear('div', 'chiles-cosa', cielo.elemento);
  const estorbo = chile === null ? ESTORBOS[enteroAlAzar(0, ESTORBOS.length - 1)]! : null; // el índice siempre está dentro de la lista
  const figura = centrar(figuraDe(chile, estorbo));
  figura.scale.setScalar(TAMANO_DE_LAS_COSAS);
  const sombra = sombraDePiso(RADIO_DE_LA_SOMBRA);
  // La sombra del piso está acostada; aquí se para de frente y se aplasta, porque el piso se ve de canto.
  sombra.rotation.x = 0;
  cielo.escena3d.mundo.add(figura, sombra);

  const caidaPorSegundo = enteroAlAzar(CAIDA_MINIMA_EN_MILESIMAS_POR_SEGUNDO, CAIDA_MAXIMA_EN_MILESIMAS_POR_SEGUNDO) / 1000;
  const cosa: CosaQueCae = {
    elemento,
    figura,
    sombra,
    chile,
    estorbo,
    delEstornudo: estornudo !== undefined,
    x: estornudo?.x ?? lugarAlAzarALoAncho(cielo),
    y: estornudo?.y ?? ALTURA_AL_APARECER,
    caidaPorSegundo,
    velocidadHaciaAbajo: estornudo === undefined ? caidaPorSegundo : -SUBIDA_DEL_ESTORNUDO_POR_SEGUNDO,
    // Frenando así, lo que avanza de lado en total es su rapidez inicial entre el frenado: sale justo para llegar a `haciaX`.
    velocidadDeLado: estornudo === undefined ? 0 : (estornudo.haciaX - estornudo.x) * FRENADO_DE_LADO_POR_SEGUNDO,
    giroEnGrados: enteroAlAzar(0, 359),
    giroPorSegundo: enteroAlAzar(-GIRO_MAXIMO_EN_GRADOS_POR_SEGUNDO, GIRO_MAXIMO_EN_GRADOS_POR_SEGUNDO),
    ...vuelcoInicial(estorbo),
    yaPasoLaCanasta: false,
  };
  elemento.dataset.chile = chile ?? 'estorbo';
  dibujarCosa(cielo, cosa);
  return cosa;
}

/** Un lugar a lo ancho del cielo (de 0 a 1) donde una cosa puede aparecer sin que la orilla la recorte. */
function lugarAlAzarALoAncho(cielo: Cielo): number {
  const orillaParaNoRecortarla = Math.ceil((MEDIO_LARGO_DE_LA_COSA_MAS_LARGA / cielo.ancho()) * 100);
  const orilla = Math.max(ORILLA_LIBRE_EN_CENTESIMAS, orillaParaNoRecortarla);
  return enteroAlAzar(orilla, 100 - orilla) / 100;
}

/** Hace caer y girar una cosa durante `segundos`. */
export function moverCosa(cielo: Cielo, cosa: CosaQueCae, segundos: number): void {
  // El piso la jala hasta que baja a su paso de siempre; de ahí ya no acelera: todo cae igual de despacio.
  cosa.velocidadHaciaAbajo = Math.min(cosa.caidaPorSegundo, cosa.velocidadHaciaAbajo + GRAVEDAD_POR_SEGUNDO_AL_CUADRADO * segundos);
  cosa.velocidadDeLado *= Math.exp(-FRENADO_DE_LADO_POR_SEGUNDO * segundos);
  cosa.y += cosa.velocidadHaciaAbajo * segundos;
  cosa.x += cosa.velocidadDeLado * segundos;
  cosa.giroEnGrados += cosa.giroPorSegundo * segundos;
  cosa.vuelcoEnGrados += cosa.vuelcoPorSegundo * segundos;
  dibujarCosa(cielo, cosa);
}

/** Quita una cosa con un movimiento corto, en tiempo de juego (`reloj`, normalmente el marco). */
export async function despedirCosa(cosa: CosaQueCae, despedida: Despedida, reloj: RelojDelJuego): Promise<void> {
  cosa.elemento.remove();
  cosa.sombra.removeFromParent();
  const { figura } = cosa;
  const desde = figura.position.clone();
  const tamano = figura.scale.x;
  const giro = figura.rotation.z;

  if (despedida === 'atrapada') {
    await animarDurante(reloj, DURACION_AL_SER_ATRAPADA_EN_MILISEGUNDOS, (avance) => {
      // Se hunde en la canasta haciéndose chiquita.
      figura.position.y = desde.y - 0.5 * avance;
      figura.scale.setScalar(tamano * (1 - 0.7 * avance));
    });
  } else if (despedida === 'rebota') {
    // Brinca hacia el centro del cielo: hacia la orilla, el cielo la recortaría a medio brinco.
    const haciaElCentro = cosa.x > 0.5 ? -1 : 1;
    await animarDurante(reloj, DURACION_DEL_REBOTE_EN_MILISEGUNDOS, (avance) => {
      // Sale brincando de lado por un arco, dando vueltas, y se achica hasta desaparecer.
      figura.position.x = desde.x + haciaElCentro * AVANCE_DEL_REBOTE * avance;
      figura.position.y = desde.y + ALTURA_DEL_REBOTE * 4 * avance * (1 - avance);
      figura.rotation.z = giro - haciaElCentro * VUELTAS_DEL_REBOTE * 2 * Math.PI * avance;
      figura.scale.setScalar(tamano * (1 - 0.8 * avance * avance));
    });
  } else if (despedida === 'puf') {
    await animarDurante(reloj, DURACION_DEL_PUF_EN_MILISEGUNDOS, (avance) => {
      // Se infla y se desinfla hasta nada mientras sube tantito: el seno da la inflada a medio camino.
      const inflada = 1 + INFLADA_DEL_PUF * Math.sin(avance * Math.PI);
      figura.scale.setScalar(tamano * inflada * (1 - avance));
      figura.position.y = desde.y + SUBIDA_DEL_PUF * avance;
    });
  } else {
    await animarDurante(reloj, DURACION_AL_IRSE_EN_MILISEGUNDOS, (avance) => aplastarseEnElPiso(figura, desde.y, tamano, avance));
  }
  figura.removeFromParent();
}

/**
 * Un saltito en el piso y luego se aplasta contra él, como una gota. Se aplasta desde abajo: su parte de abajo
 * se queda sobre el piso y solo baja su parte de arriba, para que nunca se meta en el piso.
 */
function aplastarseEnElPiso(figura: Group, alturaEnElPiso: number, tamano: number, avance: number): void {
  if (avance < PARTE_DEL_SALTITO) {
    const parteDelSalto = avance / PARTE_DEL_SALTITO;
    // Una parábola: vale 0 al despegar y al caer, y lo más a la mitad.
    figura.position.y = alturaEnElPiso + ALTURA_DEL_SALTITO_EN_EL_PISO * 4 * parteDelSalto * (1 - parteDelSalto);
    return;
  }
  const aplastado = (avance - PARTE_DEL_SALTITO) / (1 - PARTE_DEL_SALTITO);
  const alto = 1 - (1 - ALTO_AL_APLASTARSE) * aplastado;
  figura.scale.set(tamano * (1 + ENSANCHE_AL_APLASTARSE * aplastado), tamano * alto, tamano);
  figura.position.y = alturaEnElPiso - MEDIO_ALTO_EN_EL_MUNDO * (1 - alto);
}

function dibujarCosa(cielo: Cielo, cosa: CosaQueCae): void {
  cosa.elemento.style.top = `${cosa.y * 100}%`;
  cosa.elemento.style.left = `${cosa.x * 100}%`;
  cosa.figura.position.copy(cielo.lugar(cosa.x, cosa.y));
  cosa.figura.rotation.z = cosa.giroEnGrados / GRADOS_POR_RADIAN;
  cosa.figura.rotation.x = cosa.vuelcoEnGrados / GRADOS_POR_RADIAN;

  cosa.sombra.position.copy(cielo.lugar(cosa.x, ALTURA_DE_LAS_SOMBRAS));
  // Mientras más cerca del piso está la cosa (`y` más cerca de 1), más grande es su sombra.
  const cercaniaAlPiso = Math.min(1, Math.max(0, cosa.y));
  const tamano = SOMBRA_MAS_CHICA + (1 - SOMBRA_MAS_CHICA) * cercaniaAlPiso;
  cosa.sombra.scale.set(tamano, tamano * ALTO_DE_LA_SOMBRA, 1);
}

/** Las maromas con que empieza a caer una cosa: cualquiera, menos la flor, que cae de frente (ver arriba). */
function vuelcoInicial(estorbo: Estorbo | null): { vuelcoEnGrados: number; vuelcoPorSegundo: number } {
  if (estorbo === 'flor') {
    return { vuelcoEnGrados: enteroAlAzar(-INCLINACION_MAXIMA_DE_LA_FLOR_EN_GRADOS, INCLINACION_MAXIMA_DE_LA_FLOR_EN_GRADOS), vuelcoPorSegundo: 0 };
  }
  return {
    vuelcoEnGrados: enteroAlAzar(0, 359),
    vuelcoPorSegundo: enteroAlAzar(-VUELCO_MAXIMO_EN_GRADOS_POR_SEGUNDO, VUELCO_MAXIMO_EN_GRADOS_POR_SEGUNDO),
  };
}

function figuraDe(chile: TipoDeChile | null, estorbo: Estorbo | null): Object3D {
  if (chile !== null) return crearChile(chile);
  return FIGURA_DE_CADA_ESTORBO[estorbo ?? 'jitomate']();
}
