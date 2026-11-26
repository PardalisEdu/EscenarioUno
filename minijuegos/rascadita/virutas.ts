// Las virutas de la «Rascadita»: pedacitos de plata que saltan de donde pasa el dedo y caen, como cuando
// se rasca un boleto de verdad. El movimiento es de CSS (`rascadita-viruta` en rascadita.css); aquí solo se
// decide cuándo sale cada una y hacia dónde.

import type { Marco } from '../comun/marco.ts';
import { crear, enteroAlAzar } from '../comun/piezas.ts';

/** No sale una viruta en cada movimiento del dedo, sino a lo más cada tanto: serían demasiadas. */
const PAUSA_ENTRE_VIRUTAS_EN_MILISEGUNDOS = 45;
const VUELO_MAXIMO_A_LOS_LADOS_EN_PIXELES = 70;
const SALTO_MINIMO_EN_PIXELES = 20;
const SALTO_MAXIMO_EN_PIXELES = 60;
const GIRO_MAXIMO_EN_GRADOS = 360;

export interface Virutas {
  /** Suelta una viruta en ese punto de la pantalla (si no acaba de salir otra). */
  soltar(xEnLaPantalla: number, yEnLaPantalla: number): void;
}

/** Las virutas se dibujan dentro de `escena`, encima de todo, y se quitan solas cuando terminan de caer. */
export function crearVirutas(marco: Marco, escena: HTMLElement): Virutas {
  let momentoDeLaUltima = 0;
  return {
    soltar(xEnLaPantalla, yEnLaPantalla) {
      const ahora = performance.now();
      if (ahora - momentoDeLaUltima < PAUSA_ENTRE_VIRUTAS_EN_MILISEGUNDOS) return;
      momentoDeLaUltima = ahora;

      const orillas = escena.getBoundingClientRect();
      const viruta = crear('div', 'rascadita-viruta', escena);
      viruta.style.left = `${xEnLaPantalla - orillas.left}px`;
      viruta.style.top = `${yEnLaPantalla - orillas.top}px`;
      // Hacia dónde sale cada una: el CSS lee estas variables en su animación.
      const vuelo = enteroAlAzar(-VUELO_MAXIMO_A_LOS_LADOS_EN_PIXELES, VUELO_MAXIMO_A_LOS_LADOS_EN_PIXELES);
      viruta.style.setProperty('--rascadita-vuelo', `${vuelo}px`);
      viruta.style.setProperty('--rascadita-salto', `${-enteroAlAzar(SALTO_MINIMO_EN_PIXELES, SALTO_MAXIMO_EN_PIXELES)}px`);
      viruta.style.setProperty('--rascadita-giro', `${enteroAlAzar(-GIRO_MAXIMO_EN_GRADOS, GIRO_MAXIMO_EN_GRADOS)}deg`);
      viruta.addEventListener('animationend', () => viruta.remove(), { once: true, signal: marco.senal });
    },
  };
}
