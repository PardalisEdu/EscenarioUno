// El contador de aciertos del balero: una fila de marcas, una por cada vez que hay que ensartarlo.
// Cada acierto llena una, para que se vea sin leer cuántos van y cuántos faltan.

import type { Marco } from '../comun/marco.ts';
import { animar, crear, crearImagen } from '../comun/piezas.ts';

export interface Contador {
  /** Llena la siguiente marca vacía. Si ya están todas llenas, no hace nada. */
  llenarSiguiente(): void;
  /** Todas las marcas brincan una tras otra, como una ola: el festejo del final. */
  hacerLaOla(): void;
}

/** Cuánto después de su vecina brinca cada marca en la ola. */
const RETRASO_ENTRE_MARCAS_DE_LA_OLA_EN_MILISEGUNDOS = 80;

export function crearContador(marco: Marco, padre: HTMLElement, marcas: number): Contador {
  const fila = crear('div', 'balero-contador', padre);
  const todasLasMarcas: HTMLElement[] = [];
  for (let i = 0; i < marcas; i++) {
    const marca = crear('div', 'balero-marca', fila);
    crearImagen(marco.contexto, 'item_balero', 'balero-marca-dibujo', marca);
    // El retraso de cada marca en la ola lo lee el CSS (balero.css, `.balero-marca-ola`).
    marca.style.setProperty('--retraso-de-la-ola', `${i * RETRASO_ENTRE_MARCAS_DE_LA_OLA_EN_MILISEGUNDOS}ms`);
    todasLasMarcas.push(marca);
  }
  const marcasVacias = [...todasLasMarcas];

  return {
    llenarSiguiente() {
      const marca = marcasVacias.shift();
      if (marca === undefined) return;
      marca.classList.add('balero-marca-llena');
      animar(marca, 'mj-brinco');
    },
    hacerLaOla() {
      for (const marca of todasLasMarcas) {
        marca.classList.remove('mj-brinco');
        animar(marca, 'balero-marca-ola');
      }
    },
  };
}
