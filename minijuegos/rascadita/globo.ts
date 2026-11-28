// El globo de la «Rascadita»: sale desinflado (es el premio chistoso) y se infla soplándole, es decir,
// tocándolo tres veces. Cada soplido lo hace crecer con un tono más agudo; al tercero se vuelve un globote
// redondo que flota.
//
// Mientras espera el soplido se bambolea tantito, para que se note que se puede tocar.
// Si nadie lo toca en un rato (contado desde que Don Tlacua termina de explicar), se infla solo: nadie se
// queda atorado sin entender qué hacer.

import type { Marco } from '../comun/marco.ts';
import { crear, esperar } from '../comun/piezas.ts';
import type { PantallaDelBoleto } from './pantalla.ts';
import type { Premio } from './premios.ts';

/** El dibujo del globo ya inflado; la tarjeta del final enseña este. */
export const DIBUJO_DEL_GLOBO_INFLADO = 'globo_inflado';
/** Cuánto crece el globo desinflado con cada soplido antes del último, que ya lo infla. */
const TAMANOS_DE_CADA_SOPLIDO = [1.25, 1.5];
/** Uno más que los tamaños: el último soplido es el que lo infla. */
const SOPLIDOS_PARA_INFLAR = TAMANOS_DE_CADA_SOPLIDO.length + 1;
/** Los tonos de cada soplido, de grave a agudo (do, mi, sol). */
const TONOS_DE_CADA_SOPLIDO_EN_HERTZ = [523, 659, 784];
const DURACION_DEL_TONO_DEL_SOPLIDO_EN_SEGUNDOS = 0.14;
const TIEMPO_PARA_INFLARSE_SOLO_EN_MILISEGUNDOS = 6000;
const CLASE_DEL_GLOBO_INFLADO = 'rascadita-globo-inflado';
const CLASE_DE_LA_VENTANA_QUE_ESPERA_EL_SOPLIDO = 'rascadita-globo-esperando';

/** Deja inflar el globo del boleto. Termina cuando ya está inflado (o si el minijuego se cerró). */
export async function inflarElGlobo(marco: Marco, pantalla: PantallaDelBoleto, premio: Premio): Promise<void> {
  // Un botón invisible del tamaño de la ventana: el dedo no tiene que atinarle al dibujo, y el teclado también sirve.
  const boton = crear('button', 'rascadita-globo-boton', pantalla.ventana);
  boton.type = 'button';
  boton.setAttribute('aria-label', 'Inflar el globo');
  boton.focus({ preventScroll: true });
  pantalla.ventana.classList.add(CLASE_DE_LA_VENTANA_QUE_ESPERA_EL_SOPLIDO);
  const explicacion = pantalla.tlacua.hablarMientras(marco.decir(premio.anuncio, 'es', premio.claveDelAnuncio));

  for (let soplido = 0; soplido < SOPLIDOS_PARA_INFLAR; soplido++) {
    // El primer rato se cuenta desde que acaba la explicación: si no, con la voz larga casi no habría tiempo.
    const antesDeContar = soplido === 0 ? explicacion : Promise.resolve();
    const loTocaron = await esperarUnSoplido(marco, boton, antesDeContar);
    if (marco.senal.aborted) return;
    if (!loTocaron) break; // se tardó: el globo se infla solo
    soplar(marco, pantalla.premio, soplido);
  }
  boton.remove();
  pantalla.ventana.classList.remove(CLASE_DE_LA_VENTANA_QUE_ESPERA_EL_SOPLIDO);
  inflar(marco, pantalla.premio);
}

/**
 * Termina con `true` si tocaron el globo, o con `false` si pasó el rato sin tocarlo.
 * El rato empieza a contar cuando se cumple `antesDeContar`; tocarlo antes también cuenta.
 */
async function esperarUnSoplido(marco: Marco, boton: HTMLButtonElement, antesDeContar: Promise<unknown>): Promise<boolean> {
  // Esta señal apaga el oyente y la espera de este soplido, pase lo que pase primero.
  const soplido = new AbortController();
  const senal = AbortSignal.any([marco.senal, soplido.signal]);
  const toque = new Promise<boolean>((cumplir) => {
    boton.addEventListener('click', () => cumplir(true), { once: true, signal: senal });
  });
  const seTardo = antesDeContar
    .then(() => esperar(TIEMPO_PARA_INFLARSE_SOLO_EN_MILISEGUNDOS, senal))
    .then(() => false);
  const loTocaron = await Promise.race([toque, seTardo]);
  soplido.abort();
  return loTocaron;
}

/** Un soplido: el globo crece un poco y suena un tono más agudo que el anterior. */
function soplar(marco: Marco, globo: HTMLImageElement, soplido: number): void {
  const tono = TONOS_DE_CADA_SOPLIDO_EN_HERTZ[soplido];
  if (tono !== undefined) marco.contexto.audio.tocarTono(tono, DURACION_DEL_TONO_DEL_SOPLIDO_EN_SEGUNDOS);
  const tamano = TAMANOS_DE_CADA_SOPLIDO[soplido];
  // `scale` y no `transform`: el `transform` es el de la animación con que el premio salió del boleto.
  if (tamano !== undefined) globo.style.scale = String(tamano);
}

/** El globo ya inflado: cambia de dibujo, flota y suena alegre. */
function inflar(marco: Marco, globo: HTMLImageElement): void {
  globo.style.removeProperty('scale');
  globo.src = marco.contexto.assets.url(DIBUJO_DEL_GLOBO_INFLADO);
  globo.classList.add(CLASE_DEL_GLOBO_INFLADO);
  marco.sonar('sfx_pop');
  marco.sonar('sfx_bien');
}
