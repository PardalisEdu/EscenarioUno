// El reloj del juego, visto desde un minijuego: esperar un rato y medir el tiempo con los segundos que da
// `contexto.enCadaCuadro` del motor, y no con `setTimeout` ni `performance.now()`.
//
// Ese reloj no avanza mientras el juego está en pausa (el teléfono de pie, la página oculta, el cuaderno
// abierto): así nada cae, nada se cuenta como perdido y nadie habla mientras quien juega no está viendo.
// El contexto del motor y el marco (`marco.ts`) cumplen `RelojDelJuego`, así que cualquiera de los dos sirve.

import type { ContextoDeMinijuego } from '../../motor.ts';

const MILISEGUNDOS_POR_SEGUNDO = 1000;

/** Lo que hace falta para medir el tiempo del juego: la señal que lo apaga todo y el aviso de cada cuadro. */
export type RelojDelJuego = Pick<ContextoDeMinijuego, 'senal' | 'enCadaCuadro'>;

/**
 * Termina cuando pasan `milisegundos` de tiempo de juego (los de la pausa no cuentan), o en cuanto se dispara
 * `senal` o la señal del reloj (al cerrarse el minijuego). Nunca rechaza.
 */
export function esperarEnElJuego(reloj: RelojDelJuego, milisegundos: number, senal: AbortSignal = reloj.senal): Promise<void> {
  return new Promise((terminar) => {
    if (senal.aborted || reloj.senal.aborted) {
      terminar();
      return;
    }
    let segundosQueFaltan = milisegundos / MILISEGUNDOS_POR_SEGUNDO;
    // Al terminar (por tiempo o por una señal) se dejan de pedir cuadros y de escuchar las señales.
    const fin = new AbortController();
    const terminarYa = (): void => {
      fin.abort();
      terminar();
    };
    // También se escucha la del reloj: al cerrarse el minijuego ya no llegan cuadros, y la espera quedaría colgada.
    senal.addEventListener('abort', terminarYa, { once: true, signal: fin.signal });
    reloj.senal.addEventListener('abort', terminarYa, { once: true, signal: fin.signal });
    reloj.enCadaCuadro((segundos) => {
      segundosQueFaltan -= segundos;
      if (segundosQueFaltan <= 0) terminarYa();
    }, fin.signal);
  });
}

/** El mismo reloj, pero con otra señal: sirve para que una animación se apague antes que todo el minijuego. */
export function conOtraSenal(reloj: RelojDelJuego, senal: AbortSignal): RelojDelJuego {
  return { senal, enCadaCuadro: (funcion, otraSenal) => reloj.enCadaCuadro(funcion, otraSenal ?? senal) };
}
