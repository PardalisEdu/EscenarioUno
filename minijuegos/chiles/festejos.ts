// Los festejos de la lluvia de chiles: lo que pasa cada vez que un chile cae en la canasta y la fiesta
// del final, cuando los dos contadores están llenos.
//
// Un chile atrapado se siente: suena una nota (más aguda con cada chile seguido, como una escalera),
// salta confeti de la canasta y una copia del chile vuela dando vueltas hasta su marca en el contador.

import { lanzarConfeti } from '../comun/escena3d/confeti.ts';
import { animar, esperar } from '../comun/piezas.ts';
import { tonoDeLaRacha } from '../comun/sonidos.ts';
import { volarDandoVueltas } from '../comun/vuelo.ts';
import type { Marca } from './contadores.ts';
import type { TipoDeChile } from './lluvia.ts';
import type { Partida } from './partida.ts';

/**
 * La escalera de notas de la racha: la escala pentatónica de do (do, re, mi, sol, la, do). Con ella cualquier
 * nota suena bien después de cualquier otra, así que la racha siempre suena alegre.
 */
const NOTAS_DE_LA_RACHA_EN_HERTZ = [523, 587, 659, 784, 880, 1047];
const DURACION_DE_UNA_NOTA_EN_SEGUNDOS = 0.12;

/** El vuelo del chile atrapado hasta su marca. */
const LADO_DEL_CHILE_QUE_VUELA_EN_PIXELES = 56;
const DURACION_DEL_VUELO_EN_MILISEGUNDOS = 560;
const ALTURA_DEL_ARCO_EN_PIXELES = 90;
const VUELTAS_EN_EL_AIRE = 1;

/** La fiesta del final. */
const PAUSA_PARA_QUE_LLEGUE_EL_ULTIMO_EN_MILISEGUNDOS = 450;
const SALTOS_DE_LA_CANASTA = 3;
const PAUSA_ENTRE_SALTOS_EN_MILISEGUNDOS = 90;
/** Doña Igu brinca de gusto dos veces: la segunda, cuando ya terminó la primera. */
const PAUSA_ENTRE_BRINCOS_DE_IGU_EN_MILISEGUNDOS = 600;
const PAUSA_DESPUES_DE_LA_FIESTA_EN_MILISEGUNDOS = 500;

/** Un chile que hacía falta cayó en la canasta: se cuenta y se festeja. */
export function celebrarLaAtrapada(partida: Partida, chile: TipoDeChile): void {
  const { marco, cielo, canasta, contadores, igu } = partida;
  const marca = contadores.sumar(chile);
  // El «pop» también sube con la racha, junto con su nota.
  marco.sonar('sfx_pop', { tono: tonoDeLaRacha(partida.racha) });
  const escalon = Math.min(partida.racha, NOTAS_DE_LA_RACHA_EN_HERTZ.length - 1);
  marco.contexto.audio.tocarTono(NOTAS_DE_LA_RACHA_EN_HERTZ[escalon]!, DURACION_DE_UNA_NOTA_EN_SEGUNDOS); // `escalon` nunca pasa del último
  partida.racha += 1;
  lanzarConfeti(cielo.escena3d, canasta.centroDeLaBoca());
  animar(igu.elemento, 'chiles-igu-feliz');
  if (marca !== undefined) void volarAlContador(partida, chile, marca);
}

/** Una copia del chile sale de la boca de la canasta y vuela dando vueltas hasta su marca; al llegar, la pinta. */
async function volarAlContador(partida: Partida, chile: TipoDeChile, marca: Marca): Promise<void> {
  const { marco, cielo, canasta, contadores, escena } = partida;
  const punto = cielo.escena3d.puntoEnElLienzo(canasta.centroDeLaBoca());
  const orillasDelCielo = cielo.elemento.getBoundingClientRect();
  const mitad = LADO_DEL_CHILE_QUE_VUELA_EN_PIXELES / 2;
  const salida = new DOMRect(
    orillasDelCielo.left + punto.x - mitad,
    orillasDelCielo.top + punto.y - mitad,
    LADO_DEL_CHILE_QUE_VUELA_EN_PIXELES,
    LADO_DEL_CHILE_QUE_VUELA_EN_PIXELES,
  );
  await volarDandoVueltas(
    {
      dibujo: marca.dibujo,
      salida,
      capa: escena,
      clase: 'chiles-vuelo',
      alturaDelArcoEnPixeles: ALTURA_DEL_ARCO_EN_PIXELES,
      vueltas: VUELTAS_EN_EL_AIRE,
      duracionEnMilisegundos: DURACION_DEL_VUELO_EN_MILISEGUNDOS,
    },
    marco.senal,
  );
  if (marco.senal.aborted) return;
  contadores.pintar(chile, marca);
}

/**
 * La fiesta del final, antes de pagar: la canasta salta tres veces echando confeti, Doña Igu brinca de gusto,
 * las marcas de los contadores hacen la ola y se dice «¡Los atrapaste todos!» (Bobby lo repite en inglés).
 * La escena sigue viva; solo se dejó de escuchar al jugador.
 */
export async function festejarElFinal(partida: Partida): Promise<void> {
  const { marco, voces, igu, bobby } = partida;
  await esperar(PAUSA_PARA_QUE_LLEGUE_EL_ULTIMO_EN_MILISEGUNDOS, marco.senal);
  if (marco.senal.aborted) return;
  marco.sonar('sfx_bien');
  partida.contadores.hacerLaOla();
  animar(igu.elemento, 'chiles-igu-feliz');
  void bobby.gesticular('bobby_feliz');

  const frase = voces.decirYaEnDosIdiomas(
    { texto: '¡Los atrapaste todos!', idioma: 'es', clave: 'vo_igu_todos', quien: igu },
    { texto: 'All of them!', idioma: 'en', clave: 'vo_bobby_all_of_them', quien: bobby },
  );
  await Promise.all([frase, saltarDeGusto(partida), brincarDosVeces(partida)]);
  await esperar(PAUSA_DESPUES_DE_LA_FIESTA_EN_MILISEGUNDOS, marco.senal);
}

async function saltarDeGusto(partida: Partida): Promise<void> {
  const { marco, cielo, canasta } = partida;
  for (let salto = 0; salto < SALTOS_DE_LA_CANASTA; salto++) {
    if (marco.senal.aborted) return;
    await canasta.saltar();
    marco.sonar('sfx_pop', { tono: tonoDeLaRacha(salto * 2) });
    lanzarConfeti(cielo.escena3d, canasta.centroDeLaBoca());
    await esperar(PAUSA_ENTRE_SALTOS_EN_MILISEGUNDOS, marco.senal);
  }
}

async function brincarDosVeces(partida: Partida): Promise<void> {
  await esperar(PAUSA_ENTRE_BRINCOS_DE_IGU_EN_MILISEGUNDOS, partida.marco.senal);
  animar(partida.igu.elemento, 'chiles-igu-feliz');
}
