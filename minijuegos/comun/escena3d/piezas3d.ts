// Las piezas con las que se arman las figuras con volumen: bolas, formas de torno, tubos y cajas redondeadas,
// cada una con su color plano y su contorno de tinta. Una figura (una zanahoria, el balero) es un grupo de piezas.
//
// Las medidas están en «unidades del mundo». No son centímetros ni píxeles: lo que importa es la proporción
// entre las cosas; qué tan grande se ve en pantalla lo decide el encuadre de la escena.

import {
  Box3,
  CatmullRomCurve3,
  CircleGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  SplineCurve,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { BufferGeometry, Material, Object3D } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { COLORES, colorPlano, colorSinLuz, contornoDeTinta } from './materiales.ts';

/** Con cuántos lados se dibuja algo redondo. Más lados se ven más lisos, pero cuestan más. */
const LADOS_DE_LO_REDONDO = 28;
const LADOS_DE_UN_TUBO = 8;
const TRAMOS_DE_UN_TUBO = 16;
/** Cuántos puntos se sacan de un perfil al suavizarlo. */
const PUNTOS_DE_UN_PERFIL_SUAVE = 26;
const OPACIDAD_DE_LA_SOMBRA = 0.22;
const CUARTO_DE_VUELTA = Math.PI / 2;
const VUELTA_COMPLETA = 2 * Math.PI;

/** Un punto del perfil de una forma de torno: qué tan lejos está del eje y a qué altura. */
export type PuntoDelPerfil = readonly [radio: number, altura: number];

/**
 * Una pieza: una forma con su color y su contorno. `color` puede ser un color de la paleta, un material ya hecho
 * (por ejemplo, uno con franjas) o una lista de materiales, uno por cada parte de la forma (en una forma
 * extruida, la primera parte son las dos caras y la segunda, la orilla).
 */
export function pieza(forma: BufferGeometry, color: string | Material | Material[]): Mesh {
  const material = typeof color === 'string' ? colorPlano(color) : color;
  const malla = new Mesh(forma, material);
  // El contorno es hijo de la pieza: se mueve, gira y cambia de tamaño con ella.
  malla.add(new Mesh(forma, contornoDeTinta()));
  return malla;
}

/** Cuánto se ve lo que hay detrás de una pieza transparente: 0 es invisible y 1, opaca. */
const OPACIDAD_DE_LO_TRANSPARENTE = 0.2;
/**
 * El orden en que se dibujan las partes de una pieza transparente. Three.js dibuja primero lo opaco y después
 * lo transparente; dentro de lo opaco, va por este número, de menor a mayor. Lo normal es 0.
 */
const TURNO_DE_LA_SILUETA = 1;
const TURNO_DEL_CONTORNO_TRANSPARENTE = 2;

/**
 * Una pieza transparente, como una bolsa de celofán: deja ver lo que tiene adentro y aun así lleva su contorno.
 *
 * El contorno normal no sirve aquí: es la forma inflada y vista por dentro, y en una pieza opaca la pieza misma
 * tapa todo menos la orilla. En una transparente se vería el contorno entero a través de ella, como si estuviera
 * llena de tinta. Por eso se dibuja en tres turnos:
 *   1. La silueta: la forma, invisible, solo para que la tarjeta de video anote qué tan cerca está cada punto.
 *   2. El contorno: donde la silueta ya está más cerca, no se dibuja; solo queda la orilla.
 *   3. La forma con su color transparente, encima de lo que tenga adentro (que ya se dibujó, porque es opaco).
 */
export function piezaTransparente(forma: BufferGeometry, color: string): Group {
  const silueta = new Mesh(forma, new MeshBasicMaterial({ colorWrite: false }));
  silueta.renderOrder = TURNO_DE_LA_SILUETA;
  const contorno = new Mesh(forma, contornoDeTinta());
  contorno.renderOrder = TURNO_DEL_CONTORNO_TRANSPARENTE;
  const material = colorPlano(color);
  material.transparent = true;
  material.opacity = OPACIDAD_DE_LO_TRANSPARENTE;
  // Lo transparente no anota su cercanía: si lo hiciera, taparía lo que se dibuje después detrás de él.
  material.depthWrite = false;
  const cuerpo = new Mesh(forma, material);
  const grupo = new Group();
  grupo.add(silueta, contorno, cuerpo);
  return grupo;
}

/** Una bola. Para hacerla ovalada se le cambia la escala a la pieza: `bola.scale.set(1, 0.7, 1)`. */
export function formaDeBola(radio: number): BufferGeometry {
  return new SphereGeometry(radio, LADOS_DE_LO_REDONDO, LADOS_DE_LO_REDONDO / 2);
}

/**
 * Una forma «de torno», como las que salen de un torno de alfarero: se dibuja medio contorno (el perfil,
 * de abajo hacia arriba) y se le da la vuelta alrededor del eje vertical. Sirve para todo lo que es redondo
 * visto desde arriba: un barrilito, una cebolla, una zanahoria, un mango.
 *
 * Con `suave` el perfil se redondea pasando una curva por los puntos; sin él, queda con esquinas.
 * `parteDeLaVuelta` es cuánto de la vuelta se da: 1 es la vuelta entera; 0.5, media (una fruta partida a la mitad).
 */
export function formaDeTorno(perfil: readonly PuntoDelPerfil[], suave = true, parteDeLaVuelta = 1): BufferGeometry {
  let puntos = perfil.map(([radio, altura]) => new Vector2(radio, altura));
  if (suave) {
    const curva = new SplineCurve(puntos);
    // Al suavizar, la curva puede pasarse tantito del eje hacia el otro lado: se regresa al eje para que no se cruce.
    puntos = curva.getPoints(PUNTOS_DE_UN_PERFIL_SUAVE).map((punto) => new Vector2(Math.max(0, punto.x), punto.y));
  }
  return new LatheGeometry(puntos, LADOS_DE_LO_REDONDO, 0, parteDeLaVuelta * VUELTA_COMPLETA);
}

/**
 * Dobla una forma hacia un lado, como un chile o un plátano: mientras más arriba está un punto, más se
 * recorre hacia la derecha. `curvatura` es qué tanto: 0 la deja derecha. Devuelve la misma forma, ya doblada.
 */
export function doblar(forma: BufferGeometry, curvatura: number): BufferGeometry {
  const puntos = forma.getAttribute('position');
  for (let i = 0; i < puntos.count; i++) {
    const altura = puntos.getY(i);
    puntos.setX(i, puntos.getX(i) + curvatura * altura * altura);
  }
  puntos.needsUpdate = true;
  // Las «normales» dicen hacia dónde mira cada punto de la superficie; al doblarla cambian y hay que recalcularlas.
  forma.computeVertexNormals();
  return forma;
}

/** Un tubo que pasa por unos puntos, con curvas suaves entre ellos: un tallo, un cordón, un asa. */
export function formaDeTubo(puntos: readonly Vector3[], radio: number): BufferGeometry {
  return new TubeGeometry(new CatmullRomCurve3([...puntos]), TRAMOS_DE_UN_TUBO, radio, LADOS_DE_UN_TUBO);
}

/** Una caja con las orillas redondeadas (las cajas de esquinas filosas dejan huecos en el contorno). */
export function formaDeCaja(ancho: number, alto: number, fondo: number, radioDeLaOrilla: number): BufferGeometry {
  const TRAMOS_DE_LA_ORILLA = 3;
  return new RoundedBoxGeometry(ancho, alto, fondo, TRAMOS_DE_LA_ORILLA, radioDeLaOrilla);
}

/**
 * La sombra de algo sobre el piso o la mesa: una mancha redonda de tinta transparente, acostada.
 * No lleva contorno ni cambia con la luz, igual que las sombras de los dibujos.
 */
export function sombraDePiso(radio: number): Mesh {
  const sombra = new Mesh(new CircleGeometry(radio, LADOS_DE_LO_REDONDO), colorSinLuz(COLORES.tinta, OPACIDAD_DE_LA_SOMBRA));
  sombra.rotation.x = -CUARTO_DE_VUELTA;
  return sombra;
}

/**
 * Mete una figura en un grupo, recorrida para que su centro quede en el origen del grupo.
 * Sirve para lo que da vueltas en el aire: así gira sobre sí mismo y no alrededor de una punta.
 */
export function centrar(figura: Object3D): Group {
  const centro = new Box3().setFromObject(figura).getCenter(new Vector3());
  figura.position.sub(centro);
  const grupo = new Group();
  grupo.add(figura);
  return grupo;
}
