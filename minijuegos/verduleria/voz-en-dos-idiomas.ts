// La voz de la verdulería: dice una frase en español y, cuando termina, el primo Bobby repite
// la palabra clave en inglés. Es la voz del marco (comun/marco.ts) con los nombres que usan las fases.

import type { Marco } from '../comun/marco.ts';

export interface VozEnDosIdiomas {
  /** Dice una frase en español. Después de que el motor cerró el minijuego ya no dice nada. */
  decir(frase: string): void;
  /** Dice la frase en español y, cuando termina, la palabra en inglés. */
  decirEnDosIdiomas(enEspanol: string, enIngles: string): Promise<void>;
}

export function crearVozEnDosIdiomas(marco: Marco): VozEnDosIdiomas {
  return {
    decir(frase) {
      void marco.decir(frase);
    },
    decirEnDosIdiomas(enEspanol, enIngles) {
      return marco.decirEnDosIdiomas(enEspanol, enIngles);
    },
  };
}
