// Los destellos de las «Cartas»: al voltearse una carta salen ocho estrellitas disparadas desde ella, como
// chispas de magia. El movimiento es de CSS (`cartas-destello` en cartas.css); aquí se pone cada una en su
// dirección y se quita sola al terminar.

import type { Marco } from '../comun/marco.ts';
import { crearImagen } from '../comun/piezas.ts';

const DESTELLOS = 8;
const VOLUMEN_DE_LOS_DESTELLOS = 0.7;
const VUELTA_COMPLETA_EN_GRADOS = 360;

/** Lanza los destellos desde el centro de `lugar`, dentro de `escena` (que no tiene giros 3D que los aplanen). */
export function lanzarDestellos(marco: Marco, escena: HTMLElement, lugar: HTMLElement): void {
  // Suena junto con la carta que se voltea: un poco más bajito para no taparla.
  marco.sonarVariado('sfx_estrella', { volumen: VOLUMEN_DE_LOS_DESTELLOS });
  // Quien pidió menos movimiento se queda con el sonido: las estrellitas volando serían puro movimiento.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const orillasDeLaEscena = escena.getBoundingClientRect();
  const orillasDelLugar = lugar.getBoundingClientRect();
  const centroX = orillasDelLugar.left + orillasDelLugar.width / 2 - orillasDeLaEscena.left;
  const centroY = orillasDelLugar.top + orillasDelLugar.height / 2 - orillasDeLaEscena.top;
  for (let i = 0; i < DESTELLOS; i++) {
    const destello = crearImagen(marco.contexto, 'item_estrella', 'cartas-destello', escena);
    destello.style.left = `${centroX}px`;
    destello.style.top = `${centroY}px`;
    destello.style.setProperty('--cartas-angulo', `${(i * VUELTA_COMPLETA_EN_GRADOS) / DESTELLOS}deg`);
    destello.addEventListener('animationend', () => destello.remove(), { once: true, signal: marco.senal });
  }
}
