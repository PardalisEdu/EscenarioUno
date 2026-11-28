// El «cielo» del minijuego «Chiles»: el espacio donde caen las cosas y se mueve la canasta.
// Es una escena con volumen (comun/escena3d/) vista de frente.
//
// El juego piensa en fracciones del cielo (0 es arriba o la orilla izquierda; 1 es el piso o la orilla derecha),
// para comportarse igual en una pantalla grande que en un teléfono. Aquí se convierten esas fracciones
// en lugares del mundo de la escena, que es donde se ponen las figuras.

import { Vector3 } from 'three';
import { crearEscena3D } from '../comun/escena3d/escena.ts';
import type { Escena3D } from '../comun/escena3d/escena.ts';
import type { RelojDelJuego } from '../comun/reloj.ts';

/**
 * El cielo siempre mide esto de alto en unidades del mundo, sea cual sea la pantalla; el ancho cambia con ella.
 * Con este alto, un chile (que mide más o menos 1) ocupa una sexta parte del cielo.
 */
export const ALTO_DEL_CIELO = 6;
/**
 * La cámara ve de frente. El ancho pedido es mínimo para que lo que mande sea siempre el alto.
 * La vista es cerrada porque el cielo es muy ancho: con una más abierta, la canasta se vería chueca en las orillas.
 */
const ENCUADRE = { mira: new Vector3(0, 0, 0), desde: new Vector3(0, 0, 1), ancho: 1, alto: ALTO_DEL_CIELO, aperturaEnGrados: 16 };

export interface Cielo {
  /** El elemento de HTML del cielo. */
  readonly elemento: HTMLElement;
  readonly escena3d: Escena3D;
  /** El lugar del mundo que corresponde a un lugar del cielo dado en fracciones. */
  lugar(x: number, y: number): Vector3;
  /** Cuánto mide de ancho el cielo, en unidades del mundo. */
  ancho(): number;
}

export function crearCielo(elemento: HTMLElement, reloj: RelojDelJuego): Cielo {
  const escena3d = crearEscena3D(elemento, ENCUADRE, reloj);
  return {
    elemento,
    escena3d,
    lugar: (x, y) => escena3d.puntoDelMundoEn(x, y),
    ancho: () => escena3d.puntoDelMundoEn(1, 0.5).x - escena3d.puntoDelMundoEn(0, 0.5).x,
  };
}
