// La tostada con volumen: un disco delgado, dorado, con sus puntitos tostados. Hay tres: la entera, la cuarteada
// (con una grieta) y la mordida (le falta un pedazo con la orilla en picos). La tostada mira hacia quien juega.
//
// La forma se hace «extruyendo» un dibujo plano: se dibuja el contorno de la tostada y se le da grosor.
// Encima lleva una textura pintada con código, con los puntitos y, si toca, la grieta.

import { CanvasTexture, ExtrudeGeometry, Shape, SRGBColorSpace } from 'three';
import type { Mesh } from 'three';
import { colorPlano } from '../escena3d/materiales.ts';
import { pieza } from '../escena3d/piezas3d.ts';

export type EstadoDeLaTostada = 'entera' | 'cuarteada' | 'mordida';

export const RADIO_DE_LA_TOSTADA = 0.45;
const GROSOR_DE_LA_TOSTADA = 0.035;
const REDONDEO_DE_LA_ORILLA = 0.018;
const COLOR_DE_LA_CARA = '#f2c877';
const COLOR_DE_LA_ORILLA = '#d9a24e';
const COLOR_DE_LOS_PUNTITOS = '#c98a3a';
const COLOR_DE_LA_GRIETA = '#572d09';
/** Los puntitos tostados, en fracciones del radio desde el centro: [a la derecha, hacia arriba, tamaño]. */
const PUNTITOS: readonly (readonly [number, number, number])[] = [
  [-0.45, 0.3, 0.07], [0.2, 0.5, 0.06], [0.5, -0.1, 0.08], [-0.1, -0.45, 0.07], [-0.55, -0.25, 0.05], [0.05, 0.05, 0.06], [0.35, -0.55, 0.05],
];
/** La mordida: dónde empieza y qué tanto abarca, en radianes, y qué tan hondo entran sus picos. */
const INICIO_DE_LA_MORDIDA = Math.PI * 0.25;
const ANCHO_DE_LA_MORDIDA = Math.PI * 0.45;
const PICOS_DE_LA_MORDIDA = 5;
const HONDURA_DE_LOS_PICOS = 0.28;
const HONDURA_DE_LOS_VALLES = 0.42;
const LADOS_DEL_CIRCULO = 40;
const LADO_DE_LA_TEXTURA_EN_PIXELES = 128;

const texturas = new Map<EstadoDeLaTostada, CanvasTexture>();

/** Una tostada con su centro en el origen, acostada en el plano de enfrente (mira hacia quien juega). */
export function crearTostada(estado: EstadoDeLaTostada): Mesh {
  const forma = new ExtrudeGeometry(contornoDeLaTostada(estado), {
    depth: GROSOR_DE_LA_TOSTADA,
    bevelEnabled: true,
    bevelThickness: REDONDEO_DE_LA_ORILLA,
    bevelSize: REDONDEO_DE_LA_ORILLA,
    bevelSegments: 2,
    curveSegments: LADOS_DEL_CIRCULO,
  });
  // La extrusión crece hacia el frente desde el plano; se centra para que la tostada gire sobre su centro.
  forma.translate(0, 0, -GROSOR_DE_LA_TOSTADA / 2);
  // Una forma extruida tiene dos partes: las caras (con su textura) y la orilla (de un solo color).
  return pieza(forma, [colorPlano('#ffffff', texturaDe(estado)), colorPlano(COLOR_DE_LA_ORILLA)]);
}

