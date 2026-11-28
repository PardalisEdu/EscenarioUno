// Los premios de la «Rascadita»: cuáles son, qué tan seguido sale cada uno y la tabla que los enseña.
// Siempre sale alguno: no existe el boleto sin premio.
//
// Antes de enseñar el premio, la tabla hace un «redoble»: una luz recorre los premios cada vez más despacio
// hasta pararse en el que salió, como en las ruedas de la feria.

import type { Marco } from '../comun/marco.ts';
import { crear, crearImagen, esperar } from '../comun/piezas.ts';

export interface Premio {
  /** El valor que se le concede al nivel en la variable `premio`. */
  readonly nombre: 'globo' | 'dulce' | 'canica' | 'trompo' | 'pizarron';
  /** Clave del dibujo. */
  readonly dibujo: string;
  /** De cada 100 boletos, cuántos traen este premio. Entre todos suman 100. */
  readonly boletosDeCien: number;
  /** Lo que dice Don Tlacua al revelarlo. */
  readonly anuncio: string;
  /** La palabra que repite Bobby en inglés. */
  readonly enIngles: string;
  /** Las claves de los audios grabados: el anuncio de Don Tlacua y la palabra de Bobby. */
  readonly claveDelAnuncio: string;
  readonly claveEnIngles: string;
}

/** Del premio mayor al de consuelo: en este orden se dibujan en la tabla. */
const PREMIOS: readonly Premio[] = [
  {
    nombre: 'pizarron',
    dibujo: 'premio_pizarron',
    boletosDeCien: 5,
    anuncio: '¡El premio mayor! ¡Ganaste un pizarrón!',
    enIngles: 'blackboard!',
    claveDelAnuncio: 'vo_tlacua_premio_pizarron',
    claveEnIngles: 'vo_bobby_blackboard',
  },
  {
    nombre: 'trompo',
    dibujo: 'premio_trompo',
    boletosDeCien: 15,
    anuncio: '¡Ganaste un trompo!',
    enIngles: 'spinning top!',
    claveDelAnuncio: 'vo_tlacua_premio_trompo',
    claveEnIngles: 'vo_bobby_spinning_top',
  },
  {
    nombre: 'canica',
    dibujo: 'premio_canica',
    boletosDeCien: 20,
    anuncio: '¡Ganaste una canica!',
    enIngles: 'marble!',
    claveDelAnuncio: 'vo_tlacua_premio_canica',
    claveEnIngles: 'vo_bobby_marble',
  },
  {
    nombre: 'dulce',
    dibujo: 'premio_dulce',
    boletosDeCien: 25,
    anuncio: '¡Ganaste un dulce!',
    enIngles: 'candy!',
    claveDelAnuncio: 'vo_tlacua_premio_dulce',
    claveEnIngles: 'vo_bobby_candy',
  },
  {
    // El globo sale desinflado: el anuncio invita a inflarlo (rascadita/globo.ts) y Bobby lo nombra ya inflado.
    nombre: 'globo',
    dibujo: 'premio_globo',
    boletosDeCien: 35,
    anuncio: '¡Un globo desinflado! ¡Sóplale! Tócalo para inflarlo.',
    enIngles: 'balloon!',
    claveDelAnuncio: 'vo_tlacua_premio_globo',
    claveEnIngles: 'vo_bobby_balloon',
  },
];
const PREMIO_MAYOR = 'pizarron';

/** El redoble: cuántas vueltas da la luz por la tabla y qué tan rápido va al principio y al final. */
const VUELTAS_DEL_REDOBLE = 2;
const PASO_MAS_RAPIDO_DEL_REDOBLE_EN_MILISEGUNDOS = 90;
const PASO_MAS_LENTO_DEL_REDOBLE_EN_MILISEGUNDOS = 260;
const TONO_DEL_REDOBLE_EN_HERTZ = 520;
const TONO_DEL_REDOBLE_EN_SEGUNDOS = 0.05;
/** El último paso, donde se para la luz, suena más agudo: ahí está el premio. */
const TONO_DEL_PREMIO_EN_HERTZ = 784;
const TONO_DEL_PREMIO_EN_SEGUNDOS = 0.18;
const CLASE_DE_LA_FILA_ENCENDIDA = 'rascadita-fila-encendida';
const CLASE_DE_LA_PLATA_QUE_TIEMBLA = 'rascadita-plata-tiembla';

/** Si es el premio mayor (el pizarrón), que se celebra el doble. */
export function esPremioMayor(premio: Premio): boolean {
  return premio.nombre === PREMIO_MAYOR;
}

/**
 * Elige el premio del boleto al azar, respetando qué tan seguido sale cada uno.
 * `azar` es el del motor (entrega un número de 0 a 1): con la opción `semilla`, el sorteo es repetible.
 */
