// Quién habla en la lluvia de chiles y cuándo. Doña Igu y Bobby comentan lo que pasa, pero sin encimarse:
// lo que es puro comentario (nombrar un estorbo) solo se dice si hay calma, es decir, si nadie está hablando
// y ya pasó un ratito desde la última frase. Así quien juega no oye un parloteo sin fin mientras atrapa.
//
// Quien habla pone su cara de hablar mientras dura su frase.

import type { Marco } from '../comun/marco.ts';
import type { Personaje } from '../comun/personaje.ts';

/** Lo menos que pasa entre el principio de una frase y un comentario nuevo. */
const PAUSA_MINIMA_ENTRE_FRASES_EN_MILISEGUNDOS = 2000;

/** Una frase: qué se dice, en qué idioma, la clave de su voz grabada y quién la dice. */
export interface Frase {
  readonly texto: string;
  readonly idioma: 'es' | 'en';
  readonly clave: string;
  readonly quien: Personaje;
}

export interface Voces {
  /** Dice la frase ya, aunque corte la anterior. Termina cuando acaba. */
  decir(frase: Frase): Promise<void>;
  /** Dice la frase solo si hay calma. Devuelve si la dijo. */
  decirSiHayCalma(frase: Frase): boolean;
  /**
   * Dice una frase en español y después otra en inglés (normalmente de Bobby), cada quien con su cara de hablar.
   * Si alguien más habla en medio, la segunda ya no se dice. Termina cuando acaban las dos.
   */
  decirEnDosIdiomas(enEspanol: Frase, enIngles: Frase): Promise<void>;
  /** Como `decirEnDosIdiomas`, pero solo si hay calma. Devuelve si empezó a decirlas. */
  decirEnDosIdiomasSiHayCalma(enEspanol: Frase, enIngles: Frase): boolean;
}

export function crearVoces(marco: Marco): Voces {
  let frasesSonando = 0;
  let inicioDeLaUltimaFrase = Number.NEGATIVE_INFINITY;

  /** Lleva la cuenta de lo que está sonando mientras dure `voz`. */
  const seguir = (voz: Promise<void>): Promise<void> => {
    frasesSonando += 1;
    inicioDeLaUltimaFrase = performance.now();
    return voz.finally(() => {
      frasesSonando -= 1;
    });
  };
  const hayCalma = (): boolean =>
    frasesSonando === 0 && performance.now() - inicioDeLaUltimaFrase >= PAUSA_MINIMA_ENTRE_FRASES_EN_MILISEGUNDOS;

  const decir = (frase: Frase): Promise<void> => {
    const voz = seguir(marco.decir(frase.texto, frase.idioma, frase.clave));
    return frase.quien.hablarMientras(voz);
  };

  const decirEnDosIdiomas = async (enEspanol: Frase, enIngles: Frase): Promise<void> => {
    let avisarQueEmpiezaElIngles: () => void = () => {};
    let seDiceElIngles = false;
    const empiezaElIngles = new Promise<void>((avisar) => {
      avisarQueEmpiezaElIngles = () => {
        seDiceElIngles = true;
        avisar();
      };
    });
    const voz = seguir(
      marco.decirEnDosIdiomas(enEspanol.texto, enIngles.texto, {
        claveEs: enEspanol.clave,
        claveEn: enIngles.clave,
        alDecirIngles: avisarQueEmpiezaElIngles,
      }),
    );
    // Quien dice el español habla hasta que empieza el inglés (o hasta el final, si el inglés no llega).
    void enEspanol.quien.hablarMientras(Promise.race([empiezaElIngles, voz]));
    await Promise.race([empiezaElIngles, voz]);
    if (seDiceElIngles) void enIngles.quien.hablarMientras(voz);
    await voz;
  };

  return {
    decir,
    decirSiHayCalma(frase) {
      if (!hayCalma()) return false;
      void decir(frase);
      return true;
    },
    decirEnDosIdiomas,
    decirEnDosIdiomasSiHayCalma(enEspanol, enIngles) {
      if (!hayCalma()) return false;
      void decirEnDosIdiomas(enEspanol, enIngles);
      return true;
    },
  };
}
