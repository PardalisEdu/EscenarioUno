// El confeti de la «Rascadita»: papelitos de colores que caen una vez. Todo el movimiento es de CSS
// (`rascadita-confeti` en rascadita.css); aquí solo se reparten los papelitos con su color y su retraso.

import type { Marco } from '../comun/marco.ts';
import { crear, enteroAlAzar } from '../comun/piezas.ts';

/** Los papelitos de un premio normal; el premio mayor pide más. */
export const PAPELITOS_DE_UN_PREMIO = 36;
const COLORES_DEL_CONFETI = ['#e8338b', '#17b5b0', '#f58220', '#7b3fa0', '#3aa655', '#fff6e0'];
const RETRASO_MAXIMO_EN_MILISEGUNDOS = 500;
const GIRO_MAXIMO_EN_GRADOS = 360;

/** Suelta el confeti sobre `padre`. Cada papelito se quita solo al terminar de caer. */
export function lanzarConfeti(marco: Marco, padre: HTMLElement, papelitos = PAPELITOS_DE_UN_PREMIO): void {
  // Quien pidió menos movimiento no ve la lluvia de papelitos: la celebración queda en el sonido y la voz.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lluvia = crear('div', 'rascadita-confeti', padre);
  let quedanCayendo = papelitos;
  for (let i = 0; i < papelitos; i++) {
    const papelito = crear('div', 'rascadita-papelito', lluvia);
    const color = COLORES_DEL_CONFETI[i % COLORES_DEL_CONFETI.length]!; // el residuo siempre está dentro de la lista
    papelito.style.background = color;
    papelito.style.left = `${enteroAlAzar(0, 100)}%`;
    papelito.style.animationDelay = `${enteroAlAzar(0, RETRASO_MAXIMO_EN_MILISEGUNDOS)}ms`;
    // El giro va en una variable que usa la animación DESPUÉS de bajar: con `rotate` el papelito giraría antes y
    // «bajar» apuntaría a cualquier lado (algunos subían y se cortaban en la orilla de arriba).
    papelito.style.setProperty('--rascadita-giro-inicial', `${enteroAlAzar(0, GIRO_MAXIMO_EN_GRADOS)}deg`);
    papelito.addEventListener(
      'animationend',
      () => {
        papelito.remove();
        quedanCayendo -= 1;
        if (quedanCayendo === 0) lluvia.remove();
      },
      { once: true, signal: marco.senal },
    );
  }
}
