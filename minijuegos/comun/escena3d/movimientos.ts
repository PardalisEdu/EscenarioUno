// Movimientos que se repiten en varios minijuegos con figuras de volumen: aparecer creciendo, brincar de un
// lugar a otro, decir que no con un temblor, dar un brinquito de gusto. Cada uno es una promesa que termina
// cuando el movimiento acabó (o antes, si el minijuego se cierra). Van con el reloj del juego (normalmente, el marco):
// en pausa se quedan quietos.

import type { Object3D, Vector3 } from 'three';
import { animarDurante } from '../animar-durante.ts';
import type { RelojDelJuego } from '../reloj.ts';

const DURACION_AL_APARECER_EN_MILISEGUNDOS = 380;
const DURACION_AL_IRSE_EN_MILISEGUNDOS = 300;
const DURACION_DEL_TEMBLOR_EN_MILISEGUNDOS = 400;
const DURACION_DEL_BRINQUITO_EN_MILISEGUNDOS = 350;
/** Cuánto gira hacia cada lado quien dice que no, en radianes (unos 17 grados). */
const GIRO_DEL_TEMBLOR = 0.3;
/** Cuánto crece de más a la mitad de un brinquito de gusto. */
const CRECIDA_DEL_BRINQUITO = 0.18;
/** Al aparecer, la figura se pasa tantito de su tamaño y regresa, como un globo que se infla. */
const REBOTE_AL_APARECER = 1.7;

/**
 * Si quien juega pidió menos movimiento en su dispositivo. Los movimientos que son puro adorno (mecerse,
 * el confeti, girar de aparador) se saltan; los que son parte del juego, no.
 */
export function pideMenosMovimiento(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** La figura aparece creciendo desde nada hasta su tamaño, con un rebotito. */
export function aparecer(figura: Object3D, reloj: RelojDelJuego): Promise<void> {
  const tamanoFinal = figura.scale.x;
  return animarDurante(reloj, DURACION_AL_APARECER_EN_MILISEGUNDOS, (avance) => {
    figura.scale.setScalar(tamanoFinal * conRebote(avance));
  });
}

/** La figura se achica hasta desaparecer y se quita de la escena. */
export async function irse(figura: Object3D, reloj: RelojDelJuego): Promise<void> {
  const tamanoInicial = figura.scale.x;
  await animarDurante(reloj, DURACION_AL_IRSE_EN_MILISEGUNDOS, (avance) => {
    // Nunca llega a cero exacto: una figura de tamaño cero le da problemas a las cuentas de la tarjeta de video.
    figura.scale.setScalar(Math.max(0.001, tamanoInicial * (1 - avance)));
  });
  figura.removeFromParent();
}

/** La figura gira a un lado y al otro, como quien dice que no con la cabeza, y queda como estaba. */
export function decirQueNo(figura: Object3D, reloj: RelojDelJuego): Promise<void> {
  const giroInicial = figura.rotation.y;
  return animarDurante(reloj, DURACION_DEL_TEMBLOR_EN_MILISEGUNDOS, (avance) => {
    // Va y viene dos veces, cada vez con menos fuerza.
    figura.rotation.y = giroInicial + GIRO_DEL_TEMBLOR * Math.sin(avance * 4 * Math.PI) * (1 - avance);
  });
}

/** Un brinquito de gusto: la figura crece tantito y regresa a su tamaño. */
export function brinquito(figura: Object3D, reloj: RelojDelJuego): Promise<void> {
  const tamano = figura.scale.x;
  return animarDurante(reloj, DURACION_DEL_BRINQUITO_EN_MILISEGUNDOS, (avance) => {
    figura.scale.setScalar(tamano * (1 + CRECIDA_DEL_BRINQUITO * Math.sin(avance * Math.PI)));
  });
}

/** Un brinco de un lugar a otro. */
export interface Brinco {
  /** A dónde llega. */
  readonly hasta: Vector3;
  /** Qué tan alto sube de más, a la mitad del camino. */
  readonly altura: number;
  /** Cuántas vueltas da en el aire. */
  readonly vueltas: number;
  /** El tamaño con el que llega, comparado con el que tenía: 1 llega igual; 0.4, bastante más chica. */
  readonly tamanoAlLlegar: number;
  readonly duracionEnMilisegundos: number;
}

/** La figura brinca desde donde está hasta otro lugar, por un arco, dando vueltas. */
export function brincarHasta(figura: Object3D, brinco: Brinco, reloj: RelojDelJuego): Promise<void> {
  const desde = figura.position.clone();
  const tamanoInicial = figura.scale.x;
  const giroInicial = figura.rotation.x;
  return animarDurante(reloj, brinco.duracionEnMilisegundos, (avance) => {
    figura.position.lerpVectors(desde, brinco.hasta, avance);
    // `avance * (1 - avance)` vale 0 al salir y al llegar, y lo más a la mitad: eso dibuja el arco.
    figura.position.y += brinco.altura * 4 * avance * (1 - avance);
    figura.rotation.x = giroInicial + brinco.vueltas * 2 * Math.PI * avance;
    figura.scale.setScalar(tamanoInicial * (1 + (brinco.tamanoAlLlegar - 1) * avance));
  });
}

/**
 * Convierte un avance parejo (de 0 a 1) en uno que se pasa tantito de 1 y regresa: el «rebote» de las cosas
 * que aparecen de golpe. No hace falta entender la fórmula: empieza en 0, termina en 1 y a medio camino se pasa.
 */
function conRebote(avance: number): number {
  const loQueFalta = avance - 1;
  return 1 + (REBOTE_AL_APARECER + 1) * loQueFalta ** 3 + REBOTE_AL_APARECER * loQueFalta ** 2;
}
