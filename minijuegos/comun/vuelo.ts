// Hace que un dibujo «vuele» por un arco de un lugar de la pantalla a otro mientras da vueltas en el aire,
// como una moneda que se echa a la charola o una tostada que salta al plato.
//
// Quien lo usa mueve primero la pieza de verdad a su lugar nuevo y luego llama a `volarDandoVueltas`:
// la pieza se esconde y lo que viaja es una copia, que se quita al llegar. Así las cuentas del juego
// no tienen que esperar a que termine el vuelo.

import { crear, esperar } from './piezas.ts';

/** Quien pidió menos movimiento en su dispositivo ve llegar la pieza de inmediato, sin vuelo. */
const PIDE_MENOS_MOVIMIENTO = '(prefers-reduced-motion: reduce)';
const GRADOS_DE_UNA_VUELTA = 360;
/** A la mitad del vuelo la copia se ve un poco más grande, como si se acercara a quien juega. */
const CRECIMIENTO_A_MEDIO_VUELO = 0.2;

export interface Vuelo {
  /** El dibujo de la pieza, ya en su lugar nuevo. Se esconde mientras vuela la copia. */
  readonly dibujo: HTMLImageElement;
  /** Dónde estaba el dibujo en la pantalla antes de moverlo (su `getBoundingClientRect` de antes). */
  readonly salida: DOMRect;
  /** El elemento (con `position` distinta de `static`) dentro del que se mueve la copia. */
  readonly capa: HTMLElement;
  /** La clase de CSS de la copia; debe ponerle `position: absolute`. */
  readonly clase: string;
  /** Qué tan alto sube el arco sobre la línea recta, en pixeles. */
  readonly alturaDelArcoEnPixeles: number;
  /** Cuántas vueltas da en el aire, como una moneda echada a cara o cruz. */
  readonly vueltas: number;
  readonly duracionEnMilisegundos: number;
}

/** Termina cuando la copia llegó (o antes, si el motor cierra el minijuego). */
export async function volarDandoVueltas(vuelo: Vuelo, senal: AbortSignal): Promise<void> {
  if (matchMedia(PIDE_MENOS_MOVIMIENTO).matches) return;
  const { dibujo, salida, capa } = vuelo;
  const llegada = dibujo.getBoundingClientRect();
  const orillasDeLaCapa = capa.getBoundingClientRect();

  // La copia va dentro de un «carrito»: el carrito recorre el arco y la copia, adentro, da las vueltas.
  const carrito = crear('div', vuelo.clase, capa);
  carrito.style.left = `${salida.left - orillasDeLaCapa.left}px`;
  carrito.style.top = `${salida.top - orillasDeLaCapa.top}px`;
  carrito.style.width = `${salida.width}px`;
  carrito.style.height = `${salida.height}px`;
  const copia = crear('img', 'mj-copia-que-vuela', carrito);
  copia.src = dibujo.src;
  copia.alt = '';
  dibujo.style.visibility = 'hidden';

  const avanceEnX = llegada.left + llegada.width / 2 - (salida.left + salida.width / 2);
  const avanceEnY = llegada.top + llegada.height / 2 - (salida.top + salida.height / 2);
  const escalaEnX = llegada.width / salida.width;
  const escalaEnY = llegada.height / salida.height;
  const mitadEnX = avanceEnX / 2;
  const mitadEnY = avanceEnY / 2 - vuelo.alturaDelArcoEnPixeles;
  const escalaAMedioVuelo = (1 + escalaEnX) / 2 + CRECIMIENTO_A_MEDIO_VUELO;
  const duracion = vuelo.duracionEnMilisegundos;

  // El arco: sube frenándose hasta la mitad y baja acelerando, como algo que se avienta.
  carrito.animate(
    [
      { transform: 'translate(0, 0) scale(1)', easing: 'ease-out' },
      { transform: `translate(${mitadEnX}px, ${mitadEnY}px) scale(${escalaAMedioVuelo})`, easing: 'ease-in' },
      { transform: `translate(${avanceEnX}px, ${avanceEnY}px) scale(${escalaEnX}, ${escalaEnY})` },
    ],
    { duration: duracion, fill: 'forwards' },
  );
  // Las vueltas: al girar sobre su eje horizontal se le ve de canto a cada media vuelta.
  const giroFinal = vuelo.vueltas * GRADOS_DE_UNA_VUELTA;
  copia.animate([{ transform: 'rotateX(0deg)' }, { transform: `rotateX(${giroFinal}deg)` }], { duration: duracion, easing: 'ease-out' });

  await esperar(duracion, senal);
  carrito.remove();
  dibujo.style.visibility = '';
}
