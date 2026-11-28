// La tarjeta del final de cada minijuego: enseña «cuánto sacamos» con estrellas y con los dibujos
// de lo que nos llevamos. Siempre es una felicitación: una estrella también se celebra.
//
// Hay dos clases de tarjeta:
// - Con estrellas (de 1 a 3): las estrellas se llenan una por una y luego cae confeti.
// - Sin estrellas (`estrellas: 0`): es un premio. Lo que nos llevamos sale en grande, con rayos de sol que
//   giran detrás. Así se ve igual de festiva sin enseñar estrellas que el contador del mercado no va a sumar.
//
// Si el minijuego pasa `palabras`, después de la frase cada cosa brinca y el primo la nombra en inglés.
// La palomita para seguir funciona casi desde el principio: nadie tiene que esperar a que se diga todo. Solo al
// aparecer la tarjeta (y mientras siguen llegando Enter o Espacio) se queda un momento sin responder, tantito
// apagada: quien venía rascando o lanzando a puro Espacio no se la salta sin verla ni oír su premio.
//
// Para quien juega con teclado o con lector de pantalla, la tarjeta es un diálogo: la palomita recibe el foco
// (Enter sigue sin buscarla) y lo que quedó detrás del velo no se puede alcanzar con Tab mientras se ve.

import type { CambiosDeEstado, ValorDeEstado } from '../../motor.ts';
import type { Marco } from './marco.ts';
import { animar, crear, crearImagen } from './piezas.ts';
import { tonoDeLaRacha } from './sonidos.ts';

/** Cuántas estrellas hay como máximo en una tarjeta. */
export const ESTRELLAS_MAXIMAS = 3;

const PAUSA_ENTRE_ESTRELLAS_EN_MILISEGUNDOS = 380;
/** El respiro entre una palabra en inglés y la siguiente. */
const PAUSA_ENTRE_PALABRAS_EN_MILISEGUNDOS = 250;
/** Cuántos papelitos de confeti caen como mínimo, y cuántos más pueden caer al azar. */
const PAPELITOS_DE_CONFETI_MINIMOS = 18;
const PAPELITOS_DE_CONFETI_DE_MAS = 6;
/** Cuánto tarda en caer un papelito, como mínimo y cuánto más al azar. */
const CAIDA_DEL_CONFETI_EN_MILISEGUNDOS = 1400;
const CAIDA_DEL_CONFETI_DE_MAS_EN_MILISEGUNDOS = 900;
/** Hasta cuánto se tarda en soltar un papelito después del primero. */
const RETRASO_MAXIMO_DEL_CONFETI_EN_MILISEGUNDOS = 350;
/** Cuánto se ladea un papelito al caer, a cada lado. */
const VUELTAS_MAXIMAS_DEL_CONFETI_EN_GRADOS = 540;
/** Los colores del confeti: los de la paleta del juego (docs/ARTE.md). */
const COLORES_DEL_CONFETI = ['#fed449', '#e8338b', '#3aa655', '#17b5b0', '#f58220', '#fff6e0'];
const PORCENTAJE_COMPLETO = 100;
/**
 * Cuánto tarda la palomita en aceptar un toque después de aparecer, o después de la última vez que se apretó Enter
 * o Espacio sin que respondiera. Parecido al medio segundo con que el motor protege cada línea de un diálogo.
 */
const MILISEGUNDOS_ANTES_DE_ACEPTAR_LA_PALOMITA = 700;
const TECLAS_QUE_TOCAN_UN_BOTON = ['Enter', ' '];

export interface LoQueSacamos {
  /**
   * De 1 a 3 en una tarjeta con estrellas; quien termina siempre se lleva al menos una.
   * Con 0 es una tarjeta de premio, sin estrellas: para lo que no suma al contador del mercado.
   */
  readonly estrellas: number;
  /** Claves de los dibujos de lo que nos llevamos (por ejemplo `item_lechuga`). */
  readonly cosas: readonly string[];
  /** Lo que se dice al mostrar la tarjeta. */
  readonly frase: string;
  /**
   * La clave del audio grabado de `frase` (`vo_<quien>_…`): dice quién la dice, para que se oiga con su voz
   * (por ejemplo, el vendedor que entrega lo que se compró). Sin ella la dice el narrador.
   */
  readonly claveDeLaFrase?: string;
  /** El nombre en inglés de cada cosa, en el mismo orden que `cosas`. Se dicen, no se escriben. */
  readonly palabras?: readonly string[];
}

