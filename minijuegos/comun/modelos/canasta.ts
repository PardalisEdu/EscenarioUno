// La canasta con volumen: tejida, más ancha arriba que abajo y abierta, para que se vea lo que le cae adentro.

import { DoubleSide, Group, Mesh, TorusGeometry } from 'three';
import { COLORES, colorPlano, colorSinLuz, contornoDeTinta } from '../escena3d/materiales.ts';
import { formaDeTorno, pieza, sombraDePiso } from '../escena3d/piezas3d.ts';
import { texturaDeFranjas } from '../escena3d/texturas.ts';

/** Lo que mide la boca de la canasta, de un lado al otro, por dentro. */
export const ANCHO_DE_LA_BOCA_DE_LA_CANASTA = 2;
export const ALTO_DE_LA_CANASTA = 1.15;
const RADIO_DE_LA_BOCA = ANCHO_DE_LA_BOCA_DE_LA_CANASTA / 2;
const RADIO_DEL_FONDO = 0.66;
const GROSOR_DE_LA_ORILLA = 0.08;
/** Cuántas vueltas de tejido se ven en la pared (cada vuelta son una raya clara y una oscura). */
const VUELTAS_DEL_TEJIDO = 4;
const CUARTO_DE_VUELTA = Math.PI / 2;

/** La canasta apoyada en el piso (su base está en y = 0), con el centro de su fondo en el origen. */
export function crearCanasta(): Group {
  const canasta = new Group();
  const tejido = texturaDeFranjas(
    Array.from({ length: VUELTAS_DEL_TEJIDO }, () => [[COLORES.maderaClara, 3], [COLORES.madera, 1]] as const).flat(),
  );
  // El color es blanco porque el color de verdad lo pone el tejido. Se ve por los dos lados: por la boca se asoma el interior.
  const mimbre = colorPlano('#ffffff', tejido);
  mimbre.side = DoubleSide;
  canasta.add(pieza(formaDeTorno([[RADIO_DEL_FONDO, 0], [RADIO_DE_LA_BOCA, ALTO_DE_LA_CANASTA]], false), mimbre));

  // El fondo oscuro que se ve por la boca.
  const interior = sombraDePiso(RADIO_DE_LA_BOCA * 0.9);
  interior.material = colorSinLuz(COLORES.maderaOscura);
  interior.position.y = ALTO_DE_LA_CANASTA * 0.8;
  canasta.add(interior);

  const forma = new TorusGeometry(RADIO_DE_LA_BOCA, GROSOR_DE_LA_ORILLA, 8, 28);
  const orilla = new Mesh(forma, colorPlano(COLORES.madera));
  orilla.add(new Mesh(forma, contornoDeTinta()));
  orilla.rotation.x = CUARTO_DE_VUELTA;
  orilla.position.y = ALTO_DE_LA_CANASTA;
  canasta.add(orilla);
  return canasta;
}
