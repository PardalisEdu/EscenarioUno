// La voz de la verdulería: dice una frase en español y, cuando termina, el primo Bobby repite
// la palabra clave en inglés. Es la voz del marco (comun/marco.ts) con los nombres que usan las fases.
// Cada frase lleva la clave de su voz grabada (`vo_<quien>_…`): de ella sale quién habla, y con eso su voz.

import type { Marco } from '../comun/marco.ts';

/** Las claves de las voces grabadas de una frase en dos idiomas: la del español y la del inglés (de Bobby). */
export interface ClavesEnDosIdiomas {
  readonly claveEs: string;
  readonly claveEn: string;
}

export interface VozEnDosIdiomas {
  /** Dice una frase en español. Después de que el motor cerró el minijuego ya no dice nada. */
  decir(frase: string, clave: string): void;
  /** Dice la frase en español y, cuando termina, la palabra en inglés. */
  decirEnDosIdiomas(enEspanol: string, enIngles: string, claves: ClavesEnDosIdiomas): Promise<void>;
}

export function crearVozEnDosIdiomas(marco: Marco): VozEnDosIdiomas {
  return {
    decir(frase, clave) {
      void marco.decir(frase, 'es', clave);
    },
    decirEnDosIdiomas(enEspanol, enIngles, claves) {
      return marco.decirEnDosIdiomas(enEspanol, enIngles, claves);
    },
  };
}
