// Pausa el juego solo cuando nadie lo puede ver: la pestaña quedó escondida (otra app, la tableta se bloqueó)
// o un teléfono está de pie y se muestra el aviso de girarlo (`#girar` en `index.html`).
// Así ninguna línea de diálogo se cierra sin que se oiga. El motor no lo hace por su cuenta.
//
// Solo reanuda si fue esta pieza la que pausó: no adelanta la espera del botón de inicio ni reanuda un juego
// que nunca pausó. (El motor lleva una sola pausa pedida: si la cámara libre de depuración también la pidió,
// al volver a la pestaña se quita. Solo pasa al desarrollar.)

import type { Juego } from '../motor.ts';

/** La misma regla que muestra `#girar` en `estilos.css`: teléfono de pie. */
export const CONSULTA_DE_TELEFONO_DE_PIE = '(orientation: portrait) and (max-width: 600px)';

/** Escucha la pestaña y la orientación hasta que se cancela `senal`. */
export function pausarCuandoNoSeVe(juego: Juego, senal: AbortSignal): void {
  const telefonoDePie = matchMedia(CONSULTA_DE_TELEFONO_DE_PIE);
  let laPausamosAqui = false;

  const revisar = (): void => {
    const noSeVe = document.hidden || telefonoDePie.matches;
    if (noSeVe && !laPausamosAqui) {
      juego.pausar();
      laPausamosAqui = true;
      return;
    }
    if (!noSeVe && laPausamosAqui) {
      juego.reanudar();
      laPausamosAqui = false;
    }
  };

  document.addEventListener('visibilitychange', revisar, { signal: senal });
  telefonoDePie.addEventListener('change', revisar, { signal: senal });
  revisar();
}
