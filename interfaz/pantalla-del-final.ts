// La pantalla del final: aparece cuando la familia ya está comiendo el pozole.
// Una foto de familia (Pardi, mamá y Bobby con el pozole enfrente), las estrellas que se juntaron contadas
// una por una, confeti, música de fiesta y una voz que felicita. Abajo, las palabras en inglés que se
// aprendieron y el botón para jugar otra vez, que sale hasta que acaba la fiesta para que un toque
// suelto no reinicie la aventura.

import { crearFichaDePalabra } from './cuaderno-de-palabras.ts';
import type { Palabra } from './cuaderno-de-palabras.ts';
import {
  callarVoz,
  crear,
  crearBoton,
  crearDibujoDeCosa,
  crearDibujoDePersonaje,
  decirConVoz,
  direccionDePersonaje,
  prefiereMenosMovimiento,
  reiniciarAnimacion,
  tocarSonido,
} from './elementos.ts';
import { ICONO_OTRA_VEZ } from './iconos.ts';
import { numeroEnEspanol } from '../minijuegos/comun/numeros.ts';

export interface DatosDelFinal {
  readonly estrellas: number;
  /** Si le llevaron una flor a mamá: entonces sale con su flor en la foto. */
  readonly flor: boolean;
  readonly palabras: readonly Palabra[];
  /** Qué hacer cuando el jugador toca «jugar otra vez». */
  readonly alJugarOtraVez: () => void;
}

export interface PantallaDelFinal {
  readonly elemento: HTMLElement;
  /** Calla la música y la voz y detiene los temporizadores. Se puede llamar más de una vez. */
  destruir(): void;
}

/** Cada estrella aparece después de la anterior, para contarlas con la vista. */
const PAUSA_ENTRE_ESTRELLAS_EN_MILISEGUNDOS = 250;
/** Con muchas estrellas se cuentan más rápido: la cuenta completa nunca pasa de este tiempo. */
const DURACION_MAXIMA_DE_LA_CUENTA_EN_MILISEGUNDOS = 3000;
/** Más estrellas que estas no caben en un renglón: el número grande dice el total. */
const MAXIMO_DE_ESTRELLAS_DIBUJADAS = 15;
/**
 * Junto a la foto (pantallas anchas o bajitas) hay menos ancho: con más estrellas que estas se acomodan en
 * dos renglones parejos, y no once arriba y una sola abajo. Debajo de la foto caben todas en uno.
 */
const MAXIMO_DE_ESTRELLAS_EN_UN_RENGLON = 8;
/** La tarjeta aparece con un fundido; la cuenta empieza cuando ya se ve. */
const ESPERA_ANTES_DE_CONTAR_EN_MILISEGUNDOS = 900;
/** El botón de jugar otra vez sale hasta que pasa la fiesta, y nunca antes de este tiempo. */
const ESPERA_ANTES_DE_JUGAR_OTRA_VEZ_EN_MILISEGUNDOS = 4000;
/** Al principio la pantalla no acepta toques: el último toque del comedor no debe caer aquí. */
const ESPERA_ANTES_DE_ACEPTAR_TOQUES_EN_MILISEGUNDOS = 1000;
/** Si la voz del navegador no avisa que terminó (o no hay voz), las fichas se menean de todos modos. */
const ESPERA_MAXIMA_DE_LA_VOZ_EN_MILISEGUNDOS = 5000;
/** Entre el meneo de una ficha y el de la siguiente, como una ola. */
const PAUSA_ENTRE_FICHAS_EN_MILISEGUNDOS = 120;
/** Cuánto más espera el botón de jugar otra vez después de la cuenta, para que se oiga la felicitación. */
const MARGEN_TRAS_LA_CUENTA_EN_MILISEGUNDOS = 1000;
const PIEZAS_DE_CONFETI = 40;
/** Cada papelito empieza a caer en otro momento, cae a otro ritmo, gira otro tanto y se desvía un poco. */
const RETRASO_MAXIMO_DEL_PAPELITO_EN_SEGUNDOS = 1.2;
const CAIDA_MINIMA_DEL_PAPELITO_EN_SEGUNDOS = 2;
const CAIDA_VARIABLE_DEL_PAPELITO_EN_SEGUNDOS = 1.4;
const GIRO_MINIMO_DEL_PAPELITO_EN_GRADOS = 360;
const GIRO_VARIABLE_DEL_PAPELITO_EN_GRADOS = 720;
const DESVIO_MAXIMO_DEL_PAPELITO_EN_PIXELES = 160;
const PORCENTAJE_COMPLETO = 100;
/** El confeti cae y se quita: así no queda trabajando por siempre. */
const DURACION_DEL_CONFETI_EN_MILISEGUNDOS = 4000;
const VOLUMEN_DE_LA_MUSICA = 0.5;
const VOLUMEN_DE_CADA_ESTRELLA = 0.45;
const COLORES_DEL_CONFETI = ['#e8338b', '#fed449', '#17b5b0', '#5db648', '#f58220', '#8e4fc1'];
/** Mamá con la olla y la flor. Si ese dibujo no existe, sale como siempre. */
const MAMA_CON_FLOR = 'mama_olla_flor_1';
const MAMA_SIN_FLOR = 'spr_mama_1';

