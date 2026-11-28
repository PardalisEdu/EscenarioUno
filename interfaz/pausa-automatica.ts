// Pausa el juego mientras un teléfono está de pie y se muestra el aviso de girarlo (`#girar` en `index.html`):
// ahí nadie ve el juego, y así ninguna línea de diálogo se dice sin que se vea su globo.
//
// Cuando la pestaña se esconde (otra app, la tableta se bloqueó) pausa el propio motor (`pausarAlOcultar`,
// que viene prendido), y lleva esa razón aparte: volver a la pestaña nunca quita esta pausa ni la del host.
//
// Solo reanuda si fue esta pieza la que pausó: no reanuda un juego que pausó otra cosa. (El motor lleva una sola
// pausa pedida por el host: si la cámara libre de depuración también la pidió, al girar el teléfono se quita.
// Solo pasa al desarrollar.)

import type { Juego } from '../motor.ts';

/** La misma regla que muestra `#girar` en `estilos.css`: teléfono de pie. */
export const CONSULTA_DE_TELEFONO_DE_PIE = '(orientation: portrait) and (max-width: 600px)';

/** Escucha la orientación hasta que se cancela `senal`. */
export function pausarConElTelefonoDePie(juego: Juego, senal: AbortSignal): void {
  const telefonoDePie = matchMedia(CONSULTA_DE_TELEFONO_DE_PIE);
  let laPausamosAqui = false;

  const revisar = (): void => {
    if (telefonoDePie.matches && !laPausamosAqui) {
      juego.pausar();
      laPausamosAqui = true;
      return;
    }
    if (!telefonoDePie.matches && laPausamosAqui) {
      juego.reanudar();
      laPausamosAqui = false;
    }
  };

  telefonoDePie.addEventListener('change', revisar, { signal: senal });
  revisar();
}
