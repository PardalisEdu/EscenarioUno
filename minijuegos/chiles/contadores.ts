// Los dos contadores del minijuego «Chiles»: el dibujo de cada chile y 5 marcas que se van llenando.
//
// Contar y pintar van por separado: el chile atrapado cuenta en cuanto cae en la canasta (así el juego sabe
// de inmediato qué falta), pero su marca se pinta cuando llega volando a ella.

import type { Marco } from '../comun/marco.ts';
import { animar, crear, crearImagen } from '../comun/piezas.ts';
import { DIBUJO_DE_CADA_CHILE, TIPOS_DE_CHILE } from './lluvia.ts';
import type { TipoDeChile } from './lluvia.ts';

/** Cuántos chiles de cada tipo hay que atrapar. */
export const CHILES_POR_TIPO = 5;
/** Cuánto después de su vecina brinca cada marca en la ola del final. */
const RETRASO_ENTRE_MARCAS_DE_LA_OLA_EN_MILISEGUNDOS = 70;

/** Una marca del contador y el dibujito del chile que lleva adentro cuando se llena. */
export interface Marca {
  readonly elemento: HTMLElement;
  readonly dibujo: HTMLImageElement;
}

export interface Contadores {
  /** Cuenta un chile más de ese tipo y entrega la marca que le toca (todavía sin pintar), o nada si ya estaban todas. */
  sumar(chile: TipoDeChile): Marca | undefined;
  /** Pinta una marca ya contada, con un brinco. */
  pintar(chile: TipoDeChile, marca: Marca): void;
  cuantos(chile: TipoDeChile): number;
  /** `true` si a ese chile todavía le faltan marcas por llenar. */
  falta(chile: TipoDeChile): boolean;
  /** Todas las marcas brincan una tras otra, como una ola: el festejo del final. */
  hacerLaOla(): void;
}

export function crearContadores(marco: Marco, padre: HTMLElement): Contadores {
  const fila = crear('div', 'chiles-contadores', padre);
  const atrapados: Record<TipoDeChile, number> = { guajillo: 0, ancho: 0 };
  const pintadas: Record<TipoDeChile, number> = { guajillo: 0, ancho: 0 };
  const marcas: Record<TipoDeChile, Marca[]> = { guajillo: [], ancho: [] };
  const cajas: Record<TipoDeChile, HTMLElement> = {
    guajillo: crear('div', 'chiles-contador chiles-contador-guajillo', fila),
    ancho: crear('div', 'chiles-contador chiles-contador-ancho', fila),
  };

  let indiceEnLaOla = 0;
  for (const chile of TIPOS_DE_CHILE) {
    crearImagen(marco.contexto, DIBUJO_DE_CADA_CHILE[chile], 'chiles-contador-dibujo', cajas[chile]);
    for (let i = 0; i < CHILES_POR_TIPO; i++) {
      const elemento = crear('div', 'chiles-marca', cajas[chile]);
      // El retraso de cada marca en la ola lo lee el CSS (chiles.css, `.chiles-marca-ola`).
      elemento.style.setProperty('--retraso-de-la-ola', `${indiceEnLaOla * RETRASO_ENTRE_MARCAS_DE_LA_OLA_EN_MILISEGUNDOS}ms`);
      indiceEnLaOla += 1;
      const dibujo = crearImagen(marco.contexto, DIBUJO_DE_CADA_CHILE[chile], 'chiles-marca-dibujo', elemento);
      marcas[chile].push({ elemento, dibujo });
    }
  }

  return {
    sumar(chile) {
      const marca = marcas[chile][atrapados[chile]];
      if (marca === undefined) return undefined; // ya estaban llenas las cinco
      atrapados[chile] += 1;
      return marca;
    },
    pintar(chile, marca) {
      marca.elemento.classList.add('chiles-marca-llena');
      pintadas[chile] += 1;
      animar(cajas[chile], 'mj-brinco');
      cajas[chile].classList.toggle('chiles-contador-completo', pintadas[chile] === CHILES_POR_TIPO);
    },
    cuantos: (chile) => atrapados[chile],
    falta: (chile) => atrapados[chile] < CHILES_POR_TIPO,
    hacerLaOla() {
      for (const chile of TIPOS_DE_CHILE) {
        for (const marca of marcas[chile]) {
          animar(marca.elemento, 'chiles-marca-ola');
        }
      }
    },
  };
}