export function mostrarPantallaDelFinal(padre: HTMLElement, datos: DatosDelFinal): PantallaDelFinal {
  const pantalla = crear('div', 'final final-quieta', padre);
  const tarjeta = crear('div', 'final-tarjeta', pantalla);
  const cierre = new AbortController();
  const temporizadores = new Set<ReturnType<typeof setTimeout>>();
  const despues = (milisegundos: number, funcion: () => void): void => {
    const temporizador = setTimeout(() => {
      temporizadores.delete(temporizador);
      funcion();
    }, milisegundos);
    temporizadores.add(temporizador);
  };

  crearFotoDeFamilia(tarjeta, datos.flor, cierre.signal);
  // Las estrellas, las palabras y el botón van juntos: debajo de la foto, o a su derecha en pantallas anchas.
  const resto = crear('div', 'final-resto', tarjeta);
  const filaDeEstrellas = crear('div', 'final-estrellas', resto);
  if (datos.flor) {
    crearDibujoDeCosa('item_flor', 'final-flor', filaDeEstrellas);
  }
  const fichas = crearPalabras(resto, datos.palabras);

  const otraVez = crearBoton('final-otra-vez', 'Jugar otra vez', resto);
  otraVez.innerHTML = ICONO_OTRA_VEZ;
  otraVez.hidden = true;
  otraVez.addEventListener('click', () => datos.alJugarOtraVez(), { once: true, signal: cierre.signal });

  const musica = tocarSonido('mus_fiesta', VOLUMEN_DE_LA_MUSICA);
  // Con la pestaña escondida la música se pausa, y sigue al volver.
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) musica.pause();
      else if (!musica.ended) musica.play().catch(() => {});
    },
    { signal: cierre.signal },
  );
  if (!prefiereMenosMovimiento()) {
    echarConfeti(pantalla);
    despues(DURACION_DEL_CONFETI_EN_MILISEGUNDOS, () => pantalla.querySelector('.final-confeti')?.remove());
  }
  despues(ESPERA_ANTES_DE_ACEPTAR_TOQUES_EN_MILISEGUNDOS, () => pantalla.classList.remove('final-quieta'));

  const duracionDeLaCuenta = contarEstrellas(filaDeEstrellas, datos.estrellas, despues);
  despues(ESPERA_ANTES_DE_CONTAR_EN_MILISEGUNDOS + duracionDeLaCuenta, () => {
    felicitar(datos.estrellas, () => menearFichas(fichas, despues), despues);
  });
  const esperaDelBoton = Math.max(
    ESPERA_ANTES_DE_JUGAR_OTRA_VEZ_EN_MILISEGUNDOS,
    ESPERA_ANTES_DE_CONTAR_EN_MILISEGUNDOS + duracionDeLaCuenta + MARGEN_TRAS_LA_CUENTA_EN_MILISEGUNDOS,
  );
  despues(esperaDelBoton, () => {
    otraVez.hidden = false;
    otraVez.classList.add('final-otra-vez-sale');
  });

  return {
    elemento: pantalla,
    destruir() {
      if (cierre.signal.aborted) return;
      cierre.abort();
      for (const temporizador of temporizadores) {
        clearTimeout(temporizador);
      }
      musica.pause();
      callarVoz();
    },
  };
}

