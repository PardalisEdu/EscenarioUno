// El sonido del sitio: lo que dicen los personajes desde la interfaz, los sonidos cortos de la interfaz y el
// silencio del botón de la bocina.
//
// En cuanto existe el juego, la voz pasa por `juego.decir`: así espera su turno detrás de las líneas del juego
// (nunca se enciman), respeta el volumen y el silencio, y usa la voz grabada si el nivel la tiene.
// Antes (en la pantalla de inicio, que sale antes de crear el juego) se usa la voz del navegador, con el mismo
// tono y la misma velocidad de cada personaje.
//
// El silencio se recuerda en el navegador: quien lo quitó en una casa donde alguien duerme no quiere que el
// juego vuelva a sonar al abrirlo otra vez.

import { VOCES_DE_LOS_PERSONAJES } from './voces.ts';
import type { QuienHabla } from './voces.ts';
import type { Juego } from '../motor.ts';

const CARPETA_DE_SONIDOS = '/niveles/comun/sonido/';
const CLAVE_DEL_SILENCIO = 'pardalis:escenario-uno:silencio';
/** El volumen de los sonidos de la interfaz: un poco más bajo que el del juego, para acompañar sin tapar las voces. */
const VOLUMEN_DE_LOS_SONIDOS = 0.7;
/** Lo más que se espera a la voz del navegador, por si nunca avisa que terminó. */
const ESPERA_MAXIMA_DE_UNA_VOZ_EN_MILISEGUNDOS = 6000;

/** Una frase de un personaje. `clave` es su voz grabada (`vo_<quien>_<algo>`), aunque todavía no exista. */
export interface Frase {
  readonly quien: QuienHabla;
  readonly texto: string;
  readonly idioma: 'es' | 'en';
  readonly clave: string;
}

let juegoConectado: Juego | undefined;
let silenciadoSinJuego = leerSilencioGuardado();
/** Cuenta cada frase pedida: una secuencia de frases se detiene si alguien pidió otra después. */
let turnoDeLaVoz = 0;
const oyentesDelSilencio = new Set<(silenciado: boolean) => void>();
const sonidosSonando = new Set<HTMLAudioElement>();

/** Desde aquí la voz y el silencio son los del juego. Se llama en cuanto `crearEscenario` lo entrega. */
export function conectarSonidoAlJuego(juego: Juego): void {
  juegoConectado = juego;
  juego.silenciado = silenciadoSinJuego;
}

/**
 * Calla lo que diga la voz del navegador antes de que exista el juego (un saludo de la pantalla de inicio), para
 * que no se encime con lo primero que diga el juego. Con el juego ya conectado no hace nada: ahí cancelar la voz
 * del navegador cortaría también las líneas del motor.
 */
