// El cuaderno de palabras: guarda las palabras en inglés que Bobby ha enseñado (el motor avisa de cada una
// con el evento `palabra`). Al tocar el cuaderno se abre, y al tocar una palabra se oye en inglés y en español.
//
// Es lo único de la interfaz que lleva texto: sirve para repasar con una persona adulta. El juego no lo necesita.
// Aun así cada ficha lleva el dibujo de la palabra, para que una niña o un niño la reconozca sin leer.

import { crear, crearBoton, crearDibujo, crearDibujoDeCosa, reiniciarAnimacion } from './elementos.ts';
import { ICONO_BOCINA } from './iconos.ts';
import { callarLaInterfaz, decir, decirSeguido } from './sonido.ts';

export interface Palabra {
  readonly en: string;
  readonly es: string;
}

export interface CuadernoDePalabras {
  agregar(palabra: Palabra): void;
  /** El cuaderno da un brinquito: hay una palabra nueva. */
  brincar(): void;
  cerrar(): void;
  /** Si la lista de palabras está abierta (alguien la está repasando). */
  estaAbierto(): boolean;
  /** Deja de escuchar los toques de la página. */
  destruir(): void;
  /** Las palabras vistas hasta ahora, en el orden en que aparecieron. */
  readonly palabras: readonly Palabra[];
}

const CLAVE_DE_LAS_PALABRAS = 'pardalis:escenario-uno:palabras';
/** Lo que dice el lector de pantalla del botón del cuaderno, antes de la cuenta de palabras. */
const ETIQUETA_DEL_CUADERNO = 'Mis palabras en inglés';
const CARPETA_DE_COSAS = '/niveles/comun/img/cosas/';
/** Las palabras muy cortas no pierden su «s» al comparar: «yes» o «bus» no son plurales. */
const LARGO_MINIMO_PARA_QUITAR_EL_PLURAL = 3;
const CARPETA_DE_PERSONAJES = '/niveles/comun/img/personajes/';
const CARPETA_DEL_MERCADO = '/niveles/mercado/img/';

/**
 * El dibujo de cada palabra, por la palabra en inglés (en minúsculas). Son dibujos que ya existen en el juego:
 * la cosa misma cuando la hay, y si no, el personaje o el lugar que mejor la cuenta. Una palabra nueva que no
 * esté aquí sale sin dibujo; basta agregarla.
 */
const DIBUJOS_DE_LAS_PALABRAS: Readonly<Record<string, string>> = {
  corn: `${CARPETA_DE_COSAS}item_maiz.svg`,
  lettuce: `${CARPETA_DE_COSAS}item_lechuga.svg`,
  vegetables: `${CARPETA_DE_COSAS}item_lechuga.svg`,
  flower: `${CARPETA_DE_COSAS}item_flor.svg`,
  fruit: `${CARPETA_DE_COSAS}item_fruta.svg`,
  'ice cream': `${CARPETA_DE_COSAS}item_helado.svg`,
  star: `${CARPETA_DE_COSAS}item_estrella.svg`,
  water: `${CARPETA_DE_COSAS}item_agua_jamaica.svg`,
  hot: `${CARPETA_DE_COSAS}item_chiles.svg`,
  crunchy: `${CARPETA_DE_COSAS}item_tostadas.svg`,
  prize: `${CARPETA_DE_COSAS}premio_globo.svg`,
  five: `${CARPETA_DE_COSAS}item_moneda5.svg`,
  ball: `${CARPETA_DE_COSAS}premio_canica.svg`,
  yummy: `${CARPETA_DE_COSAS}item_pozole.svg`,
  hello: `${CARPETA_DE_PERSONAJES}bobby_saluda_1.svg`,
  family: `${CARPETA_DE_PERSONAJES}pardi_feliz_1.svg`,
  'thank you': `${CARPETA_DE_PERSONAJES}bobby_feliz_1.svg`,
  cousin: `${CARPETA_DE_PERSONAJES}bobby_feliz_1.svg`,
  "let's go": `${CARPETA_DE_PERSONAJES}spr_bobby_1.svg`,
  home: `${CARPETA_DEL_MERCADO}lugar/letrero_casa.svg`,
  market: `${CARPETA_DEL_MERCADO}puestos/puesto_verduras.svg`,
  park: `${CARPETA_DEL_MERCADO}parque/arbol.svg`,
  music: `${CARPETA_DEL_MERCADO}personajes/spr_xolo_1.svg`,
  birds: `${CARPETA_DEL_MERCADO}gente/parque_banca_1.svg`,
  bubbles: `${CARPETA_DEL_MERCADO}gente/juega_burbujas_1.svg`,
  colors: `${CARPETA_DEL_MERCADO}lugar/pinatas.svg`,
  luck: `${CARPETA_DEL_MERCADO}minijuegos/carta_trebol.svg`,
  lucky: `${CARPETA_DEL_MERCADO}minijuegos/carta_trebol.svg`,
};