/** Pardi, mamá y Bobby (volteado, mirando a los demás) con el pozole enfrente. Los primos se pueden tocar. */
function crearFotoDeFamilia(tarjeta: HTMLElement, flor: boolean, senal: AbortSignal): void {
  const foto = crear('div', 'final-foto', tarjeta);

  const pardi = crearBoton('final-primo', 'Pardi', foto);
  crearDibujoDePersonaje('pardi_feliz_1', 'final-personaje', pardi);
  pardi.addEventListener(
    'click',
    () => {
      reiniciarAnimacion(pardi, 'final-primo-brinca');
      callarVoz();
      decirConVoz('¡Gracias por jugar!', 'es');
    },
    { signal: senal },
  );

  const mama = crearDibujoDePersonaje(flor ? MAMA_CON_FLOR : MAMA_SIN_FLOR, 'final-mama', foto);
  // El dibujo de mamá con la flor puede no existir todavía: entonces sale con su dibujo de siempre.
  mama.addEventListener('error', () => (mama.src = direccionDePersonaje(MAMA_SIN_FLOR)), { once: true });

  const bobby = crearBoton('final-primo', 'Bobby', foto);
  crearDibujoDePersonaje('bobby_feliz_1', 'final-personaje final-personaje-volteado', bobby);
  bobby.addEventListener(
    'click',
    () => {
      reiniciarAnimacion(bobby, 'final-primo-brinca');
      callarVoz();
      decirConVoz('Bye bye!', 'en');
    },
    { signal: senal },
  );

  crearDibujoDeCosa('item_pozole', 'final-pozole', foto);
}

/**
 * Pone las estrellas una por una, cada una con su sonido, y al final el número grande.
 * Devuelve cuánto dura la cuenta, para que lo demás espere a que termine.
 */
function contarEstrellas(fila: HTMLElement, total: number, despues: (ms: number, funcion: () => void) => void): number {
  if (total <= 0) return 0;
  const dibujadas = Math.min(total, MAXIMO_DE_ESTRELLAS_DIBUJADAS);
  const pausa = Math.min(PAUSA_ENTRE_ESTRELLAS_EN_MILISEGUNDOS, DURACION_MAXIMA_DE_LA_CUENTA_EN_MILISEGUNDOS / dibujadas);
  // Van antes de la flor (si la hay): primero las estrellas, luego el número.
  const renglon = crear('div', 'final-renglon-de-estrellas');
  let porRenglonJuntoALaFoto = dibujadas;
  if (dibujadas > MAXIMO_DE_ESTRELLAS_EN_UN_RENGLON) porRenglonJuntoALaFoto = Math.ceil(dibujadas / 2);
  renglon.style.setProperty('--estrellas-dibujadas', String(dibujadas));
  renglon.style.setProperty('--estrellas-junto-a-la-foto', String(porRenglonJuntoALaFoto));
  const numero = crear('span', 'final-numero');
  numero.textContent = String(total);
  numero.hidden = true;
  fila.prepend(renglon, numero);

  for (let cual = 0; cual < dibujadas; cual++) {
    despues(ESPERA_ANTES_DE_CONTAR_EN_MILISEGUNDOS + cual * pausa, () => {
      crearDibujoDeCosa('item_estrella', 'final-estrella', renglon);
      tocarSonido('sfx_estrella', VOLUMEN_DE_CADA_ESTRELLA);
    });
  }
  const duracion = dibujadas * pausa;
  despues(ESPERA_ANTES_DE_CONTAR_EN_MILISEGUNDOS + duracion, () => {
    numero.hidden = false;
  });
  return duracion;
}