export function callarLaVozSinJuego(): void {
  if (juegoConectado !== undefined || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
}

/** El juego se destruyó: se vuelve a la voz del navegador sin perder el silencio elegido. */
export function desconectarSonidoDelJuego(): void {
  if (juegoConectado !== undefined) silenciadoSinJuego = juegoConectado.silenciado;
  juegoConectado = undefined;
}

export function estaSilenciado(): boolean {
  if (juegoConectado !== undefined) return juegoConectado.silenciado;
  return silenciadoSinJuego;
}

export function cambiarSilencio(silenciado: boolean): void {
  silenciadoSinJuego = silenciado;
  if (juegoConectado !== undefined) juegoConectado.silenciado = silenciado;
  if (silenciado) callarLaVozSinJuego();
  for (const sonido of sonidosSonando) {
    sonido.muted = silenciado;
  }
  guardarSilencio(silenciado);
  for (const oyente of oyentesDelSilencio) {
    oyente(silenciado);
  }
}

/** Avisa cada vez que cambia el silencio, hasta que se cancela `senal`. */
export function alCambiarElSilencio(oyente: (silenciado: boolean) => void, senal: AbortSignal): void {
  oyentesDelSilencio.add(oyente);
  senal.addEventListener('abort', () => oyentesDelSilencio.delete(oyente), { once: true });
}

/**
 * Toca un sonido de `niveles/comun/sonido/` (`sfx_pop`) con el volumen de los efectos del juego.
 * Si el navegador no deja (todavía no hay un toque), no pasa nada.
 */
export function tocarSonido(clave: string, volumen = VOLUMEN_DE_LOS_SONIDOS): HTMLAudioElement {
  const sonido = new Audio(`${CARPETA_DE_SONIDOS}${clave}.wav`);
  sonido.volume = volumen * volumenDeLosEfectos();
  sonido.muted = estaSilenciado();
  sonidosSonando.add(sonido);
  sonido.addEventListener('ended', () => sonidosSonando.delete(sonido), { once: true });
  sonido.play().catch(() => sonidosSonando.delete(sonido));
  return sonido;
}

/**
 * Calla lo que esté diciendo la interfaz (y detiene una secuencia de `decirSeguido`): al cerrar el cuaderno o la
 * pantalla del final, lo que se decía ahí ya no viene al caso. Nunca corta las líneas del juego.
 */
export function callarLaInterfaz(): void {
  turnoDeLaVoz++;
  if (juegoConectado !== undefined) {
    juegoConectado.callar();
    return;
  }
  callarLaVozSinJuego();
}

/** Dice una frase con la voz de su personaje. Corta la frase anterior de la interfaz (nunca las del juego). */
export function decir(frase: Frase): Promise<void> {
  turnoDeLaVoz++;
  return decirSinPedirTurno(frase);
}

/**
 * Dice varias frases, una tras otra. Si mientras tanto se pide otra frase (un toque nuevo), la secuencia se
 * detiene: se oye lo último que se tocó y no una fila de frases viejas.
 */
export async function decirSeguido(frases: readonly Frase[]): Promise<void> {
  turnoDeLaVoz++;
  const miTurno = turnoDeLaVoz;
  for (const frase of frases) {
    if (turnoDeLaVoz !== miTurno) return;
    await decirSinPedirTurno(frase);
  }
}

function decirSinPedirTurno(frase: Frase): Promise<void> {
  const voz = VOCES_DE_LOS_PERSONAJES[frase.quien];
  if (juegoConectado !== undefined) {
    return juegoConectado.decir(frase.texto, { idioma: frase.idioma, clave: frase.clave, voz }).catch((error) => {
      console.warn('[escenario-uno] no se pudo decir una frase:', error);
    });
  }
  return decirConLaVozDelNavegador(frase);
}

/** Antes de que exista el juego: la voz del navegador, con el tono y la velocidad del personaje. */
function decirConLaVozDelNavegador(frase: Frase): Promise<void> {
  if (silenciadoSinJuego || !('speechSynthesis' in window)) return Promise.resolve();
  const voz = VOCES_DE_LOS_PERSONAJES[frase.quien];
  return new Promise((terminar) => {
    const enunciado = new SpeechSynthesisUtterance(frase.texto);
    enunciado.lang = frase.idioma === 'en' ? 'en-US' : 'es-MX';
    enunciado.pitch = voz.tono;
    enunciado.rate = voz.velocidad;
    const limite = setTimeout(terminar, ESPERA_MAXIMA_DE_UNA_VOZ_EN_MILISEGUNDOS);
    const alAcabar = (): void => {
      clearTimeout(limite);
      terminar();
    };
    enunciado.addEventListener('end', alAcabar, { once: true });
    enunciado.addEventListener('error', alAcabar, { once: true });
    speechSynthesis.cancel();
    speechSynthesis.speak(enunciado);
  });
}

/** El volumen general por el de los efectos del juego; 1 mientras no hay juego. */
function volumenDeLosEfectos(): number {
  if (juegoConectado === undefined) return 1;
  return juegoConectado.volumen * juegoConectado.volumenes.efectos;
}

function leerSilencioGuardado(): boolean {
  try {
    return localStorage.getItem(CLAVE_DEL_SILENCIO) === 'si';
  } catch {
    // En modo privado el navegador puede no dejar leer: se empieza con sonido.
    return false;
  }
}

function guardarSilencio(silenciado: boolean): void {
  try {
    if (silenciado) localStorage.setItem(CLAVE_DEL_SILENCIO, 'si');
    else localStorage.removeItem(CLAVE_DEL_SILENCIO);
  } catch (error) {
    console.warn('[escenario-uno] no se pudo recordar el silencio:', error);
  }
}