/** El contorno de la tostada visto de frente: un círculo, y en la mordida, con un pedazo en picos que falta. */
function contornoDeLaTostada(estado: EstadoDeLaTostada): Shape {
  const contorno = new Shape();
  if (estado !== 'mordida') {
    contorno.absarc(0, 0, RADIO_DE_LA_TOSTADA, 0, 2 * Math.PI, false);
    return contorno;
  }
  const finDeLaMordida = INICIO_DE_LA_MORDIDA + ANCHO_DE_LA_MORDIDA;
  // El arco de la orilla que queda, de donde termina la mordida hasta donde empieza (dando la vuelta).
  contorno.absarc(0, 0, RADIO_DE_LA_TOSTADA, finDeLaMordida, INICIO_DE_LA_MORDIDA + 2 * Math.PI, false);
  // Los picos de la mordida, de regreso: alternan entre un poco adentro y más adentro, como algo que se quebró.
  for (let i = PICOS_DE_LA_MORDIDA * 2 - 1; i >= 1; i--) {
    const angulo = INICIO_DE_LA_MORDIDA + (ANCHO_DE_LA_MORDIDA * i) / (PICOS_DE_LA_MORDIDA * 2);
    const hondura = i % 2 === 0 ? HONDURA_DE_LOS_PICOS : HONDURA_DE_LOS_VALLES;
    const distancia = RADIO_DE_LA_TOSTADA * (1 - hondura);
    contorno.lineTo(Math.cos(angulo) * distancia, Math.sin(angulo) * distancia);
  }
  contorno.closePath();
  return contorno;
}

/**
 * La textura de la cara: el color dorado, los puntitos y, si está cuarteada o mordida, una grieta en zigzag.
 * En una forma extruida, cada punto de la cara toma de la textura el lugar que le dicen sus coordenadas: como la
 * tostada va de -radio a radio, la textura se recorre y se estira para que su centro caiga en el de la tostada.
 */
function texturaDe(estado: EstadoDeLaTostada): CanvasTexture {
  const yaHecha = texturas.get(estado);
  if (yaHecha !== undefined) return yaHecha;

  const lienzo = document.createElement('canvas');
  lienzo.width = LADO_DE_LA_TEXTURA_EN_PIXELES;
  lienzo.height = LADO_DE_LA_TEXTURA_EN_PIXELES;
  const pincel = lienzo.getContext('2d');
  if (pincel === null) throw new Error('[modelos] el navegador no dejó pintar la textura de la tostada');
  const mitad = LADO_DE_LA_TEXTURA_EN_PIXELES / 2;
  pincel.fillStyle = COLOR_DE_LA_CARA;
  pincel.fillRect(0, 0, LADO_DE_LA_TEXTURA_EN_PIXELES, LADO_DE_LA_TEXTURA_EN_PIXELES);
  pincel.fillStyle = COLOR_DE_LOS_PUNTITOS;
  for (const [x, y, tamano] of PUNTITOS) {
    pincel.beginPath();
    // En el lienzo «y» crece hacia abajo; en la tostada, hacia arriba: por eso se resta.
    pincel.arc(mitad + x * mitad, mitad - y * mitad, tamano * mitad, 0, 2 * Math.PI);
    pincel.fill();
  }
  if (estado !== 'entera') {
    pintarGrieta(pincel, mitad);
  }

  const textura = new CanvasTexture(lienzo);
  textura.colorSpace = SRGBColorSpace;
  // De «-radio a radio» a «de 0 a 1»: se divide entre el ancho de la tostada y se recorre a la mitad.
  textura.repeat.set(1 / (2 * RADIO_DE_LA_TOSTADA), 1 / (2 * RADIO_DE_LA_TOSTADA));
  textura.offset.set(0.5, 0.5);
  texturas.set(estado, textura);
  return textura;
}

/** Una grieta café en zigzag que baja desde la orilla de arriba hasta cerca del centro. */
function pintarGrieta(pincel: CanvasRenderingContext2D, mitad: number): void {
  const PUNTOS_DE_LA_GRIETA: readonly (readonly [number, number])[] = [[-0.15, 1], [0.05, 0.62], [-0.12, 0.38], [0.1, 0.1], [-0.02, -0.12]];
  pincel.strokeStyle = COLOR_DE_LA_GRIETA;
  pincel.lineWidth = LADO_DE_LA_TEXTURA_EN_PIXELES * 0.06;
  pincel.lineJoin = 'round';
  pincel.lineCap = 'round';
  pincel.beginPath();
  PUNTOS_DE_LA_GRIETA.forEach(([x, y], indice) => {
    const enElLienzoX = mitad + x * mitad;
    const enElLienzoY = mitad - y * mitad;
    if (indice === 0) {
      pincel.moveTo(enElLienzoX, enElLienzoY);
    } else {
      pincel.lineTo(enElLienzoX, enElLienzoY);
    }
  });
  pincel.stroke();
}
