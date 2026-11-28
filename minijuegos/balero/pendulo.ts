// El vaivén del barrilito: se mece como péndulo bajo el palito hasta que el jugador toca la pantalla
// (o aprieta espacio o Enter, si no tiene un botón enfocado). En ese momento se detiene y avisa en qué ángulo iba.
// Se mece con el reloj del juego: en pausa se queda quieto, y un toque en pausa no lo detiene.

import type { Marco } from '../comun/marco.ts';
import { AMPLITUD_EN_GRADOS, TOLERANCIA_EN_GRADOS } from './juguete.ts';
import type { Juguete } from './juguete.ts';

const TECLAS_QUE_LANZAN = [' ', 'Enter'];
const VUELTA_COMPLETA_EN_RADIANES = 2 * Math.PI;
const MILISEGUNDOS_POR_SEGUNDO = 1000;

export interface Vaiven {
  /** De qué lado empieza a mecerse: 1 = desde la derecha, -1 = desde la izquierda. */
  readonly lado: number;
  /** Cuánto tarda en ir y volver. Mientras más corto, más rápido se mece. */
  readonly periodoEnMilisegundos: number;
  /** Donde se escucha el toque del jugador. */
  readonly zonaDeToque: HTMLElement;
  /** El marco del minijuego: da el reloj del juego, la pausa y la señal que se dispara al cerrarse. */
  readonly marco: Marco;
  /** Se llama cada vez que el barrilito entra a la luz (por ejemplo, para que suene una campanita). */
  readonly alEntrarALaLuz?: () => void;
}

/**
 * Mece el barrilito hasta que el jugador toca. Devuelve el ángulo (en grados desde el centro) en el que iba.
 * Si el minijuego se cierra antes, termina con el último ángulo dibujado.
 */
export function mecerHastaElToque(juguete: Juguete, vaiven: Vaiven): Promise<number> {
  return new Promise((terminar) => {
    let milisegundosMeciendose = 0;
    let anguloEnGrados = vaiven.lado * AMPLITUD_EN_GRADOS;
    let estabaEnLaLuz = false;
    // Los oyentes solo viven mientras el barrilito se mece: después, los toques no hacen nada.
    const finDelVaiven = new AbortController();
    const { marco } = vaiven;
    const senal = AbortSignal.any([marco.senal, finDelVaiven.signal]);
    marco.enCadaCuadro(dibujarCuadro, senal);

    function dibujarCuadro(segundos: number): void {
      milisegundosMeciendose += segundos * MILISEGUNDOS_POR_SEGUNDO;
      const vueltas = milisegundosMeciendose / vaiven.periodoEnMilisegundos;
      // Empieza en un extremo (coseno de 0 = 1), como un columpio que se suelta desde arriba.
      anguloEnGrados = vaiven.lado * AMPLITUD_EN_GRADOS * Math.cos(vueltas * VUELTA_COMPLETA_EN_RADIANES);
      juguete.colgar(anguloEnGrados);
      const estaEnLaLuz = Math.abs(anguloEnGrados) <= TOLERANCIA_EN_GRADOS;
      juguete.encenderLuz(estaEnLaLuz);
      if (estaEnLaLuz && !estabaEnLaLuz) vaiven.alEntrarALaLuz?.();
      estabaEnLaLuz = estaEnLaLuz;
    }

    function detener(): void {
      finDelVaiven.abort();
      juguete.encenderLuz(false);
      terminar(anguloEnGrados);
    }

    // Con el juego en pausa nadie lo está viendo mecerse: ese toque no es un lanzamiento.
    const detenerSiNoEstaEnPausa = (): void => {
      if (!marco.pausado) detener();
    };
    vaiven.zonaDeToque.addEventListener('pointerdown', detenerSiNoEstaEnPausa, { signal: senal });
    document.addEventListener(
      'keydown',
      (evento) => {
        // `repeat` es verdadero cuando la tecla se deja apretada: eso no cuenta como otro intento.
        if (!TECLAS_QUE_LANZAN.includes(evento.key) || evento.repeat) return;
        // Enter y Espacio sobre la ✕ o sobre «repetir» son para ese botón: si aquí se lanzara el barrilito (y se
        // quitara la tecla con `preventDefault`), con teclado no se podría salir del balero.
        if (evento.target instanceof HTMLButtonElement) return;
        evento.preventDefault();
        detenerSiNoEstaEnPausa();
      },
      { signal: senal },
    );
    marco.senal.addEventListener('abort', detener, { once: true, signal: finDelVaiven.signal });
  });
}
