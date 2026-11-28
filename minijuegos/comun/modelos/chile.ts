// Los chiles con volumen: el verde de la verdulería y los dos secos del puesto de Doña Igu
// (el guajillo, largo y rojo; el ancho, chaparro, panzón, café rojizo y arrugado). Todos son la misma figura
// con otras medidas y otro color: un cono doblado con su rabito verde.
//
// El ancho de verdad es casi negro, pero aquí no puede serlo: con un color tan oscuro como la tinta del contorno,
// el contorno y el lado de la sombra se pierden y el chile queda como una mancha sin forma. Por eso es un café
// rojizo más claro que la tinta, con las arrugas claras de su dibujo. Su dibujo (item_chile_ancho.svg) usa los
// mismos dos colores: así el contador y la tarjeta enseñan el mismo chile que cae.

import { Group } from 'three';
import type { CanvasTexture, MeshToonMaterial } from 'three';
import { colorPlano } from '../escena3d/materiales.ts';
import { doblar, formaDeTorno, pieza } from '../escena3d/piezas3d.ts';
import { texturaDeRayasALoLargo } from '../escena3d/texturas.ts';
import { crearTallo } from './hojas.ts';

export type TipoDeChile = 'verde' | 'guajillo' | 'ancho';

interface AspectoDeChile {
  readonly color: string;
  readonly largo: number;
  /** Lo más gordo que es, de un lado al otro. */
  readonly ancho: number;
  /** Qué tanto se dobla: 0 es derechito. */
  readonly curvatura: number;
  /** El color de sus arrugas, si las tiene: rayas a lo largo, de la punta al rabito. */
  readonly arrugas?: string;
}

const ASPECTOS: Readonly<Record<TipoDeChile, AspectoDeChile>> = {
  verde: { color: '#3aa655', largo: 1.05, ancho: 0.34, curvatura: 0.22 },
  guajillo: { color: '#c8281c', largo: 1.2, ancho: 0.32, curvatura: 0.2 },
  ancho: { color: '#8a3226', largo: 0.85, ancho: 0.62, curvatura: 0.1, arrugas: '#b35a3e' },
};

const COLOR_DEL_RABITO = '#5d9a3c';
/** Cuántas arrugas tiene un chile arrugado, repartidas alrededor. */
const ARRUGAS_ALREDEDOR = 6;

/**
 * Un chile parado, con la punta abajo (en el origen) y el rabito arriba. Para acostarlo o hacerlo girar
 * se le cambian `position` y `rotation` desde afuera.
 */
export function crearChile(tipo: TipoDeChile): Group {
  const aspecto = ASPECTOS[tipo];
  const radio = aspecto.ancho / 2;
  const largo = aspecto.largo;
  const chile = new Group();

  // De la punta (abajo) a los hombros (arriba): se engorda poco a poco y se cierra de golpe.
  const perfil = formaDeTorno([[0, 0], [radio * 0.25, largo * 0.08], [radio * 0.7, largo * 0.45], [radio, largo * 0.8], [radio * 0.8, largo * 0.95], [0, largo]]);
  chile.add(pieza(doblar(perfil, aspecto.curvatura), materialDelChile(tipo, aspecto)));

  const rabito = crearTallo(0.22, 0.04, COLOR_DEL_RABITO);
  // El rabito sale de arriba, que por el doblez quedó recorrido hacia la derecha.
  rabito.position.set(aspecto.curvatura * largo * largo, largo - 0.02, 0);
  chile.add(rabito);
  return chile;
}

/** Las arrugas de cada tipo, pintadas una sola vez: caen muchos chiles y todos usan la misma textura. */
const texturasDeArrugas = new Map<TipoDeChile, CanvasTexture>();

/** Color plano; si el chile tiene arrugas, el color lleva sus rayas encima. */
function materialDelChile(tipo: TipoDeChile, aspecto: AspectoDeChile): string | MeshToonMaterial {
  if (aspecto.arrugas === undefined) return aspecto.color;
  let arrugas = texturasDeArrugas.get(tipo);
  if (arrugas === undefined) {
    arrugas = texturaDeRayasALoLargo(aspecto.color, aspecto.arrugas, ARRUGAS_ALREDEDOR);
    texturasDeArrugas.set(tipo, arrugas);
  }
  // El color va en las rayas; el material queda blanco para no oscurecerlas.
  return colorPlano('#ffffff', arrugas);
}
