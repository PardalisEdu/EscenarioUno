// La bolsa del mandado con volumen: de rayas de colores, ovalada, abierta por arriba y con sus dos asas rosas.

import { DoubleSide, Group, Mesh, TorusGeometry } from 'three';
import { COLORES, colorPlano, colorSinLuz, contornoDeTinta } from '../escena3d/materiales.ts';
import { formaDeTorno, pieza, sombraDePiso } from '../escena3d/piezas3d.ts';
import { texturaDeFranjas } from '../escena3d/texturas.ts';

/** Qué tan aplastada es la bolsa de adelante hacia atrás, comparada con su ancho. */
const FONDO_DE_LA_BOLSA = 0.62;
const ALTO_DE_LA_BOLSA = 1.25;
const RADIO_DE_LA_BOCA = 0.82;
const RADIO_DEL_FONDO = 0.62;
const MEDIA_VUELTA = Math.PI;

/** La bolsa apoyada en el piso (su base está en y = 0). Mide más o menos 1.6 de ancho. */
export function crearBolsa(): Group {
  const bolsa = new Group();
  const rayas = texturaDeFranjas([
    [COLORES.naranja, 1],
    [COLORES.crema, 1],
    [COLORES.turquesa, 2],
    [COLORES.rosaMexicano, 1],
    [COLORES.crema, 1],
    [COLORES.amarillo, 1],
    [COLORES.turquesa, 2],
    [COLORES.rosaMexicano, 1],
  ]);
  // El color es blanco porque el color de verdad lo ponen las rayas. Se ve por los dos lados: por la boca se asoma el interior.
  const tela = colorPlano('#ffffff', rayas);
  tela.side = DoubleSide;
  // Solo la pared, de abajo hacia arriba: así las rayas se reparten parejas en toda su altura. El fondo no se ve.
  const cuerpo = pieza(formaDeTorno([[RADIO_DEL_FONDO, 0], [RADIO_DE_LA_BOCA, ALTO_DE_LA_BOLSA]], false), tela);
  cuerpo.scale.z = FONDO_DE_LA_BOLSA;
  bolsa.add(cuerpo);

  // El fondo oscuro que se ve por la boca: sin él, la bolsa parecería un vaso lleno hasta arriba.
  const interior = sombraDePiso(RADIO_DE_LA_BOCA * 0.94);
  interior.material = colorSinLuz(COLORES.maderaOscura);
  interior.scale.y = FONDO_DE_LA_BOLSA;
  interior.position.y = ALTO_DE_LA_BOLSA * 0.86;
  bolsa.add(interior);

  for (const lado of [-1, 1]) {
    bolsa.add(crearAsa(lado));
  }
  return bolsa;
}

/** Un asa: medio aro rosa parado sobre la orilla de adelante (`lado` 1) o la de atrás (`lado` -1). */
function crearAsa(lado: number): Mesh {
  const forma = new TorusGeometry(0.36, 0.06, 8, 20, MEDIA_VUELTA);
  const asa = new Mesh(forma, colorPlano(COLORES.rosaMexicano));
  asa.add(new Mesh(forma, contornoDeTinta()));
  asa.position.set(0, ALTO_DE_LA_BOLSA - 0.04, lado * RADIO_DE_LA_BOCA * FONDO_DE_LA_BOLSA * 0.9);
  // Las asas se abren tantito hacia afuera, como cuando la bolsa está en el piso.
  asa.rotation.x = lado * 0.3;
  return asa;
}
