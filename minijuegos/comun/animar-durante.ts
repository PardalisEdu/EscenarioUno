// Una animación hecha a mano: llama a una función en cada cuadro de la pantalla durante cierto tiempo,
// diciéndole qué tanto se ha avanzado. El balero la usa porque el cordón tiene que seguir al barrilito
// cuadro por cuadro, y eso no se puede hacer solo con CSS.
//
// El tiempo es el del juego (`reloj.ts`): mientras el juego está en pausa, la animación se queda quieta.

import type { RelojDelJuego } from './reloj.ts';

const MILISEGUNDOS_POR_SEGUNDO = 1000;

/**
 * Llama a `alAvanzar` en cada cuadro con el avance (de 0 a 1) y termina cuando llega a 1.
 * Si `senal` o la señal del reloj se disparan antes, deja de pedir cuadros y termina de inmediato.
 */
export function animarDurante(
  reloj: RelojDelJuego,
  duracionEnMilisegundos: number,
  alAvanzar: (avance: number) => void,
  senal: AbortSignal = reloj.senal,
): Promise<void> {
  return new Promise((terminar) => {
    if (senal.aborted || reloj.senal.aborted) {
      terminar();
      return;
    }
    let milisegundosQuePasaron = 0;
    // Al terminar (por llegar a 1 o por la señal) se dejan de pedir cuadros y de escuchar la señal.
    const fin = new AbortController();
    const terminarYa = (): void => {
      fin.abort();
      terminar();
    };
    // También se escucha la del reloj: al cerrarse el minijuego ya no llegan cuadros, y la promesa quedaría colgada.
    senal.addEventListener('abort', terminarYa, { once: true, signal: fin.signal });
    reloj.senal.addEventListener('abort', terminarYa, { once: true, signal: fin.signal });
    reloj.enCadaCuadro((segundos) => {
      milisegundosQuePasaron += segundos * MILISEGUNDOS_POR_SEGUNDO;
      const avance = Math.min(1, milisegundosQuePasaron / duracionEnMilisegundos);
      alAvanzar(avance);
      if (avance >= 1) terminarYa();
    }, fin.signal);
  });
}