/** Muestra la tarjeta y termina cuando el jugador toca la palomita para seguir. */
export async function mostrarResultado(marco: Marco, sacamos: LoQueSacamos): Promise<void> {
  const esPremio = sacamos.estrellas <= 0;
  const velo = crear('div', 'mj-velo', marco.contexto.elemento);
  const tarjeta = crear('div', 'mj-tarjeta', velo);
  tarjeta.classList.toggle('mj-tarjeta-premio', esPremio);
  // El nombre del diálogo solo lo oye un lector de pantalla; en pantalla no se escribe nada.
  tarjeta.setAttribute('role', 'dialog');
  tarjeta.setAttribute('aria-modal', 'true');
  tarjeta.setAttribute('aria-label', 'Lo que sacamos');

  // Pardi se asoma por la esquina, contento, para que la tarjeta se sienta una felicitación de alguien.
  const ventanita = crear('div', 'mj-tarjeta-pardi', tarjeta);
  crearImagen(marco.contexto, 'pardi_feliz', 'mj-tarjeta-pardi-dibujo', ventanita);

  const estrellas = esPremio ? [] : crearFilaDeEstrellas(marco, tarjeta);
  const cosas = crearFilaDeCosas(marco, tarjeta, sacamos.cosas, esPremio);

  const seguir = crear('button', 'mj-boton mj-boton-grande mj-tarjeta-seguir', tarjeta);
  seguir.type = 'button';
  seguir.setAttribute('aria-label', 'Seguir');
  crearImagen(marco.contexto, 'item_palomita', 'mj-boton-dibujo', seguir);
  const devolverLoDeAtras = apagarLoDeAtras(marco.contexto.elemento, velo);
  // Con el foco en la palomita, Enter o Espacio siguen (pasado el momento de espera); sin esto el foco se queda en el cuerpo de la
  // página y hay que pasar con Tab por los botones que el velo tapa. Con dedo o ratón no se nota.
  seguir.focus({ preventScroll: true });

  let yaSiguio = false;
  const esperaLaPalomita = esperarAntesDeAceptar(marco, seguir);
  const tocoSeguir = new Promise<void>((seguirAdelante) => {
    seguir.addEventListener(
      'click',
      () => {
        if (!esperaLaPalomita.yaAcepta()) return;
        yaSiguio = true;
        seguirAdelante();
      },
      { signal: esperaLaPalomita.senal },
    );
    marco.senal.addEventListener('abort', () => seguirAdelante(), { once: true });
  });
  /** La celebración se detiene en cuanto se toca la palomita o se cierra el minijuego. */
  const sigueLaCelebracion = (): boolean => !yaSiguio && !marco.senal.aborted;

  void celebrar();
  await tocoSeguir;
  esperaLaPalomita.soltar();
  devolverLoDeAtras();

  async function celebrar(): Promise<void> {
    const voz = marco.decir(sacamos.frase, 'es', sacamos.claveDeLaFrase);
    await llenarEstrellas(marco, estrellas, sacamos.estrellas, sigueLaCelebracion);
    if (!sigueLaCelebracion()) return;
    soltarConfeti(marco, velo);
    await voz;
    await nombrarEnIngles(marco, cosas, sacamos.palabras ?? [], sigueLaCelebracion);
    if (!sigueLaCelebracion()) return;
    // Ya se dijo todo: la palomita late para invitar a seguir.
    seguir.classList.add('mj-latir');
  }
}

/** Lo que lleva la cuenta de cuándo la palomita ya acepta un toque. */
interface EsperaDeLaPalomita {
  yaAcepta(): boolean;
  /** Se dispara al cerrar la tarjeta (o el minijuego): para colgarle los oyentes de la palomita. */
  readonly senal: AbortSignal;
  soltar(): void;
}

