// Texturas pintadas con código: franjas de colores para envolver una figura (el barrilito del balero,
// la bolsa del mandado) sin tener que partirla en pedazos.

import { CanvasTexture, NearestFilter, SRGBColorSpace } from 'three';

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
