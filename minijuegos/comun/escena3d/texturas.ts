// Texturas pintadas con código: franjas de colores para envolver una figura (el barrilito del balero,
// la bolsa del mandado) sin tener que partirla en pedazos.

import { CanvasTexture, NearestFilter, RepeatWrapping, SRGBColorSpace } from 'three';

/** Una franja: su color y qué tanto mide comparada con las demás (una de 2 mide el doble que una de 1). */
export type Franja = readonly [color: string, grosor: number];

const ALTO_DE_LA_TEXTURA_EN_PIXELES = 256;
const ANCHO_DE_LA_TEXTURA_EN_PIXELES = 4;

/**
 * Franjas horizontales, de abajo hacia arriba. En una forma de torno, «abajo» es el primer punto del perfil
 * y «arriba» el último.
 */
export function texturaDeFranjas(franjas: readonly Franja[]): CanvasTexture {
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO_DE_LA_TEXTURA_EN_PIXELES;
  lienzo.height = ALTO_DE_LA_TEXTURA_EN_PIXELES;
  const pincel = lienzo.getContext('2d');
  if (pincel === null) throw new Error('[escena3d] el navegador no dejó pintar una textura');

  let grosorTotal = 0;
  for (const [, grosor] of franjas) {
    grosorTotal += grosor;
  }
  // En un lienzo, el renglón 0 es el de arriba: por eso se empieza a pintar desde el fondo.
  let fondoDeLaFranja = ALTO_DE_LA_TEXTURA_EN_PIXELES;
  for (const [color, grosor] of franjas) {
    const alto = (grosor / grosorTotal) * ALTO_DE_LA_TEXTURA_EN_PIXELES;
    pincel.fillStyle = color;
    // Se pinta un píxel de más hacia arriba para que el redondeo no deje rayitas vacías entre franjas.
    pincel.fillRect(0, fondoDeLaFranja - alto - 1, ANCHO_DE_LA_TEXTURA_EN_PIXELES, alto + 1);
    fondoDeLaFranja -= alto;
  }

  const textura = new CanvasTexture(lienzo);
  textura.colorSpace = SRGBColorSpace;
  // «El más cercano»: la orilla entre dos franjas queda nítida, sin mezclarse.
  textura.magFilter = NearestFilter;
  return textura;
}

/** Los tres tonos de un mantel de cuadritos: el claro, el del cruce de dos rayas (oscuro) y el de una sola raya (medio). */
export interface TonosDeCuadritos {
  readonly claro: string;
  readonly medio: string;
  readonly oscuro: string;
}

/**
 * Un mantel de cuadritos (como los de las fondas) que se repite hasta el infinito. Basta pintar cuatro
 * cuadritos: oscuro y medio arriba, medio y claro abajo; al repetirse forman las rayas cruzadas.
 * `repeticiones` es cuántas veces cabe ese dibujo de cuatro cuadritos a lo ancho y a lo largo de la figura.
 */
export function texturaDeCuadritos(tonos: TonosDeCuadritos, repeticiones: number): CanvasTexture {
  const LADO_EN_PIXELES = 2;
  const lienzo = document.createElement('canvas');
  lienzo.width = LADO_EN_PIXELES;
  lienzo.height = LADO_EN_PIXELES;
  const pincel = lienzo.getContext('2d');
  if (pincel === null) throw new Error('[escena3d] el navegador no dejó pintar una textura');

  const cuadritos = [
    [tonos.oscuro, tonos.medio],
    [tonos.medio, tonos.claro],
  ];
  cuadritos.forEach((renglon, y) => {
    renglon.forEach((color, x) => {
      pincel.fillStyle = color;
      pincel.fillRect(x, y, 1, 1);
    });
  });

  const textura = new CanvasTexture(lienzo);
  textura.colorSpace = SRGBColorSpace;
  textura.magFilter = NearestFilter;
  textura.wrapS = RepeatWrapping;
  textura.wrapT = RepeatWrapping;
  textura.repeat.set(repeticiones, repeticiones);
  return textura;
}

/**
 * Rayas a lo largo de una forma de torno (del primer punto del perfil al último), repartidas alrededor de ella:
 * `cuantas` rayas del color `raya` sobre el color `fondo`. Sirven de arrugas, como las del chile ancho seco.
 */
export function texturaDeRayasALoLargo(fondo: string, raya: string, cuantas: number): CanvasTexture {
  /** Cada raya ocupa un cuarto del espacio entre una y otra: delgadita, como las del dibujo. */
  const PIXELES_POR_RAYA = 4;
  const lienzo = document.createElement('canvas');
  lienzo.width = cuantas * PIXELES_POR_RAYA;
  lienzo.height = 1;
  const pincel = lienzo.getContext('2d');
  if (pincel === null) throw new Error('[escena3d] el navegador no dejó pintar una textura');
  pincel.fillStyle = fondo;
  pincel.fillRect(0, 0, lienzo.width, 1);
  pincel.fillStyle = raya;
  for (let i = 0; i < cuantas; i++) {
    pincel.fillRect(i * PIXELES_POR_RAYA, 0, 1, 1);
  }
  const textura = new CanvasTexture(lienzo);
  textura.colorSpace = SRGBColorSpace;
  textura.magFilter = NearestFilter;
  textura.minFilter = NearestFilter;
  return textura;
}
