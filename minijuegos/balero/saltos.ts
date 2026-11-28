// Los vuelos del barrilito: el lanzamiento (con el palito yendo a donde apunta el dedo para atraparlo), la caída
// al palito, la caída de lado cuando no se atrapa y el regreso a colgar. Cada vuelo es una promesa que
// termina cuando el barrilito llegó.
//
// Los puntos están en el plano del vaivén (ver juguete.ts): `x` hacia la derecha y `y` hacia arriba,
// desde el nudo del palito cuando la mano está en el centro.

import { animarDurante } from '../comun/animar-durante.ts';
import type { RelojDelJuego } from '../comun/reloj.ts';
import { AMPLITUD_EN_GRADOS, POSICION_ENSARTADO, posicionAlColgar, TOLERANCIA_EN_GRADOS } from './juguete.ts';
import type { Juguete, Punto } from './juguete.ts';
import type { Timon } from './timon.ts';

/** Lo que dura el barrilito en el aire: el tiempo que hay para llevar el palito a donde va a caer. */
const DURACION_DEL_LANZAMIENTO_EN_MILISEGUNDOS = 1300;
const DURACION_DE_LA_CAIDA_AL_PALITO_EN_MILISEGUNDOS = 170;
const DURACION_DE_LA_CAIDA_DE_LADO_EN_MILISEGUNDOS = 620;
const DURACION_AL_SOLTARSE_EN_MILISEGUNDOS = 560;
const DURACION_DEL_REGRESO_AL_CENTRO_EN_MILISEGUNDOS = 320;

/** La altura a la que termina el lanzamiento: justo arriba de la punta del palito. De ahí cae a ensartarse. */
const ALTURA_SOBRE_EL_PALITO = 1.58;
/** Qué tanto se levanta de más la curva del lanzamiento, para que el barrilito suba y luego se le vea bajar. */
const ALTURA_EXTRA_DEL_LANZAMIENTO = 1.5;
/** Lo más que el barrilito se acerca a quien juega, a la mitad de un vuelo. */
const ACERCAMIENTO_AL_LANZARSE = 1.1;
const ACERCAMIENTO_AL_SOLTARSE = 0.5;
const ACERCAMIENTO_AL_CAER_DE_LADO = 0.6;
/** El barrilito da una vuelta entera en el aire y llega derechito, con el hoyo hacia abajo. */
const VUELTA_ENTERA_EN_GRADOS = 360;

/**
 * Si se lanza fuera de la luz, el barrilito cae a un lado del palito: desde esta distancia (apenas afuera
 * de la luz) hasta esta otra (lanzado desde el extremo del vaivén).
 */
const DESVIO_MINIMO_AL_CAER = 0.6;
const DESVIO_MAXIMO_AL_CAER = 1.35;
/** Hasta dónde puede llevar el palito quien juega, hacia cada lado. */
const ALCANCE_DE_LA_MANO = 1.5;
/** Qué tan cerca debe quedar el palito de donde cae el barrilito para atraparlo. Generoso a propósito. */
export const DISTANCIA_PARA_ATRAPARLO = 0.42;

/** La curva con la que el barrilito se suelta del palito se abre hacia un lado y pasa por arriba. */
const APERTURA_AL_SOLTARSE = 1.75;
const ALTURA_AL_SOLTARSE = 2.14;

/** Cómo terminó un lanzamiento. */
export interface FinDelLanzamiento {
  /** Si el palito estaba debajo del barrilito cuando bajó. */
  readonly loAtrapo: boolean;
  /** Dónde bajó el barrilito, de izquierda a derecha. */
  readonly xDondeCayo: number;
  /** Lo más que quien juega movió el palito durante el vuelo, hacia cualquier lado. */
  readonly loMasQueMovioElPalito: number;
}

/** Lo que cambia de un lanzamiento a otro: la ayuda para quien lleva varios sin atraparlo. */
export interface Ayuda {
  /** Qué tan cerca debe quedar el palito de donde cae el barrilito. */
  readonly distanciaParaAtraparlo: number;
  /** Qué tanto de su desvío conserva el barrilito lanzado fuera de la luz (1 = todo; 0.5 = cae a la mitad de lejos). */
  readonly parteDelDesvio: number;
}

