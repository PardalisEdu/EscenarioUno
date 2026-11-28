// La pista de la manita: una mano que se desliza desde el palito hasta la luz donde va a caer el barrilito.
// Enseña sin palabras el segundo paso del juego («arrastra el palito hasta la luz») a quien lanzó fuera
// de la luz y no movió el palito. Se ve solo mientras el barrilito va por el aire.
//
// Va encima de la escena con volumen, como un dibujo de HTML: el balero le dice en qué píxel queda
// cada punto (`juguete.puntoEnPantalla`). Cómo se desliza está en balero.css (`.balero-pista`).

import type { Marco } from '../comun/marco.ts';
import { crearImagen } from '../comun/piezas.ts';
import type { Juguete } from './juguete.ts';
import { ALTURA_DEL_PISO } from './modelo.ts';

/**
 * A qué altura del plano del vaivén se desliza la manita: un poco arriba de la tarima, debajo del mango.
 * Ahí no tapa ni el barrilito (que va por arriba) ni la luz del piso.
 */
const ALTURA_SOBRE_EL_PISO = 0.75;

export interface Pista {
  /** Enseña la manita yendo del palito (`desdeX`) a la luz (`hastaX`), en unidades del plano del vaivén. */
  mostrar(desdeX: number, hastaX: number): void;
  esconder(): void;
}

export function crearPista(marco: Marco, juguete: Juguete, padre: HTMLElement): Pista {
  const mano = crearImagen(marco.contexto, 'pista_mano', 'balero-pista', padre);
  mano.hidden = true;

  return {
    mostrar(desdeX, hastaX) {
      const altura = ALTURA_DEL_PISO + ALTURA_SOBRE_EL_PISO;
      const desde = juguete.puntoEnPantalla({ x: desdeX, y: altura });
      const hasta = juguete.puntoEnPantalla({ x: hastaX, y: altura });
      mano.style.setProperty('--desde-x', `${desde.x}px`);
      mano.style.setProperty('--hasta-x', `${hasta.x}px`);
      mano.style.top = `${desde.y}px`;
      mano.hidden = false;
    },
    esconder() {
      mano.hidden = true;
    },
  };
}
