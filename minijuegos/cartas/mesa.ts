// La mesa de Madame Lula: lo que comparten las tres cartas mientras se juega (quién habla, qué se ha visto,
// la palomita para seguir) y la carta boca abajo que brinca para invitar cuando nadie toca nada.

import type { Marco } from '../comun/marco.ts';
import type { Personaje } from '../comun/personaje.ts';
import { animar } from '../comun/piezas.ts';
import type { Vidente } from './vidente.ts';

/** Tras este rato sin tocar nada, una carta boca abajo brinca tantito para invitar a voltearla. */
const TIEMPO_PARA_INVITAR_EN_MILISEGUNDOS = 6000;
const CLASE_DE_LA_CARTA_VOLTEADA = 'cartas-carta-volteada';

export interface Mesa {
  readonly marco: Marco;
  readonly escena: HTMLElement;
  readonly lula: Personaje;
  readonly vidente: Vidente;
  readonly bobby: Personaje;
  readonly seguir: HTMLButtonElement;
  readonly cartas: HTMLButtonElement[];
  /** Los dibujos y las palabras en inglés de los símbolos ya vistos, en el orden en que se voltearon. */
  readonly simbolosVistos: string[];
  readonly palabrasVistas: string[];
  /** Cuenta las voces que empiezan: si cambió mientras se esperaba, otra carta ya tomó la palabra. */
  turnoDeVoz: number;
  /** Apaga la espera que hará brincar una carta boca abajo, si hay una pendiente. Cuenta tiempo de juego: en pausa no corre. */
  invitacion: AbortController | undefined;
  /**
   * Hay una carta en el suspenso del «veo, veo». Mientras tanto las otras no se voltean: si se pudiera, la
   * primera se voltearía callada, sin que nadie oyera su fortuna ni su palabra en inglés.
   */
  volteandoUna: boolean;
  /** Ya se tocó la palomita: nada de la mesa vuelve a moverse ni a hablar detrás de la tarjeta del final. */
  seTermino: boolean;
}

/** Deja de esperar para invitar (alguien tocó algo, o ya se va a seguir). */
export function cancelarLaInvitacion(mesa: Mesa): void {
  mesa.invitacion?.abort();
  mesa.invitacion = undefined;
}

/** Programa el brinquito de una carta boca abajo; se repite mientras nadie toque nada y queden cartas. */
export function programarLaInvitacion(mesa: Mesa): void {
  cancelarLaInvitacion(mesa);
  if (mesa.marco.senal.aborted || mesa.seTermino) return;
  const invitacion = new AbortController();
  mesa.invitacion = invitacion;
  void mesa.marco.esperar(TIEMPO_PARA_INVITAR_EN_MILISEGUNDOS, invitacion.signal).then(() => {
    if (invitacion.signal.aborted || mesa.marco.senal.aborted) return;
    const bocaAbajo = mesa.cartas.filter((carta) => !carta.classList.contains(CLASE_DE_LA_CARTA_VOLTEADA));
    const elegida = bocaAbajo[Math.floor(mesa.marco.contexto.azar() * bocaAbajo.length)];
    if (elegida === undefined) return;
    animar(elegida, 'cartas-carta-invita');
    programarLaInvitacion(mesa);
  });
}

/** Ya se oyó una fortuna completa: aparece la palomita para seguir. */
export function habilitarLaPalomita(mesa: Mesa): void {
  if (mesa.marco.senal.aborted || mesa.seTermino) return;
  mesa.seguir.disabled = false;
  actualizarElLatido(mesa);
}

/** La palomita (si ya apareció) late cuando ya no quedan cartas por voltear: es hora de seguir. */
export function actualizarElLatido(mesa: Mesa): void {
  if (mesa.seTermino) return;
  const todasVolteadas = mesa.cartas.every((carta) => carta.classList.contains(CLASE_DE_LA_CARTA_VOLTEADA));
  mesa.seguir.classList.toggle('mj-latir', todasVolteadas && !mesa.seguir.disabled);
}

export function estaVolteada(carta: HTMLButtonElement): boolean {
  return carta.classList.contains(CLASE_DE_LA_CARTA_VOLTEADA);
}

/** La deja volteada: boca arriba y de pie (cartas.css). */
export function marcarComoVolteada(carta: HTMLButtonElement): void {
  carta.classList.add(CLASE_DE_LA_CARTA_VOLTEADA);
}
