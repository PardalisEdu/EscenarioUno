// Los chiles con volumen: el verde de la verdulería y los dos secos del puesto de Doña Igu
// (el guajillo, largo y rojo; el ancho, chaparro, panzón y casi negro). Todos son la misma figura
// con otras medidas y otro color: un cono doblado con su rabito verde.

import { Group } from 'three';
import { doblar, formaDeTorno, pieza } from '../escena3d/piezas3d.ts';
import { crearTallo } from './hojas.ts';

export type TipoDeChile = 'verde' | 'guajillo' | 'ancho';

interface AspectoDeChile {
  readonly color: string;
  readonly largo: number;
  /** Lo más gordo que es, de un lado al otro. */
  readonly ancho: number;
  /** Qué tanto se dobla: 0 es derechito. */
  readonly curvatura: number;
}

const ASPECTOS: Readonly<Record<TipoDeChile, AspectoDeChile>> = {
  verde: { color: '#3aa655', largo: 1.05, ancho: 0.34, curvatura: 0.22 },
  guajillo: { color: '#c8281c', largo: 1.2, ancho: 0.32, curvatura: 0.2 },
  ancho: { color: '#6a1f1a', largo: 0.85, ancho: 0.62, curvatura: 0.1 },
};

const COLOR_DEL_RABITO = '#5d9a3c';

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
  chile.add(pieza(doblar(perfil, aspecto.curvatura), aspecto.color));

  const rabito = crearTallo(0.22, 0.04, COLOR_DEL_RABITO);
  // El rabito sale de arriba, que por el doblez quedó recorrido hacia la derecha.
  rabito.position.set(aspecto.curvatura * largo * largo, largo - 0.02, 0);
  chile.add(rabito);
  return chile;
}
