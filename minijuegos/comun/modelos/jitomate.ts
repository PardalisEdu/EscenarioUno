// El jitomate con volumen: una bola roja achatada, con su estrellita de hojas verdes y el rabito arriba.

import { Group } from 'three';
import { COLORES } from '../escena3d/materiales.ts';
import { formaDeBola, pieza } from '../escena3d/piezas3d.ts';
import { crearHojaLarga, crearTallo } from './hojas.ts';

const HOJITAS_DE_LA_ESTRELLA = 5;
const VUELTA_COMPLETA = 2 * Math.PI;
const CUARTO_DE_VUELTA = Math.PI / 2;

/** El jitomate apoyado en el piso (su base está en y = 0). Mide más o menos 0.85 de ancho. */
export function crearJitomate(): Group {
  const jitomate = new Group();
  const cuerpo = pieza(formaDeBola(0.42), COLORES.rojo);
  cuerpo.scale.set(1, 0.84, 1);
  cuerpo.position.y = 0.35;
  jitomate.add(cuerpo);

  for (let i = 0; i < HOJITAS_DE_LA_ESTRELLA; i++) {
    const hojita = crearHojaLarga(0.26, 0.12);
    hojita.position.y = 0.69;
    // Acostadas sobre el jitomate, cada una apuntando a su lado, y con la punta tantito caída.
    hojita.rotation.order = 'YXZ';
    hojita.rotation.y = (i / HOJITAS_DE_LA_ESTRELLA) * VUELTA_COMPLETA;
    hojita.rotation.x = CUARTO_DE_VUELTA * 1.12;
    jitomate.add(hojita);
  }
  const rabito = crearTallo(0.16, 0.035);
  rabito.position.y = 0.69;
  jitomate.add(rabito);
  return jitomate;
}
