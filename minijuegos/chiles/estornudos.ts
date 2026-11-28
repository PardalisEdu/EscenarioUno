// Los estornudos de Doña Igu: así empezó todo, y a la mitad del juego le vuelve a dar comezón en la nariz.
// Con cada «¡achú!» se echa para atrás, se va para adelante y de su boca salen disparados unos chiles
// que suben, frenan y bajan despacito, igual que los demás.

import { animar } from '../comun/piezas.ts';
import { soltarCosa } from './lluvia.ts';
import { elegirUnChileQueFalte } from './partida.ts';
import type { Partida } from './partida.ts';

/** Lo que tarda Doña Igu en echarse para atrás antes del «¡achú!» (la animación `chiles-igu-achu`). */
const RETRASO_HASTA_EL_ACHU_EN_MILISEGUNDOS = 260;
/** Los chiles de un estornudo no salen todos juntos: uno tras otro, muy seguido. */
const PAUSA_ENTRE_CHILES_EN_MILISEGUNDOS = 160;
/** Dónde está la boca de Doña Igu en su dibujo: qué tan abajo de su cabeza y qué tanto antes de su orilla derecha. */
const BOCA_DE_IGU_DESDE_ARRIBA = 0.3;
const BOCA_DE_IGU_DESDE_LA_DERECHA = 0.12;
/** Los chiles salen hacia esta parte del ancho del cielo, repartidos para que no caigan encimados. */
const PRIMER_LUGAR_DE_LLEGADA = 0.25;
const ANCHO_DONDE_LLEGAN = 0.55;
/**
 * La salida nunca queda fuera del cielo, aunque Doña Igu se vea chiquita o grande. A lo ancho se deja,
 * además, medio chile de aire (en unidades del mundo): el cielo recorta lo que se sale y el chile se vería
 * salir de una rendija en vez de la boca de Doña Igu.
 */
const ORILLA_MINIMA = 0.02;
const ORILLA_MAXIMA = 0.9;
const MEDIO_CHILE_EN_UNIDADES_DEL_MUNDO = 0.7;

export interface ComoEstornuda {
  /** Si además la escena se sacude: el segundo estornudo es más fuerte. */
  readonly sacudir: boolean;
}

/** Doña Igu estornuda y salen disparados `chiles` chiles de los que todavía faltan. */
export async function estornudar(partida: Partida, chiles: number, como: ComoEstornuda): Promise<void> {
  const { marco, igu, escena, senalDeLaFase } = partida;
  marco.sonar('sfx_achu');
  animar(igu.elemento, 'chiles-igu-achu');
  if (como.sacudir) animar(escena, 'chiles-sacudida');
  await marco.esperar(RETRASO_HASTA_EL_ACHU_EN_MILISEGUNDOS, senalDeLaFase);

  for (let numero = 0; numero < chiles; numero++) {
    if (senalDeLaFase.aborted) return;
    const chile = elegirUnChileQueFalte(partida.contadores);
    if (chile === null) return;
    const boca = bocaDeIgu(partida);
    // Cada chile llega a su pedazo del ancho, con un poco de azar dentro de él.
    const haciaX = PRIMER_LUGAR_DE_LLEGADA + (ANCHO_DONDE_LLEGAN * (numero + marco.contexto.azar())) / chiles;
    partida.cosas.push(soltarCosa(partida.cielo, chile, { ...boca, haciaX }));
    await marco.esperar(PAUSA_ENTRE_CHILES_EN_MILISEGUNDOS, senalDeLaFase);
  }
}

/** Dónde queda la boca de Doña Igu, en fracciones del cielo (que empieza justo a su derecha). */
function bocaDeIgu(partida: Partida): { x: number; y: number } {
  const igu = partida.igu.elemento.getBoundingClientRect();
  const cielo = partida.cielo.elemento.getBoundingClientRect();
  if (cielo.width === 0 || cielo.height === 0) return { x: ORILLA_MINIMA, y: BOCA_DE_IGU_DESDE_ARRIBA };
  const x = (igu.right - igu.width * BOCA_DE_IGU_DESDE_LA_DERECHA - cielo.left) / cielo.width;
  const y = (igu.top + igu.height * BOCA_DE_IGU_DESDE_ARRIBA - cielo.top) / cielo.height;
  const orillaIzquierda = Math.max(ORILLA_MINIMA, MEDIO_CHILE_EN_UNIDADES_DEL_MUNDO / partida.cielo.ancho());
  return { x: Math.min(ORILLA_MAXIMA, Math.max(orillaIzquierda, x)), y: Math.min(ORILLA_MAXIMA, Math.max(ORILLA_MINIMA, y)) };
}
