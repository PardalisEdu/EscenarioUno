// El salto de una tostada hasta el plato de las elegidas: sale de donde estaba (la mesa o la canasta),
// da una vuelta en el aire y cae en su lugar de la pila. Lo usan las dos partes del minijuego.

import type { Marco } from '../comun/marco.ts';
import { volarDandoVueltas } from '../comun/vuelo.ts';
import type { Plato } from './plato.ts';

const DURACION_DEL_VUELO_EN_MILISEGUNDOS = 520;
const ALTURA_DEL_VUELO_EN_PIXELES = 90;
const VUELTAS_EN_EL_AIRE = 1;

/**
 * Agrega una tostada al plato y la hace llegar volando desde `salida` (el lugar de la pantalla donde estaba).
 * `capa` es la pantalla del minijuego, dentro de la que se mueve la tostada que vuela.
 */
export async function saltarAlPlato(marco: Marco, plato: Plato, salida: DOMRect, capa: HTMLElement): Promise<void> {
  const tostadaEnElPlato = plato.agregarTostada();
  if (tostadaEnElPlato === undefined) return;
  await volarDandoVueltas(
    {
      dibujo: tostadaEnElPlato,
      salida,
      capa,
      clase: 'tostadas-tostada-en-el-aire',
      alturaDelArcoEnPixeles: ALTURA_DEL_VUELO_EN_PIXELES,
      vueltas: VUELTAS_EN_EL_AIRE,
      duracionEnMilisegundos: DURACION_DEL_VUELO_EN_MILISEGUNDOS,
    },
    marco.senal,
  );
}
