// Lo que el minijuego «Chiles» va recordando mientras se juega la lluvia, y lo que necesitan saber de ello
// las piezas que la acompañan (los festejos, los estornudos).

import type { Marco } from '../comun/marco.ts';
import type { Personaje } from '../comun/personaje.ts';
import { enteroAlAzar } from '../comun/piezas.ts';
import type { Canasta } from './canasta.ts';
import type { Cielo } from './cielo.ts';
import type { Contadores } from './contadores.ts';
import { TIPOS_DE_CHILE } from './lluvia.ts';
import type { CosaQueCae, Estorbo, TipoDeChile } from './lluvia.ts';
import type { Voces } from './voces.ts';

/** Todo lo que cambia mientras se juega la fase. */
export interface Partida {
  readonly marco: Marco;
  /** Se dispara cuando la fase termina: ya no se sueltan cosas ni se escucha al jugador. */
  readonly senalDeLaFase: AbortSignal;
  /** El elemento de toda la escena: ahí vuelan las copias de los chiles hacia los contadores. */
  readonly escena: HTMLElement;
  readonly cielo: Cielo;
  readonly igu: Personaje;
  readonly bobby: Personaje;
  readonly canasta: Canasta;
  readonly contadores: Contadores;
  readonly voces: Voces;
  cosas: CosaQueCae[];
  segundosParaLaSiguienteCosa: number;
  cosasSoltadas: number;
  /** Chiles que hacían falta y se fueron al piso. Solo sirve para las estrellas del final. */
  chilesCaidos: number;
  /** Chiles atrapados seguidos sin que uno se vaya al piso: cada uno suena una nota más aguda. */
  racha: number;
  yaEstornudoOtraVez: boolean;
  /** Los estorbos que Bobby ya nombró en inglés: cada uno se nombra una sola vez. */
  readonly estorbosNombrados: Set<Estorbo>;
  /** Si Doña Igu ya se rio del primer estorbo atrapado. */
  yaSeRioIgu: boolean;
}

/** Solo caen chiles de los que todavía hacen falta: así el final nunca se alarga de más. */
export function elegirUnChileQueFalte(contadores: Contadores): TipoDeChile | null {
  const queFaltan = TIPOS_DE_CHILE.filter((chile) => contadores.falta(chile));
  if (queFaltan.length === 0) return null;
  return queFaltan[enteroAlAzar(0, queFaltan.length - 1)]!; // el índice siempre está dentro de la lista
}
