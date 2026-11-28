// Quién habla en la «Rascadita»: Don Tlacua dice la frase en español con su cara de hablar y, cuando termina,
// Bobby brinca y la nombra en inglés. Cada quien mueve la boca solo mientras es su turno.

import type { Marco } from '../comun/marco.ts';
import type { Personaje } from '../comun/personaje.ts';

/** La clase que hace brincar a Bobby mientras dice su palabra (rascadita.css). */
const CLASE_DE_BOBBY_QUE_BRINCA = 'rascadita-bobby-brinca';

export interface FraseEnDosIdiomas {
  readonly enEspanol: string;
  readonly enIngles: string;
  readonly claveEs: string;
  readonly claveEn: string;
}

/** Don Tlacua dice `frase.enEspanol` y Bobby `frase.enIngles`. Termina cuando acaba el inglés. */
export async function decirConBobby(marco: Marco, tlacua: Personaje, bobby: Personaje, frase: FraseEnDosIdiomas): Promise<void> {
  // Las caras de hablar duran lo que dure cada voz: se apagan al cumplirse estas promesas.
  let terminoElEspanol: () => void = () => {};
  let terminoElIngles: () => void = () => {};
  void tlacua.hablarMientras(new Promise<void>((cumplir) => (terminoElEspanol = cumplir)));
  try {
    await marco.decirEnDosIdiomas(frase.enEspanol, frase.enIngles, {
      claveEs: frase.claveEs,
      claveEn: frase.claveEn,
      alDecirIngles: () => {
        terminoElEspanol();
        bobby.elemento.classList.add(CLASE_DE_BOBBY_QUE_BRINCA);
        void bobby.hablarMientras(new Promise<void>((cumplir) => (terminoElIngles = cumplir)));
      },
    });
  } finally {
    terminoElEspanol();
    terminoElIngles();
    bobby.elemento.classList.remove(CLASE_DE_BOBBY_QUE_BRINCA);
  }
}
