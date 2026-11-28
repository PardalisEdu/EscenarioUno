// Lee, del estado que entrega el motor, lo que la interfaz necesita saber del mercado:
// qué cosas del mandado ya se consiguieron, cuánto dinero queda, cuántas estrellas se llevan y si hay flor.

import type { Juego } from '../motor.ts';

export const NIVEL_DEL_MERCADO = 'mercado';

export interface EstadoDelMercado {
  /** Los objetivos ya cumplidos, por nombre: `verduras`, `tostadas`, `maiz`, `chiles`. */
  readonly conseguido: ReadonlySet<string>;
  readonly dinero: number;
  readonly estrellas: number;
}

const OBJETIVOS = ['verduras', 'tostadas', 'maiz', 'chiles'];

/** El estado del nivel actual, tal como lo sabe el motor en este momento. */
export function leerEstadoDelMercado(juego: Juego): EstadoDelMercado {
  const conseguido = new Set<string>();
  for (const objetivo of OBJETIVOS) {
    if (juego.estado.cumple(`tengo ${objetivo}`)) {
      conseguido.add(objetivo);
    }
  }
  return { conseguido, dinero: leerNumero(juego, 'dinero'), estrellas: leerEstrellas(juego) };
}

/**
 * Las estrellas ganadas. Son una variable compartida entre niveles (`estado.compartidas`),
 * así que también se pueden leer en el comedor, para la pantalla del final.
 */
export function leerEstrellas(juego: Juego): number {
  return leerNumero(juego, 'estrellas');
}

/**
 * Si Pardi y Bobby le llevaron una flor a mamá. También es una variable compartida (`flor`), así que en el
 * comedor ya se sabe, para la foto de la pantalla del final.
 */
export function leerFlor(juego: Juego): boolean {
  return juego.estado.cumple('tengo flor');
}

/** Una variable numérica del nivel actual; 0 si todavía no tiene valor (o mientras carga un nivel). */
function leerNumero(juego: Juego, nombre: string): number {
  const valor = juego.estado.obtener(nombre);
  if (typeof valor !== 'number') return 0;
  return valor;
}
