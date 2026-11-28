// Las estrellas de la pantalla del final: salen una por una, cada una con su sonido, y al final el número
// grande con el total. Junto a ellas puede ir la flor que le llevaron a mamá.
//
// Todas las estrellas (y el número) se ponen desde el principio, escondidas, y se van enseñando: así el
// renglón ya mide lo que va a medir y nada brinca mientras se cuentan. Con ese tamaño se decide cuántas van
// en cada renglón, midiendo el lugar que de veras hay: junto a la foto (pantallas anchas) es poco, debajo de
// ella es más, y cambia con cada pantalla. Una niña o un niño cuenta las estrellas con la vista, así que
// ninguna puede quedar debajo del número, de la flor o de la foto.

import { crear, crearDibujoDeCosa } from './elementos.ts';
import { tocarSonido } from './sonido.ts';

export interface EstrellasDelFinal {
  /** Cuánto dura la cuenta desde que empieza, para que lo demás espere a que termine. */
  readonly duracionEnMilisegundos: number;
  /** Vuelve a acomodar las estrellas en renglones (al cambiar el tamaño de la ventana). */
  acomodar(): void;
}

/** Cada estrella aparece después de la anterior, para contarlas con la vista. */
const PAUSA_ENTRE_ESTRELLAS_EN_MILISEGUNDOS = 250;
/** Con muchas estrellas se cuentan más rápido: la cuenta completa nunca pasa de este tiempo. */
const DURACION_MAXIMA_DE_LA_CUENTA_EN_MILISEGUNDOS = 3000;
/** Más estrellas que estas ya no se dibujan: el número grande dice el total. */
const MAXIMO_DE_ESTRELLAS_DIBUJADAS = 15;
/**
 * Con más renglones que estos, las estrellas le quitarían demasiado alto a las palabras: entonces se hacen
 * un poco más chicas para caber en estos renglones.
 */
const MAXIMO_DE_RENGLONES = 4;
/** Ni apretadas se hacen más chicas que esto: se tienen que ver bien. */
const LADO_MINIMO_DE_LA_ESTRELLA_EN_PIXELES = 20;
/** Los navegadores redondean medidas: el renglón lleva este poquito de más para que no se le baje una estrella. */
const MARGEN_DE_REDONDEO_EN_PIXELES = 1;
const VOLUMEN_DE_CADA_ESTRELLA = 0.45;

/**
 * Pone las estrellas en `fila` (antes de la flor, si la hay) y las cuenta, empezando después de
 * `esperaAntesDeContar`. `despues` programa cada paso y se encarga de cancelarlos al cerrar la pantalla.
 */
export function contarEstrellas(
  fila: HTMLElement,
  total: number,
  esperaAntesDeContar: number,
  despues: (milisegundos: number, funcion: () => void) => void,
): EstrellasDelFinal {
  if (total <= 0) return { duracionEnMilisegundos: 0, acomodar: () => {} };
  const dibujadas = Math.min(total, MAXIMO_DE_ESTRELLAS_DIBUJADAS);
  const pausa = Math.min(PAUSA_ENTRE_ESTRELLAS_EN_MILISEGUNDOS, DURACION_MAXIMA_DE_LA_CUENTA_EN_MILISEGUNDOS / dibujadas);

  const renglon = crear('div', 'final-renglon-de-estrellas');
  const estrellas: HTMLElement[] = [];
  for (let cual = 0; cual < dibujadas; cual++) {
    estrellas.push(crearDibujoDeCosa('item_estrella', 'final-estrella final-por-salir', renglon));
  }
  const numero = crear('span', 'final-numero final-por-salir');
  numero.textContent = String(total);
  fila.prepend(renglon, numero);
  const acomodar = (): void => acomodarEnRenglones(fila, renglon, dibujadas);
  acomodar();

  estrellas.forEach((estrella, cual) => {
    despues(esperaAntesDeContar + cual * pausa, () => {
      // Antes de la primera, otra vez: la letra del número ya cargó y su ancho pudo cambiar.
      if (cual === 0) acomodar();
      estrella.classList.remove('final-por-salir');
      tocarSonido('sfx_estrella', VOLUMEN_DE_CADA_ESTRELLA);
    });
  });
  const duracion = dibujadas * pausa;
  despues(esperaAntesDeContar + duracion, () => numero.classList.remove('final-por-salir'));
  return { duracionEnMilisegundos: duracion, acomodar };
}