/** La voz felicita en español y luego, cortito, en inglés. Al terminar avisa con `alTerminar`. */
function felicitar(estrellas: number, alTerminar: () => void, despues: (ms: number, funcion: () => void) => void): void {
  let yaTermino = false;
  const terminar = (): void => {
    if (yaTermino) return;
    yaTermino = true;
    alTerminar();
  };
  callarVoz();
  decirConVoz(fraseDeFelicitacion(estrellas), 'es');
  const ingles = decirConVoz('Great job!', 'en');
  ingles?.addEventListener('end', terminar, { once: true });
  despues(ESPERA_MAXIMA_DE_LA_VOZ_EN_MILISEGUNDOS, terminar);
}

function fraseDeFelicitacion(estrellas: number): string {
  if (estrellas <= 0) return '¡Lo lograron! ¡Qué rico pozole!';
  if (estrellas === 1) return '¡Lo lograron! Juntaron una estrella.';
  return `¡Lo lograron! Juntaron ${numeroEnEspanol(estrellas)} estrellas.`;
}

function crearPalabras(padre: HTMLElement, palabras: readonly Palabra[]): HTMLElement[] {
  if (palabras.length === 0) return [];
  const contenedor = crear('div', 'final-palabras', padre);
  return palabras.map((palabra) => {
    const ficha = crearFichaDePalabra(palabra, 'hud-ficha final-ficha');
    contenedor.append(ficha);
    return ficha;
  });
}

/** Las fichas se menean una tras otra, como una ola: «tócame para oírme». */
function menearFichas(fichas: readonly HTMLElement[], despues: (ms: number, funcion: () => void) => void): void {
  fichas.forEach((ficha, posicion) => {
    despues(posicion * PAUSA_ENTRE_FICHAS_EN_MILISEGUNDOS, () => reiniciarAnimacion(ficha, 'hud-meneo'));
  });
}

/** Papelitos de colores que caen desde arriba, cada uno con su lugar, su ritmo y su giro. */
function echarConfeti(pantalla: HTMLElement): void {
  const confeti = crear('div', 'final-confeti', pantalla);
  confeti.setAttribute('aria-hidden', 'true');
  for (let numero = 0; numero < PIEZAS_DE_CONFETI; numero++) {
    const pieza = crear('span', 'final-papelito', confeti);
    const desvio = (Math.random() - 0.5) * DESVIO_MAXIMO_DEL_PAPELITO_EN_PIXELES;
    pieza.style.left = `${Math.random() * PORCENTAJE_COMPLETO}%`;
    pieza.style.background = COLORES_DEL_CONFETI[numero % COLORES_DEL_CONFETI.length] ?? '#e8338b';
    pieza.style.animationDelay = `${Math.random() * RETRASO_MAXIMO_DEL_PAPELITO_EN_SEGUNDOS}s`;
    pieza.style.animationDuration = `${CAIDA_MINIMA_DEL_PAPELITO_EN_SEGUNDOS + Math.random() * CAIDA_VARIABLE_DEL_PAPELITO_EN_SEGUNDOS}s`;
    pieza.style.setProperty('--giro', `${GIRO_MINIMO_DEL_PAPELITO_EN_GRADOS + Math.random() * GIRO_VARIABLE_DEL_PAPELITO_EN_GRADOS}deg`);
    pieza.style.setProperty('--desvio', `${desvio}px`);
  }
}
