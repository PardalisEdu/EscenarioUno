// La inclinación del boleto de la «Rascadita»: el boleto se ladea tantito hacia donde está el dedo (o el ratón),
// como una tarjeta que se sostiene en la mano. Aquí solo se calcula cuánto; quien lo ladea es el CSS
// (`rascadita-boleto` en rascadita.css), que lee las dos variables que se le ponen.

import type { Marco } from '../comun/marco.ts';

/** Lo más que se ladea el boleto hacia cada lado, en grados. Poquito: lo justo para que se sienta con cuerpo. */
const INCLINACION_MAXIMA_EN_GRADOS = 9;
const VARIABLE_DEL_GIRO_HACIA_LOS_LADOS = '--rascadita-giro-a-los-lados';
const VARIABLE_DEL_GIRO_HACIA_ARRIBA = '--rascadita-giro-hacia-arriba';

/** Hace que `boleto` se ladee siguiendo al dedo mientras este se mueva sobre `escena`. */
export function ladearConElDedo(marco: Marco, escena: HTMLElement, boleto: HTMLElement): void {
  escena.addEventListener(
    'pointermove',
    (evento) => {
      // Se mide contra la escena y no contra el boleto: el boleto cambia de forma al ladearse y temblaría.
      const orillas = escena.getBoundingClientRect();
      const aLosLados = desdeElCentro(evento.clientX - orillas.left, orillas.width);
      const haciaAbajo = desdeElCentro(evento.clientY - orillas.top, orillas.height);
      boleto.style.setProperty(VARIABLE_DEL_GIRO_HACIA_LOS_LADOS, `${aLosLados * INCLINACION_MAXIMA_EN_GRADOS}deg`);
      // Con el dedo abajo, la orilla de abajo del boleto se acerca: eso es girar «hacia arriba» en negativo.
      boleto.style.setProperty(VARIABLE_DEL_GIRO_HACIA_ARRIBA, `${-haciaAbajo * INCLINACION_MAXIMA_EN_GRADOS}deg`);
    },
    { signal: marco.senal },
  );
  escena.addEventListener(
    'pointerleave',
    () => {
      // Sin dedo encima, el boleto regresa a su postura de descanso (la que dice el CSS).
      boleto.style.removeProperty(VARIABLE_DEL_GIRO_HACIA_LOS_LADOS);
      boleto.style.removeProperty(VARIABLE_DEL_GIRO_HACIA_ARRIBA);
    },
    { signal: marco.senal },
  );
}

/** Convierte una posición dentro de un tramo en un número de -1 (un extremo) a 1 (el otro); 0 es el centro. */
function desdeElCentro(posicion: number, largo: number): number {
  if (largo === 0) return 0;
  return Math.max(-1, Math.min(1, (posicion / largo) * 2 - 1));
}
