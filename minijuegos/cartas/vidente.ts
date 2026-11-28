// Madame Lula mirando el futuro: mientras dura una visión cierra los ojos (su dibujo `lula_ve`) y se mece.
//
// Las caras de un personaje (comun/personaje.ts) se turnan: el gesto más nuevo es el que manda. Aquí la pose de
// ver se pone como un gesto que no se acaba solo, y al terminar la visión se quita con un gesto instantáneo del
// dibujo de reposo. Solo la visión más nueva puede quitarla: si mientras tanto empezó otra, esa sigue.

import type { Personaje } from '../comun/personaje.ts';

const DIBUJO_DE_LULA = 'spr_lula';
const DIBUJO_DE_LULA_VIENDO = 'lula_ve';
/** Más de lo que dura cualquier visión: la pose se quita a mano al terminar, no por tiempo. */
const DURACION_MAXIMA_DE_UNA_VISION_EN_MILISEGUNDOS = 60000;
const CLASE_MIENTRAS_VE = 'cartas-lula-viendo';

export interface Vidente {
  /** Pone a Madame Lula a ver el futuro mientras la promesa no termine. */
  verMientras<Valor>(promesa: Promise<Valor>): Promise<Valor>;
}

export function crearVidente(lula: Personaje): Vidente {
  let visionMasNueva = 0;
  return {
    async verMientras(promesa) {
      visionMasNueva += 1;
      const miVision = visionMasNueva;
      void lula.gesticular(DIBUJO_DE_LULA_VIENDO, DURACION_MAXIMA_DE_UNA_VISION_EN_MILISEGUNDOS);
      lula.elemento.classList.add(CLASE_MIENTRAS_VE);
      try {
        return await promesa;
      } finally {
        if (miVision === visionMasNueva) {
          lula.elemento.classList.remove(CLASE_MIENTRAS_VE);
          void lula.gesticular(DIBUJO_DE_LULA, 0);
        }
      }
    },
  };
}
