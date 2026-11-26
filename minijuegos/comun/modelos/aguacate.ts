// El aguacate con volumen, partido a la mitad: la cáscara verde oscuro por fuera, la pulpa clara y el hueso.
// Está recostado, enseñando la pulpa hacia arriba y hacia el frente.

import { Group, Mesh, Shape, ShapeGeometry } from 'three';
import { colorPlano } from '../escena3d/materiales.ts';
import { formaDeBola, formaDeTorno, pieza } from '../escena3d/piezas3d.ts';
import type { PuntoDelPerfil } from '../escena3d/piezas3d.ts';

const COLOR_DE_LA_CASCARA = '#2f7d3c';
const COLOR_DE_LA_PULPA = '#d9e68a';
const COLOR_DEL_HUESO = '#8a5428';
/** Medio contorno del aguacate, de abajo hacia arriba: panzón abajo y angosto arriba, como una pera. */
const PERFIL: readonly PuntoDelPerfil[] = [[0, 0], [0.24, 0.04], [0.38, 0.3], [0.3, 0.62], [0.17, 0.88], [0.08, 0.98], [0, 1]];
/** La pulpa se ve tantito más chica que la cáscara, para que la cáscara le haga orilla. */
const TAMANO_DE_LA_PULPA = 0.88;
const MEDIA_VUELTA = 0.5;

/** El medio aguacate apoyado en el piso (su base está en y = 0). Mide más o menos 1 de largo. */
export function crearAguacate(): Group {
  const mitad = new Group();
  // Media vuelta de torno: queda la mitad de atrás, como una cuchara.
  const cascara = pieza(formaDeTorno(PERFIL, true, MEDIA_VUELTA), COLOR_DE_LA_CASCARA);
  // El torno empieza su vuelta hacia el frente; se gira un cuarto para que el lado abierto mire al frente.
  cascara.rotation.y = Math.PI / 2;

  const pulpa = new Mesh(new ShapeGeometry(contornoDeLaPulpa()), colorPlano(COLOR_DE_LA_PULPA));
  pulpa.scale.setScalar(TAMANO_DE_LA_PULPA);
  pulpa.position.set(0, 0.06, 0.01);

  const hueso = pieza(formaDeBola(0.17), COLOR_DEL_HUESO);
  hueso.position.set(0, 0.32, 0.03);
  mitad.add(cascara, pulpa, hueso);

  // Se hizo parado; aquí se recuesta hacia atrás para enseñar la pulpa.
  mitad.rotation.x = -1.1;
  mitad.rotation.z = 0.35;
  mitad.position.set(0.15, 0.2, 0.45);
  const aguacate = new Group();
  aguacate.add(mitad);
  return aguacate;
}

/** El contorno completo de la pulpa, visto de frente: el perfil de un lado y su reflejo del otro. */
function contornoDeLaPulpa(): Shape {
  const contorno = new Shape();
  const [primerRadio, primeraAltura] = PERFIL[0]!; // el perfil es una lista fija con varios puntos
  contorno.moveTo(primerRadio, primeraAltura);
  for (const [radio, altura] of PERFIL) {
    contorno.lineTo(radio, altura);
  }
  for (const [radio, altura] of [...PERFIL].reverse()) {
    contorno.lineTo(-radio, altura);
  }
  return contorno;
}