/**
 * Decide cuántos renglones hacen falta con el ancho que queda junto al número y la flor, y reparte las
 * estrellas parejo: siete son cuatro y tres, trece en cuatro renglones son 4, 3, 3 y 3 (nunca 4, 4, 4 y 1).
 * Cada renglón termina con un salto (`final-salto-de-renglon`). Si ni en `MAXIMO_DE_RENGLONES` caben de su
 * tamaño, se achican lo justo.
 */
function acomodarEnRenglones(fila: HTMLElement, renglon: HTMLElement, dibujadas: number): void {
  // Primero sin saltos y de su tamaño normal: así se mide el lugar que hay de veras, y no el que dejó el
  // acomodo anterior (debajo de la foto, la tarjeta se encoge a lo que lleva adentro).
  renglon.classList.remove('final-estrellas-apretadas');
  renglon.style.removeProperty('width');
  for (const salto of renglon.querySelectorAll('.final-salto-de-renglon')) {
    salto.remove();
  }
  const estrellas = [...renglon.children];
  const primera = estrellas[0];
  if (!(primera instanceof HTMLElement)) return;

  // Con `getComputedStyle` y no con `getBoundingClientRect`: la tarjeta entra con un brinco que la escala.
  const lado = Number.parseFloat(getComputedStyle(primera).width) || primera.offsetWidth;
  const hueco = Number.parseFloat(getComputedStyle(renglon).columnGap) || 0;
  const disponible = anchoParaLasEstrellas(fila, renglon);
  const caben = Math.max(1, Math.floor((disponible + hueco) / (lado + hueco)));
  const renglones = Math.min(Math.ceil(dibujadas / caben), MAXIMO_DE_RENGLONES);
  const enElMasLargo = Math.ceil(dibujadas / renglones);
  let ladoFinal = lado;
  if (enElMasLargo > caben) {
    ladoFinal = Math.max(Math.floor((disponible + hueco) / enElMasLargo - hueco), LADO_MINIMO_DE_LA_ESTRELLA_EN_PIXELES);
    renglon.style.setProperty('--lado-de-la-estrella', `${ladoFinal}px`);
    renglon.classList.add('final-estrellas-apretadas');
  }
  // El renglón mide lo que su renglón más largo: sin esto mediría todas las estrellas en fila.
  const ancho = enElMasLargo * ladoFinal + (enElMasLargo - 1) * hueco + MARGEN_DE_REDONDEO_EN_PIXELES;
  renglon.style.width = `${ancho}px`;

  // Los renglones con una estrella de más van primero: así el último nunca queda casi vacío.
  const conUnaDeMas = dibujadas % renglones;
  let siguiente = 0;
  for (let cual = 0; cual < renglones - 1; cual++) {
    siguiente += cual < conUnaDeMas || conUnaDeMas === 0 ? enElMasLargo : enElMasLargo - 1;
    estrellas[siguiente - 1]?.after(crear('span', 'final-salto-de-renglon'));
  }
}

/** El ancho de la fila menos lo que ocupan el número, la flor y los huecos entre ellos. */
function anchoParaLasEstrellas(fila: HTMLElement, renglon: HTMLElement): number {
  const hueco = Number.parseFloat(getComputedStyle(fila).columnGap) || 0;
  let ocupado = 0;
  for (const otro of fila.children) {
    if (otro === renglon || !(otro instanceof HTMLElement)) continue;
    ocupado += otro.offsetWidth + hueco;
  }
  return fila.clientWidth - ocupado;
}