export const SIN_AYUDA: Ayuda = { distanciaParaAtraparlo: DISTANCIA_PARA_ATRAPARLO, parteDelDesvio: 1 };

/** Qué parte del camino que le falta recorre el palito en cada cuadro al seguir al dedo: llega rápido, pero sin saltos. */
const PARTE_DEL_CAMINO_POR_CUADRO = 0.25;
/** Los cuadros por segundo para los que está pensada esa parte: con otros, el palito llega igual de rápido. */
const CUADROS_POR_SEGUNDO_DE_REFERENCIA = 60;
const MILISEGUNDOS_POR_SEGUNDO = 1000;

/** De qué lado del palito está un ángulo: 1 = derecha, -1 = izquierda. */
export function ladoDelAngulo(anguloEnGrados: number): number {
  if (anguloEnGrados < 0) return -1;
  return 1;
}

/**
 * Dónde caerá el barrilito lanzado en ese ángulo, de izquierda a derecha. Sirve para saber antes del vuelo
 * si hará falta mover el palito.
 */
export function dondeCae(anguloEnGrados: number, ayuda: Ayuda): number {
  const lejosDelCentro = Math.abs(anguloEnGrados);
  if (lejosDelCentro <= TOLERANCIA_EN_GRADOS) return 0;
  const queTanAfuera = (lejosDelCentro - TOLERANCIA_EN_GRADOS) / (AMPLITUD_EN_GRADOS - TOLERANCIA_EN_GRADOS);
  const desvio = mezclar(DESVIO_MINIMO_AL_CAER, DESVIO_MAXIMO_AL_CAER, Math.min(1, queTanAfuera));
  return ladoDelAngulo(anguloEnGrados) * desvio * ayuda.parteDelDesvio;
}

/**
 * El lanzamiento: el barrilito sale de donde colgaba, sube dando una vuelta y baja. Mientras vuela,
 * la luz marca dónde va a caer y el palito sigue al dedo (o a las flechas). Lanzado dentro de la luz cae
 * justo sobre el palito; lanzado fuera, cae a un lado y hay que llevar el palito hasta ahí.
 */
export async function lanzar(
  juguete: Juguete,
  timon: Timon,
  anguloEnGrados: number,
  ayuda: Ayuda,
  reloj: RelojDelJuego,
): Promise<FinDelLanzamiento> {
  const desde = posicionAlColgar(anguloEnGrados);
  const xDondeCae = dondeCae(anguloEnGrados, ayuda);
  const lado = ladoDelAngulo(anguloEnGrados);
  juguete.senalarDondeCae(xDondeCae);
  timon.empezar();
  let loMasQueMovioElPalito = 0;
  let avanceAnterior = 0;

  await animarDurante(reloj, DURACION_DEL_LANZAMIENTO_EN_MILISEGUNDOS, (avance) => {
    // Los segundos de juego de este cuadro salen de lo que avanzó el vuelo: así el palito también se queda en la pausa.
    const segundos = ((avance - avanceAnterior) * DURACION_DEL_LANZAMIENTO_EN_MILISEGUNDOS) / MILISEGUNDOS_POR_SEGUNDO;
    avanceAnterior = avance;
    timon.avanzar(segundos);
    juguete.moverMano(siguienteLugarDeLaMano(juguete, timon, segundos));
    loMasQueMovioElPalito = Math.max(loMasQueMovioElPalito, Math.abs(juguete.xDeLaMano()));
    juguete.encenderLuz(estaParaAtraparlo(juguete, xDondeCae, ayuda.distanciaParaAtraparlo));

    // Una parábola, como todo lo que se avienta: `avance * (1 - avance)` vale 0 al salir y al llegar, y lo más a la mitad.
    const alturaExtra = ALTURA_EXTRA_DEL_LANZAMIENTO * 4 * avance * (1 - avance);
    const posicion = {
      x: mezclar(desde.x, xDondeCae, avance),
      y: mezclar(desde.y, ALTURA_SOBRE_EL_PALITO, avance) + alturaExtra,
    };
    const giro = mezclar(anguloEnGrados, lado * VUELTA_ENTERA_EN_GRADOS, avance);
    juguete.colocar(posicion, giro, ACERCAMIENTO_AL_LANZARSE * Math.sin(avance * Math.PI));
  });

  const loAtrapo = estaParaAtraparlo(juguete, xDondeCae, ayuda.distanciaParaAtraparlo);
  juguete.senalarDondeCae(undefined);
  juguete.encenderLuz(false);
  return { loAtrapo, xDondeCayo: xDondeCae, loMasQueMovioElPalito };
}