/**
 * La palomita no acepta toques durante MILISEGUNDOS_ANTES_DE_ACEPTAR_LA_PALOMITA. Cada Enter o Espacio que llega
 * en ese rato vuelve a empezar la espera y no llega al botón: una tecla machacada no la toca nunca, y un toque
 * con calma, sí. Mientras espera se ve tantito apagada, para que no parezca descompuesta. La espera es en tiempo de juego.
 */
function esperarAntesDeAceptar(marco: Marco, seguir: HTMLButtonElement): EsperaDeLaPalomita {
  const fin = new AbortController();
  const senal = AbortSignal.any([marco.senal, fin.signal]);
  let aceptaDesde = marco.milisegundosDeJuego() + MILISEGUNDOS_ANTES_DE_ACEPTAR_LA_PALOMITA;
  const yaAcepta = (): boolean => marco.milisegundosDeJuego() >= aceptaDesde;

  // En la fase de captura, para que llegue antes que el botón y que los oyentes del minijuego.
  document.addEventListener(
    'keydown',
    (evento) => {
      if (!TECLAS_QUE_TOCAN_UN_BOTON.includes(evento.key) || yaAcepta()) return;
      evento.preventDefault();
      aceptaDesde = marco.milisegundosDeJuego() + MILISEGUNDOS_ANTES_DE_ACEPTAR_LA_PALOMITA;
    },
    { capture: true, signal: senal },
  );

  seguir.classList.add('mj-tarjeta-seguir-esperando');
  void (async () => {
    while (!yaAcepta()) {
      await marco.esperar(aceptaDesde - marco.milisegundosDeJuego(), senal);
      if (senal.aborted) return;
    }
    seguir.classList.remove('mj-tarjeta-seguir-esperando');
  })();

  return { yaAcepta, senal, soltar: () => fin.abort() };
}

/**
 * Vuelve inertes (ni Tab ni lector de pantalla los alcanzan) los hermanos del velo: la franja, el área del juego y
 * la equis de salir. Devuelve la función que los deja como estaban.
 */
function apagarLoDeAtras(contenedor: HTMLElement, velo: HTMLElement): () => void {
  const apagados: HTMLElement[] = [];
  for (const hijo of contenedor.children) {
    if (hijo === velo || !(hijo instanceof HTMLElement) || hijo.inert) continue;
    hijo.inert = true;
    apagados.push(hijo);
  }
  return () => {
    for (const elemento of apagados) elemento.inert = false;
  };
}

/** Las tres estrellas, todavía vacías y un poco apagadas: se encienden las que se ganaron. */
function crearFilaDeEstrellas(marco: Marco, tarjeta: HTMLElement): HTMLImageElement[] {
  const fila = crear('div', 'mj-estrellas', tarjeta);
  const estrellas: HTMLImageElement[] = [];
  for (let i = 0; i < ESTRELLAS_MAXIMAS; i++) {
    estrellas.push(crearImagen(marco.contexto, 'item_estrella_vacia', 'mj-estrella mj-estrella-por-ganar', fila));
  }
  return estrellas;
}

/** Los dibujos de lo que nos llevamos. Uno solo sale más grande; en un premio, con rayos de sol detrás. */
function crearFilaDeCosas(marco: Marco, tarjeta: HTMLElement, claves: readonly string[], esPremio: boolean): HTMLImageElement[] {
  const fila = crear('div', 'mj-cosas', tarjeta);
  fila.classList.toggle('mj-cosas-una', claves.length === 1);
  if (esPremio) {
    // Los rayos van en su propia capa, detrás de los dibujos, para que girar no mueva nada más.
    crear('div', 'mj-tarjeta-rayos', fila);
  }
  return claves.map((clave) => crearImagen(marco.contexto, clave, 'mj-cosa', fila));
}

async function llenarEstrellas(
  marco: Marco,
  estrellas: readonly HTMLImageElement[],
  pedidas: number,
  sigue: () => boolean,
): Promise<void> {
  if (estrellas.length === 0) return;
  // En una tarjeta con estrellas siempre se gana al menos una: terminar ya es lograrlo.
  const pedidasConSentido = Number.isFinite(pedidas) ? pedidas : 1;
  const ganadas = Math.min(ESTRELLAS_MAXIMAS, Math.max(1, Math.round(pedidasConSentido)));
  for (const [orden, estrella] of estrellas.slice(0, ganadas).entries()) {
    await marco.esperar(PAUSA_ENTRE_ESTRELLAS_EN_MILISEGUNDOS);
    if (!sigue()) return;
    estrella.src = marco.contexto.assets.url('item_estrella');
    estrella.classList.remove('mj-estrella-por-ganar');
    estrella.classList.add('mj-estrella-ganada');
    // Cada estrella suena más arriba que la anterior (do, mi, sol): la tercera suena a «¡lo lograste!».
    marco.sonar('sfx_estrella', { tono: tonoDeLaRacha(orden * 2) });
  }
}

