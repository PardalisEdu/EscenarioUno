// Un puñado de papelitos de colores que salen volando de un punto y caen: el festejo de un acierto.
// Son cuadritos planos, sin contorno, como el confeti de los dibujos.

import { DoubleSide, Mesh, PlaneGeometry, Vector3 } from 'three';
import type { Material } from 'three';
import type { Escena3D } from './escena.ts';
import { COLORES, colorSinLuz } from './materiales.ts';
import { pideMenosMovimiento } from './movimientos.ts';

const COLORES_DEL_CONFETI = [COLORES.amarillo, COLORES.rosaMexicano, COLORES.turquesa, COLORES.crema, COLORES.naranja];
const PAPELITOS_POR_PUNADO = 16;
const LADO_DE_UN_PAPELITO = 0.13;
const DURACION_EN_SEGUNDOS = 0.95;
/** Qué tan rápido salen (unidades del mundo por segundo) y qué tan rápido los jala el piso. */
const RAPIDEZ_MINIMA = 2.2;
const RAPIDEZ_MAXIMA = 4.4;
const CAIDA_POR_SEGUNDO = 9;
const GIRO_MAXIMO_POR_SEGUNDO = 14;
const VUELTA_COMPLETA = 2 * Math.PI;

interface Papelito {
  readonly figura: Mesh;
  readonly material: Material;
  readonly rapidez: Vector3;
  readonly giroPorSegundo: number;
}

/** Lanza un puñado de confeti desde `origen`. Se quita solo cuando termina de caer. */
export function lanzarConfeti(escena3d: Escena3D, origen: Vector3): void {
  if (pideMenosMovimiento()) return;
  const forma = new PlaneGeometry(LADO_DE_UN_PAPELITO, LADO_DE_UN_PAPELITO);
  const papelitos: Papelito[] = [];
  for (let i = 0; i < PAPELITOS_POR_PUNADO; i++) {
    // Los colores se van turnando; el resto de la división da la vuelta a la lista.
    const color = COLORES_DEL_CONFETI[i % COLORES_DEL_CONFETI.length]!; // el resto siempre cae dentro de la lista
    const material = colorSinLuz(color);
    // Un papelito se ve por los dos lados mientras gira.
    material.side = DoubleSide;
    const figura = new Mesh(forma, material);
    figura.position.copy(origen);
    escena3d.mundo.add(figura);
    papelitos.push({ figura, material, rapidez: rapidezAlAzar(i), giroPorSegundo: (Math.random() - 0.5) * 2 * GIRO_MAXIMO_POR_SEGUNDO });
  }

  let segundosVolando = 0;
  const dejarDeMover = escena3d.enCadaCuadro((momento) => {
    const paso = momento.segundosDesdeElCuadroAnterior;
    segundosVolando += paso;
    for (const papelito of papelitos) {
      papelito.rapidez.y -= CAIDA_POR_SEGUNDO * paso;
      papelito.figura.position.addScaledVector(papelito.rapidez, paso);
      papelito.figura.rotation.x += papelito.giroPorSegundo * paso;
      papelito.figura.rotation.z += papelito.giroPorSegundo * paso;
    }
    if (segundosVolando < DURACION_EN_SEGUNDOS) return;

    dejarDeMover();
    for (const papelito of papelitos) {
      papelito.figura.removeFromParent();
      papelito.material.dispose();
    }
    forma.dispose();
  });
}

/** Hacia dónde y qué tan rápido sale el papelito número `indice`: repartidos en círculo y hacia arriba. */
function rapidezAlAzar(indice: number): Vector3 {
  const direccion = (indice / PAPELITOS_POR_PUNADO) * VUELTA_COMPLETA;
  const rapidez = RAPIDEZ_MINIMA + Math.random() * (RAPIDEZ_MAXIMA - RAPIDEZ_MINIMA);
  return new Vector3(Math.cos(direccion) * rapidez, Math.abs(Math.sin(direccion)) * rapidez + 1, (Math.random() - 0.3) * rapidez);
}
