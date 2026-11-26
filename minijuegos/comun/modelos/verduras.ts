// Todas las verduras con volumen, por la clave de su dibujo plano (`item_…`): así un minijuego que ya
// nombra las verduras por su clave puede pedir la figura sin saber cómo está hecha cada una.

import { Group } from 'three';
import { crearAguacate } from './aguacate.ts';
import { crearCebolla } from './cebolla.ts';
import { crearChile } from './chile.ts';
import { crearJitomate } from './jitomate.ts';
import { crearLechuga } from './lechuga.ts';
import { crearLimon } from './limon.ts';
import { crearOregano } from './oregano.ts';
import { crearRabanos } from './rabanos.ts';
import { crearZanahoria } from './zanahoria.ts';

const CUARTO_DE_VUELTA = Math.PI / 2;

const VERDURAS: Readonly<Record<string, () => Group>> = {
  item_lechuga: () => crearLechuga('fresca'),
  item_lechuga_chica: () => crearLechuga('chica'),
  item_lechuga_marchita: () => crearLechuga('marchita'),
  item_rabanos: crearRabanos,
  item_cebolla: crearCebolla,
  item_oregano: crearOregano,
  item_limon: crearLimon,
  item_jitomate: crearJitomate,
  item_zanahoria: crearZanahoria,
  item_aguacate: crearAguacate,
  item_chile_verde: crearChileVerdeAcostado,
};

/**
 * La figura de la verdura con esa clave, apoyada en el piso (su base está en y = 0) y de más o menos 1 de ancho.
 * Si la clave no es de una verdura que se sepa hacer, lanza un error: es un nombre mal escrito en el código.
 */
export function crearVerdura(clave: string): Group {
  if (!Object.hasOwn(VERDURAS, clave)) throw new Error(`[modelos] no hay una figura con volumen para "${clave}"`);
  return VERDURAS[clave]!(); // `hasOwn` acaba de comprobar que existe
}

/** El chile verde se hace parado; en la verdulería va acostado en diagonal. */
function crearChileVerdeAcostado(): Group {
  const chile = crearChile('verde');
  chile.rotation.order = 'YXZ';
  chile.rotation.x = -CUARTO_DE_VUELTA;
  chile.rotation.y = -0.6;
  chile.position.set(-0.3, 0.17, 0.5);
  const acostado = new Group();
  // `add` no deja el tipo como Group si se encadena; por eso va en dos pasos.
  acostado.add(chile);
  return acostado;
}