/**
 * A dónde va la mano en este cuadro. Con el dedo, la puntería es directa: el palito corre hacia donde está
 * el dedo, recorriendo cada cuadro una parte de lo que le falta (llega rápido y frena al llegar).
 * Con las flechas, el palito se desliza lo que se movió con ellas.
 */
function siguienteLugarDeLaMano(juguete: Juguete, timon: Timon, segundos: number): number {
  const dedo = timon.dedo();
  if (dedo === undefined) return limitar(timon.desvioConFlechas(), ALCANCE_DE_LA_MANO);

  const destino = limitar(juguete.xDelMundoEnPantalla(dedo.x, dedo.y), ALCANCE_DE_LA_MANO);
  const actual = juguete.xDeLaMano();
  // Lo que queda por recorrer se achica igual en un segundo, sea cual sea la pantalla y sus cuadros por segundo.
  const parteQueQueda = (1 - PARTE_DEL_CAMINO_POR_CUADRO) ** (segundos * CUADROS_POR_SEGUNDO_DE_REFERENCIA);
  return destino + (actual - destino) * parteQueQueda;
}

/** El barrilito, que quedó arriba de la punta del palito, cae y se ensarta. */
export async function caerAlPalito(juguete: Juguete, xDondeCayo: number, reloj: RelojDelJuego): Promise<void> {
  const xDelPalito = juguete.xDeLaMano();
  await volar(juguete, reloj, {
    desde: { x: xDondeCayo, y: ALTURA_SOBRE_EL_PALITO },
    jalandoHacia: { x: xDelPalito, y: ALTURA_SOBRE_EL_PALITO },
    hasta: { x: xDelPalito, y: POSICION_ENSARTADO.y },
    giroInicialEnGrados: 0,
    giroFinalEnGrados: 0,
    acercamiento: 0,
    duracionEnMilisegundos: DURACION_DE_LA_CAIDA_AL_PALITO_EN_MILISEGUNDOS,
  });
}

/**
 * El barrilito no cayó sobre el palito: sigue de largo dando una maroma y queda colgando en el extremo
 * de ese lado, mientras la mano regresa al centro. Devuelve de qué lado quedó (1 = derecha, -1 = izquierda).
 */
export async function caerDeLado(juguete: Juguete, xDondeCayo: number, reloj: RelojDelJuego): Promise<number> {
  const xDeLaManoAlEmpezar = juguete.xDeLaMano();
  const lado = xDondeCayo < xDeLaManoAlEmpezar ? -1 : 1;
  const hasta = posicionAlColgar(lado * AMPLITUD_EN_GRADOS);
  await volar(
    juguete,
    reloj,
    {
      desde: { x: xDondeCayo, y: ALTURA_SOBRE_EL_PALITO },
      jalandoHacia: { x: xDondeCayo + lado * 0.5, y: hasta.y + 1 },
      hasta,
      giroInicialEnGrados: 0,
      giroFinalEnGrados: lado * (VUELTA_ENTERA_EN_GRADOS + AMPLITUD_EN_GRADOS),
      acercamiento: ACERCAMIENTO_AL_CAER_DE_LADO,
      duracionEnMilisegundos: DURACION_DE_LA_CAIDA_DE_LADO_EN_MILISEGUNDOS,
    },
    (avance) => juguete.moverMano(mezclar(xDeLaManoAlEmpezar, 0, avance)),
  );
  return lado;
}

/** Con el barrilito ya ensartado, la mano regresa al centro llevándoselo. */
export async function regresarAlCentro(juguete: Juguete, reloj: RelojDelJuego): Promise<void> {
  const xAlEmpezar = juguete.xDeLaMano();
  await animarDurante(reloj, DURACION_DEL_REGRESO_AL_CENTRO_EN_MILISEGUNDOS, (avance) => {
    const x = mezclar(xAlEmpezar, 0, avance);
    juguete.moverMano(x);
    juguete.colocar({ x, y: POSICION_ENSARTADO.y }, 0);
  });
}