export function sortearPremio(azar: () => number): Premio {
  let boleto = azar() * 100;
  for (const premio of PREMIOS) {
    boleto -= premio.boletosDeCien;
    if (boleto < 0) return premio;
  }
  // Solo se llega aquí si los premios no suman 100: se entrega el último (el globo) y nadie se queda sin premio.
  return PREMIOS[PREMIOS.length - 1]!; // la lista nunca está vacía
}

export interface TablaDePremios {
  /** El renglón de la tabla que enseña ese premio, para resaltarlo cuando sale. */
  filaDe(premio: Premio): HTMLElement;
  /** Los renglones en el orden de la tabla, para el redoble. */
  readonly filas: readonly HTMLElement[];
}

/** Dibuja la tabla: el premio mayor arriba, grande y con estrellas; los demás abajo, en dos columnas. */
export function crearTablaDePremios(marco: Marco, padre: HTMLElement): TablaDePremios {
  const tabla = crear('div', 'rascadita-tabla', padre);
  const filas = new Map<string, HTMLElement>();

  for (const premio of PREMIOS) {
    const fila = crear('div', 'rascadita-fila', tabla);
    filas.set(premio.nombre, fila);
    if (premio.nombre !== PREMIO_MAYOR) {
      crearImagen(marco.contexto, premio.dibujo, 'rascadita-fila-dibujo', fila);
      continue;
    }
    // El premio mayor va entre dos estrellas, para que se note sin tener que leer nada.
    fila.classList.add('rascadita-fila-mayor');
    crearImagen(marco.contexto, 'item_estrella', 'rascadita-fila-estrella', fila);
    crearImagen(marco.contexto, premio.dibujo, 'rascadita-fila-dibujo', fila);
    crearImagen(marco.contexto, 'item_estrella', 'rascadita-fila-estrella', fila);
  }

  return {
    filaDe(premio) {
      return filas.get(premio.nombre) ?? tabla;
    },
    filas: [...filas.values()],
  };
}

/**
 * La luz recorre la tabla dos vueltas, cada paso un poco más lento, y se para en el premio que salió.
 * Mientras tanto la plata tiembla, como si el boleto también tuviera nervios. Dura cerca de un segundo y medio.
 * Quien pidió menos movimiento se lo salta: el premio sale de una vez.
 */
export async function redobleEnLaTabla(marco: Marco, tabla: TablaDePremios, premio: Premio, plata: HTMLElement): Promise<void> {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { filas } = tabla;
  const destino = filas.indexOf(tabla.filaDe(premio));
  if (destino < 0) return;

  const pasos = VUELTAS_DEL_REDOBLE * filas.length;
  // Se empieza donde haga falta para que el último paso caiga justo en el premio.
  const inicio = (((destino - pasos + 1) % filas.length) + filas.length) % filas.length;
  plata.classList.add(CLASE_DE_LA_PLATA_QUE_TIEMBLA);
  let anterior: HTMLElement | undefined;
  for (let paso = 0; paso < pasos; paso++) {
    if (marco.senal.aborted) return;
    const fila = filas[(inicio + paso) % filas.length];
    if (fila === undefined) continue;
    anterior?.classList.remove(CLASE_DE_LA_FILA_ENCENDIDA);
    fila.classList.add(CLASE_DE_LA_FILA_ENCENDIDA);
    anterior = fila;
    const esElUltimo = paso === pasos - 1;
    if (esElUltimo) {
      marco.contexto.audio.tocarTono(TONO_DEL_PREMIO_EN_HERTZ, TONO_DEL_PREMIO_EN_SEGUNDOS);
    } else {
      marco.contexto.audio.tocarTono(TONO_DEL_REDOBLE_EN_HERTZ, TONO_DEL_REDOBLE_EN_SEGUNDOS);
    }
    await esperar(duracionDelPaso(paso, pasos), marco.senal);
  }
  anterior?.classList.remove(CLASE_DE_LA_FILA_ENCENDIDA);
  plata.classList.remove(CLASE_DE_LA_PLATA_QUE_TIEMBLA);
}

/** Cada paso dura más que el anterior; al final se frena más (una curva, no una recta), como una rueda que se para. */
function duracionDelPaso(paso: number, pasos: number): number {
  const avance = pasos <= 1 ? 1 : paso / (pasos - 1);
  const rango = PASO_MAS_LENTO_DEL_REDOBLE_EN_MILISEGUNDOS - PASO_MAS_RAPIDO_DEL_REDOBLE_EN_MILISEGUNDOS;
  return PASO_MAS_RAPIDO_DEL_REDOBLE_EN_MILISEGUNDOS + rango * avance * avance;
}