export function crearCuadernoDePalabras(padre: HTMLElement): CuadernoDePalabras {
  const palabras: Palabra[] = leerPalabrasGuardadas();

  const boton = crearBoton('hud-cuaderno', ETIQUETA_DEL_CUADERNO, padre);
  crearDibujoDeCosa('item_cuaderno', 'hud-cuaderno-dibujo', boton);
  const cuenta = crear('span', 'hud-cuaderno-cuenta', boton);

  const panel = crear('div', 'hud-palabras', padre);
  panel.hidden = true;
  const lista = crear('div', 'hud-palabras-lista', panel);

  const cerrar = (): void => {
    // Una palabra que se estaba diciendo se calla con el cuaderno: ya no se ve su dibujo.
    if (!panel.hidden) callarLaInterfaz();
    panel.hidden = true;
    boton.setAttribute('aria-expanded', 'false');
  };
  boton.setAttribute('aria-expanded', 'false');
  boton.addEventListener('click', () => {
    // Sin palabras todavía no hay nada que abrir: el cuaderno se menea y pide palabras, en inglés.
    if (palabras.length === 0) {
      reiniciarAnimacion(boton, 'hud-meneo');
      void decir({ quien: 'bobby', texto: 'Words!', idioma: 'en', clave: 'vo_bobby_words' });
      return;
    }
    panel.hidden = !panel.hidden;
    boton.setAttribute('aria-expanded', String(!panel.hidden));
  });
  // Un toque en cualquier otro lado lo cierra, igual que la tecla Escape.
  const alTocarAfuera = (evento: PointerEvent): void => {
    if (panel.hidden) return;
    if (evento.target instanceof Node && (panel.contains(evento.target) || boton.contains(evento.target))) return;
    cerrar();
  };
  const alOprimirTecla = (evento: KeyboardEvent): void => {
    if (evento.key === 'Escape') cerrar();
  };
  document.addEventListener('pointerdown', alTocarAfuera, true);
  document.addEventListener('keydown', alOprimirTecla);

  const pintar = (): void => {
    cuenta.textContent = String(palabras.length);
    // La etiqueta reemplaza al contenido como nombre del botón: si no dijera la cuenta, no se oiría.
    boton.setAttribute('aria-label', `${ETIQUETA_DEL_CUADERNO}: ${palabras.length}`);
    lista.replaceChildren();
    for (const palabra of palabras) {
      lista.append(crearFichaDePalabra(palabra));
    }
  };
  pintar();

  return {
    palabras,
    agregar(palabra) {
      if (yaEstaEnLaLista(palabras, palabra)) return;
      palabras.push(palabra);
      guardarPalabras(palabras);
      pintar();
    },
    brincar() {
      reiniciarAnimacion(boton, 'hud-brinco');
    },
    cerrar,
    estaAbierto() {
      return !panel.hidden;
    },
    destruir() {
      cerrar();
      document.removeEventListener('pointerdown', alTocarAfuera, true);
      document.removeEventListener('keydown', alOprimirTecla);
    },
  };
}