/** Cada cosa brinca a su turno con un «pop» y se dice su nombre en inglés. */
async function nombrarEnIngles(
  marco: Marco,
  cosas: readonly HTMLImageElement[],
  palabras: readonly string[],
  sigue: () => boolean,
): Promise<void> {
  for (const [indice, cosa] of cosas.entries()) {
    const palabra = palabras[indice];
    if (palabra === undefined || palabra.trim() === '') continue;
    await marco.esperar(PAUSA_ENTRE_PALABRAS_EN_MILISEGUNDOS);
    if (!sigue()) return;
    animar(cosa, 'mj-cosa-nombrada');
    marco.sonar('sfx_pop', { tono: tonoDeLaRacha(indice) });
    await marco.decir(palabra, 'en', claveDeBobby(palabra));
    if (!sigue()) return;
  }
}

/**
 * La clave de la voz grabada de Bobby para una palabra: «spinning top» → `vo_bobby_spinning_top`.
 * La clave lleva la palabra para que quien grabe sepa cuál es.
 */
function claveDeBobby(palabra: string): string {
  const palabraEnLaClave = palabra.toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, '');
  return `vo_bobby_${palabraEnLaClave}`;
}

/** Unos papelitos de colores que caen sobre la tarjeta. Cada uno se quita solo al terminar de caer. */
function soltarConfeti(marco: Marco, capa: HTMLElement): void {
  const pidioMenosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (pidioMenosMovimiento) return;
  const { azar } = marco.contexto;
  const cuantos = PAPELITOS_DE_CONFETI_MINIMOS + Math.floor(azar() * (PAPELITOS_DE_CONFETI_DE_MAS + 1));
  for (let i = 0; i < cuantos; i++) {
    const papelito = crear('div', 'mj-confeti', capa);
    const color = COLORES_DEL_CONFETI[i % COLORES_DEL_CONFETI.length] ?? '#fed449';
    papelito.style.setProperty('--mj-confeti-color', color);
    papelito.style.setProperty('--mj-confeti-x', `${Math.round(azar() * PORCENTAJE_COMPLETO)}%`);
    papelito.style.setProperty('--mj-confeti-giro', `${Math.round((azar() * 2 - 1) * VUELTAS_MAXIMAS_DEL_CONFETI_EN_GRADOS)}deg`);
    papelito.style.animationDuration = `${CAIDA_DEL_CONFETI_EN_MILISEGUNDOS + Math.round(azar() * CAIDA_DEL_CONFETI_DE_MAS_EN_MILISEGUNDOS)}ms`;
    papelito.style.animationDelay = `${Math.round(azar() * RETRASO_MAXIMO_DEL_CONFETI_EN_MILISEGUNDOS)}ms`;
    papelito.addEventListener('animationend', () => papelito.remove(), { once: true, signal: marco.senal });
  }
}

/**
 * Lo que un minijuego le concede al estado del nivel al terminar bien: lo propio (por ejemplo `tostadas: true`),
 * el dinero que se paga y las estrellas que se suman. Las cuentas las hace el motor con el valor que cada
 * variable tenga en ese momento.
 */
export function armarPremio(
  premio: { loPropio: Readonly<Record<string, ValorDeEstado>>; precio: number; estrellas: number },
): CambiosDeEstado {
  const otorgar: Record<string, ValorDeEstado | { suma: number } | { resta: number }> = { ...premio.loPropio };
  if (premio.estrellas > 0) {
    otorgar.estrellas = { suma: premio.estrellas };
  }
  if (premio.precio > 0) {
    otorgar.dinero = { resta: premio.precio };
  }
  return otorgar;
}
