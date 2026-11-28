// Quién habla en la lluvia de chiles y cuándo. Doña Igu y Bobby comentan lo que pasa, pero sin encimarse:
// - Lo que importa (el nombre de un chile, la palabra de Bobby) espera su turno: se dice en cuanto acaba
//   la frase anterior, en vez de cortarla. Los chiles del estornudo caen juntos y, sin turnos, cada nombre
//   cortaría al anterior a media palabra.
// - Lo que es puro comentario (nombrar un estorbo) solo se dice si hay calma: si nadie está hablando, no hay
//   nada esperando turno y ya pasó un ratito desde la última frase. Así no se oye un parloteo sin fin.
// - El festejo del final se dice de inmediato: corta lo que suene y olvida lo que esperaba turno.
//
// Quien habla pone su cara de hablar mientras dura su frase.

import type { Marco } from '../comun/marco.ts';
import type { Personaje } from '../comun/personaje.ts';

/** Lo menos que pasa entre el principio de una frase y un comentario nuevo, en tiempo de juego (la pausa no cuenta). */
const PAUSA_MINIMA_ENTRE_FRASES_EN_MILISEGUNDOS = 2000;
/**
 * Cuántas frases pueden esperar turno a la vez. Más que esto ya llegarían tarde (el chile que nombran se
 * atrapó hace rato): esas se dejan pasar.
 */
const FRASES_ESPERANDO_COMO_MAXIMO = 2;

/** Una frase: qué se dice, en qué idioma, la clave de su voz grabada y quién la dice. */
export interface Frase {
  readonly texto: string;
  readonly idioma: 'es' | 'en';
  readonly clave: string;
  readonly quien: Personaje;
}

export interface Voces {
  /**
   * Avisa que algo ya está sonando (por ejemplo, la indicación del principio), para que lo demás espere
   * a que termine.
   */
  esperarA(voz: Promise<void>): void;
  /** Dice la frase en cuanto acabe lo que suena. Si ya esperan demasiadas, esta se deja pasar. */
  decirEnSuTurno(frase: Frase): void;
  /** Dice la frase solo si hay calma. Devuelve si la dijo. */
  decirSiHayCalma(frase: Frase): boolean;
  /** Como `decirSiHayCalma`, pero con una frase en español y otra en inglés. Devuelve si empezó a decirlas. */
  decirEnDosIdiomasSiHayCalma(enEspanol: Frase, enIngles: Frase): boolean;
  /**
   * Dice ya una frase en español y después otra en inglés (normalmente de Bobby), cada quien con su cara
   * de hablar. Corta lo que suene y olvida lo que esperaba turno. Termina cuando acaban las dos.
   */
  decirYaEnDosIdiomas(enEspanol: Frase, enIngles: Frase): Promise<void>;
}

export function crearVoces(marco: Marco): Voces {
  let frasesSonando = 0;
  let frasesEsperando = 0;
  let inicioDeLaUltimaFrase = Number.NEGATIVE_INFINITY;
  /** Termina cuando acaba lo último que se dijo o que espera turno: lo siguiente se encadena aquí. */
  let turnos: Promise<void> = Promise.resolve();
  /** Cambia cada vez que algo se dice de inmediato: lo que esperaba turno de antes ya no se dice. */
  let tanda = 0;

  /** Lleva la cuenta de lo que está sonando mientras dure `voz`. */
  const seguir = (voz: Promise<void>): Promise<void> => {
    frasesSonando += 1;
    inicioDeLaUltimaFrase = marco.milisegundosDeJuego();
    return voz.finally(() => {
      frasesSonando -= 1;
    });
  };
  const hayCalma = (): boolean =>
    frasesSonando === 0 &&
    frasesEsperando === 0 &&
    marco.milisegundosDeJuego() - inicioDeLaUltimaFrase >= PAUSA_MINIMA_ENTRE_FRASES_EN_MILISEGUNDOS;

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

  /** Encadena `decirla` después de lo que suena, salvo que antes se diga algo de inmediato. */
  const esperarTurno = (decirla: () => Promise<void>): void => {
    const tandaAlPedirlo = tanda;
    frasesEsperando += 1;
    turnos = turnos.then(async () => {
      frasesEsperando -= 1;
      if (tandaAlPedirlo !== tanda || marco.senal.aborted) return;
      await decirla();
    });
    // Una voz que falla no debe dejar mudas a las que esperan detrás de ella.
    turnos = turnos.catch(() => undefined);
  };

  return {
    esperarA(voz) {
      const sonando = seguir(voz);
      turnos = turnos.then(() => sonando);
    },
    decirEnSuTurno(frase) {
      if (frasesEsperando >= FRASES_ESPERANDO_COMO_MAXIMO) return;
      esperarTurno(() => decir(frase));
    },
    decirSiHayCalma(frase) {
      if (!hayCalma()) return false;
      esperarTurno(() => decir(frase));
      return true;
    },
    decirEnDosIdiomasSiHayCalma(enEspanol, enIngles) {
      if (!hayCalma()) return false;
      esperarTurno(() => decirEnDosIdiomas(enEspanol, enIngles));
      return true;
    },
    decirYaEnDosIdiomas(enEspanol, enIngles) {
      tanda += 1;
      const frase = decirEnDosIdiomas(enEspanol, enIngles);
      turnos = frase;
      return frase;
    },
  };
}