/** Una ficha con el dibujo y la palabra en inglés y en español. Al tocarla se oyen las dos. */
export function crearFichaDePalabra(palabra: Palabra, clase = 'hud-ficha'): HTMLButtonElement {
  const ficha = crearBoton(clase, '');
  // El nombre de la ficha sale de sus dos palabras, cada una en su idioma: así el lector de pantalla dice
  // la inglesa como se dice en inglés (una etiqueta sola no puede llevar dos idiomas).
  ficha.removeAttribute('aria-label');
  const dibujo = DIBUJOS_DE_LAS_PALABRAS[palabra.en.toLowerCase()];
  if (dibujo !== undefined) crearDibujo(dibujo, 'hud-ficha-dibujo', ficha);
  const textos = crear('span', 'hud-ficha-textos', ficha);
  const enIngles = crear('span', 'hud-ficha-en', textos);
  enIngles.lang = 'en';
  enIngles.textContent = palabra.en;
  crear('span', 'hud-ficha-es', textos).textContent = palabra.es;
  const bocina = crear('span', 'hud-ficha-bocina', ficha);
  bocina.setAttribute('aria-hidden', 'true');
  bocina.innerHTML = ICONO_BOCINA;
  ficha.addEventListener('click', () => {
    reiniciarAnimacion(ficha, 'hud-ficha-dicha');
    decirPalabra(palabra);
  });
  return ficha;
}

/**
 * Bobby dice la palabra en inglés y Pardi en español. Si se tocan muchas fichas seguidas, se oye la última
 * y no una fila larga de palabras viejas. Las claves siguen la forma de las líneas de los niveles
 * (`vo_bobby_corn`), para que una palabra grabada para el juego también se oiga aquí.
 */
function decirPalabra(palabra: Palabra): void {
  const nombre = nombreParaClave(palabra.en);
  void decirSeguido([
    { quien: 'bobby', texto: palabra.en, idioma: 'en', clave: `vo_bobby_${nombre}` },
    { quien: 'pardi', texto: palabra.es, idioma: 'es', clave: `vo_pardi_palabra_${nombre}` },
  ]);
}

/**
 * Si la palabra ya está en el cuaderno. Se compara sin mayúsculas y sin la «s» del plural: «balloons» en el
 * parque y «balloon» del premio son la misma palabra y no deben salir dos veces.
 */
function yaEstaEnLaLista(palabras: readonly Palabra[], nueva: Palabra): boolean {
  const forma = formaParaComparar(nueva.en);
  return palabras.some((vista) => formaParaComparar(vista.en) === forma);
}

/** «Balloons» → «balloon»: en minúsculas, sin espacios de sobra y sin una «s» final. */
function formaParaComparar(enIngles: string): string {
  const minusculas = enIngles.trim().toLowerCase();
  if (minusculas.length > LARGO_MINIMO_PARA_QUITAR_EL_PLURAL && minusculas.endsWith('s')) return minusculas.slice(0, -1);
  return minusculas;
}

/** «ice cream» → «ice_cream», «let's go» → «let_s_go»: solo letras y guiones bajos, como las claves de assets. */
function nombreParaClave(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/** Olvida las palabras guardadas: se usa al empezar de nuevo y al terminar la aventura. */
export function borrarPalabrasGuardadas(): void {
  try {
    localStorage.removeItem(CLAVE_DE_LAS_PALABRAS);
  } catch (error) {
    console.warn('[escenario-uno] no se pudieron borrar las palabras guardadas:', error);
  }
}

function guardarPalabras(palabras: readonly Palabra[]): void {
  try {
    localStorage.setItem(CLAVE_DE_LAS_PALABRAS, JSON.stringify(palabras));
  } catch (error) {
    console.warn('[escenario-uno] no se pudieron guardar las palabras:', error);
  }
}

function leerPalabrasGuardadas(): Palabra[] {
  const palabras: Palabra[] = [];
  let guardadas: unknown;
  try {
    guardadas = JSON.parse(localStorage.getItem(CLAVE_DE_LAS_PALABRAS) ?? '[]');
  } catch (error) {
    console.warn('[escenario-uno] no se pudieron leer las palabras guardadas:', error);
    return palabras;
  }
  if (!Array.isArray(guardadas)) return palabras;

  for (const guardada of guardadas) {
    // Lo guardado viene de afuera: solo se aceptan las entradas con la forma esperada.
    if (typeof guardada !== 'object' || guardada === null) continue;
    if (typeof guardada.en !== 'string' || typeof guardada.es !== 'string') continue;
    const palabra = { en: guardada.en, es: guardada.es };
    // Una partida guardada antes de comparar sin el plural puede traer la misma palabra dos veces.
    if (yaEstaEnLaLista(palabras, palabra)) continue;
    palabras.push(palabra);
  }
  return palabras;
}