/** El barrilito se suelta del palito y queda colgando en el extremo del lado que se pida, listo para mecerse. */
export async function soltarDelPalito(juguete: Juguete, lado: number, reloj: RelojDelJuego): Promise<void> {
  await volar(juguete, reloj, {
    desde: POSICION_ENSARTADO,
    jalandoHacia: { x: lado * APERTURA_AL_SOLTARSE, y: ALTURA_AL_SOLTARSE },
    hasta: posicionAlColgar(lado * AMPLITUD_EN_GRADOS),
    giroInicialEnGrados: 0,
    giroFinalEnGrados: lado * AMPLITUD_EN_GRADOS,
    acercamiento: ACERCAMIENTO_AL_SOLTARSE,
    duracionEnMilisegundos: DURACION_AL_SOLTARSE_EN_MILISEGUNDOS,
  });
}

function estaParaAtraparlo(juguete: Juguete, xDondeCae: number, distanciaParaAtraparlo: number): boolean {
  return Math.abs(juguete.xDeLaMano() - xDondeCae) <= distanciaParaAtraparlo;
}

/** Un vuelo del barrilito por una curva, de un punto a otro, mientras gira. */
interface Vuelo {
  readonly desde: Punto;
  /** La curva se jala hacia este punto (no pasa por él). */
  readonly jalandoHacia: Punto;
  readonly hasta: Punto;
  readonly giroInicialEnGrados: number;
  readonly giroFinalEnGrados: number;
  /** Lo más que se acerca a quien juega, a la mitad del vuelo. */
  readonly acercamiento: number;
  readonly duracionEnMilisegundos: number;
}

/** `antesDeCadaCuadro` sirve para mover algo más al mismo tiempo (por ejemplo, la mano). */
async function volar(juguete: Juguete, reloj: RelojDelJuego, vuelo: Vuelo, antesDeCadaCuadro?: (avance: number) => void): Promise<void> {
  await animarDurante(reloj, vuelo.duracionEnMilisegundos, (avance) => {
    antesDeCadaCuadro?.(avance);
    const giro = mezclar(vuelo.giroInicialEnGrados, vuelo.giroFinalEnGrados, avance);
    // El seno va de 0 a 1 y de vuelta a 0: el barrilito se acerca a media curva y regresa a su plano al llegar.
    const acercamiento = vuelo.acercamiento * Math.sin(avance * Math.PI);
    juguete.colocar(puntoDeLaCurva(vuelo, avance), giro, acercamiento);
  });
}

/** El valor que está entre `inicio` y `fin`, tan avanzado como diga `avance` (de 0 a 1). */
function mezclar(inicio: number, fin: number, avance: number): number {
  return inicio + (fin - inicio) * avance;
}

/** Deja un valor entre `-limite` y `limite`. */
function limitar(valor: number, limite: number): number {
  return Math.max(-limite, Math.min(limite, valor));
}

/**
 * El punto de la curva del vuelo cuando va en `avance` (de 0 a 1). Es una curva de Bézier de tres puntos:
 * se mezclan los dos tramos (desde → jalón, jalón → hasta) y luego se mezclan entre sí.
 * No hace falta entender la fórmula para usarla: empieza en `desde`, termina en `hasta` y se comba hacia el jalón.
 */
function puntoDeLaCurva(vuelo: Vuelo, avance: number): Punto {
  const xDelPrimerTramo = mezclar(vuelo.desde.x, vuelo.jalandoHacia.x, avance);
  const yDelPrimerTramo = mezclar(vuelo.desde.y, vuelo.jalandoHacia.y, avance);
  const xDelSegundoTramo = mezclar(vuelo.jalandoHacia.x, vuelo.hasta.x, avance);
  const yDelSegundoTramo = mezclar(vuelo.jalandoHacia.y, vuelo.hasta.y, avance);
  return {
    x: mezclar(xDelPrimerTramo, xDelSegundoTramo, avance),
    y: mezclar(yDelPrimerTramo, yDelSegundoTramo, avance),
  };
}
