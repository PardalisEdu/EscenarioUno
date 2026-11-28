// La bolsa enganchada se topa con las otras bolsas colgadas en vez de atravesarlas (descolgar.ts la mueve).
//
// Cada cuadro se revisa dos veces si quedó encimada con una vecina (choques.ts): al mover el gancho y al columpiar
// la bolsa. Si sí, las dos se empujan, una tostada truena y la enganchada se regresa lo menos posible, hasta que
// solo la toca. Así nunca se dibuja una bolsa atravesando a otra, aunque el dedo vaya muy rápido: el gancho se
// queda topado hasta que la bajen para pasar por debajo.

import { Vector3 } from 'three';
import { cuerpoDeLaBolsa, seEnciman } from './choques.ts';
import type { CuerpoDeBolsa } from './choques.ts';
import type { crearCrujidos } from './crujidos.ts';
import type { BolsaEnElPuesto } from './puesto.ts';

/** El empujón que se dan dos bolsas al chocar (en radianes por segundo). */
const EMPUJON_AL_CHOCAR = 1.6;
/** Qué parte de su rapidez conserva la bolsa enganchada al rebotar contra una vecina (y se regresa). */
const REBOTE_AL_TOPAR = 0.3;
/** Cuántas veces se parte a la mitad el columpio de un cuadro para hallar dónde toca a la vecina: sobra con 10. */
const MITADES_PARA_BUSCAR_EL_TOQUE = 10;
/** Al toparse, la punta del gancho se hace a un lado en pasitos de este tamaño (unidades del mundo)… */
const PASITO_PARA_SOLTARSE = 0.02;
/** …y nunca más de tantos: dos bolsas de ancho, más de lo que se pueden encimar en un cuadro. */
const PASITOS_MAXIMOS_PARA_SOLTARSE = 80;

/** Dónde estaban la punta del gancho y la bolsa enganchada al empezar el cuadro. */
export interface Antes {
  readonly punta: Vector3;
  readonly angulo: number;
}

type Crujidos = ReturnType<typeof crearCrujidos>;

/**
 * Cómo se ve la enganchada si la punta del gancho está ahí y la bolsa con ese ángulo (choques.ts, `cuerpoQueSeVe`):
 * va adelantada hacia la cámara, así que no basta con dónde está.
 */
export type ComoSeVe = (punta: Vector3, angulo: number) => CuerpoDeBolsa;

/**
 * Antes de columpiar la bolsa: si el gancho la metió en una vecina, la punta se regresa hasta solo tocarla. Va
 * antes del columpio para que un gancho topado no columpie la bolsa como si se hubiera movido: el dedo puede seguir
 * jalando contra la vecina y la bolsa cuelga junto a ella.
 */
export function apartarLaPunta(
  elegida: BolsaEnElPuesto,
  vecinas: readonly BolsaEnElPuesto[],
  gancho: { punta: Vector3; antes: Antes; comoSeVe: ComoSeVe },
  crujidos: Crujidos,
): void {
  for (const vecina of vecinas) {
    const cuerpoDeLaVecina = cuerpoDibujado(vecina);
    const choca = (punta: Vector3): boolean => seEnciman(gancho.comoSeVe(punta, elegida.angulo), cuerpoDeLaVecina);
    if (!choca(gancho.punta)) continue;
    const lado = ladoDeLaEnganchada(gancho.antes, vecina);
    // Aquí solo se empuja a la vecina: la enganchada no se columpió, la trajo el gancho.
    vecina.velocidadAngular -= lado * EMPUJON_AL_CHOCAR;
    crujidos.crujir();
    hacerseAUnLado(gancho.punta, lado, choca);
  }
}

/**
 * Después de columpiar la bolsa: si el columpio la metió en una vecina, se regresa. Si se columpiaba hacia afuera,
 * la vecina la para: se deshace el columpio hasta donde la toca, y rebota. Si venía de regreso a colgar derecha,
 * no se queda recargada en la vecina: el gancho es el que se hace a un lado, como si la bolsa lo empujara.
 */
export function toparConLasVecinas(
  elegida: BolsaEnElPuesto,
  vecinas: readonly BolsaEnElPuesto[],
  gancho: { punta: Vector3; velocidadDeLaPunta: Vector3; antes: Antes; comoSeVe: ComoSeVe },
  crujidos: Crujidos,
): void {
  for (const vecina of vecinas) {
    const cuerpoDeLaVecina = cuerpoDibujado(vecina);
    const choca = (punta: Vector3, angulo: number): boolean => seEnciman(gancho.comoSeVe(punta, angulo), cuerpoDeLaVecina);
    if (!choca(gancho.punta, elegida.angulo)) continue;
    const lado = ladoDeLaEnganchada(gancho.antes, vecina);
    empujarse(elegida, vecina, lado, crujidos);

    const seIbaHaciaAfuera = Math.abs(elegida.angulo) > Math.abs(gancho.antes.angulo);
    if (seIbaHaciaAfuera && !choca(gancho.punta, gancho.antes.angulo)) {
      elegida.angulo = anguloAlTocar(gancho.antes.angulo, elegida.angulo, (angulo) => choca(gancho.punta, angulo));
      elegida.velocidadAngular = -elegida.velocidadAngular * REBOTE_AL_TOPAR;
      continue;
    }
    const direccion = hacerseAUnLado(gancho.punta, lado, (punta) => choca(punta, elegida.angulo));
    // Topó: en esa dirección ya no lleva vuelo (si no, el péndulo sentiría un jalón que no hubo).
    if (direccion === 'de lado') gancho.velocidadDeLaPunta.x = 0;
    else gancho.velocidadDeLaPunta.y = 0;
  }
}

/**
 * La vecina como está dibujada: con su vaivén chiquito de reposo (puesto.ts), que no cuenta en su ángulo pero sí se
 * ve. Su giro ya se puso en este cuadro: las colgadas se mecen antes de que el gancho se mueva.
 */
function cuerpoDibujado(vecina: BolsaEnElPuesto): CuerpoDeBolsa {
  return cuerpoDeLaBolsa(vecina.aro, vecina.bolsa.figura.rotation.z);
}

/**
 * De qué lado de la vecina está la enganchada: 1 a la derecha, -1 a la izquierda. Se decide con dónde venía, para
 * que un dedo muy rápido no la haga brincar al otro lado de la vecina.
 */
function ladoDeLaEnganchada(antes: Antes, vecina: BolsaEnElPuesto): number {
  return antes.punta.x >= vecina.aro.x ? 1 : -1;
}

/** Cada una sale empujada hacia su lado (la de la derecha, a la derecha) y una tostada truena. */
function empujarse(elegida: BolsaEnElPuesto, vecina: BolsaEnElPuesto, lado: number, crujidos: Crujidos): void {
  vecina.velocidadAngular -= lado * EMPUJON_AL_CHOCAR;
  elegida.velocidadAngular += lado * EMPUJON_AL_CHOCAR;
  crujidos.crujir();
}

/**
 * Entre un ángulo donde la bolsa no chocaba (`libre`) y uno donde sí (`chocando`), el más cercano al choque que
 * todavía no choca: ahí apenas toca a la vecina. Se busca partiendo el camino a la mitad varias veces.
 */
function anguloAlTocar(libre: number, chocando: number, choca: (angulo: number) => boolean): number {
  let sinChoque = libre;
  let conChoque = chocando;
  for (let vuelta = 0; vuelta < MITADES_PARA_BUSCAR_EL_TOQUE; vuelta++) {
    const enMedio = (sinChoque + conChoque) / 2;
    if (choca(enMedio)) conChoque = enMedio;
    else sinChoque = enMedio;
  }
  return sinChoque;
}

/**
 * Mueve la punta en pasitos, de lado o hacia abajo (lo que necesite menos), hasta que `choca` diga que ya no.
 * Devuelve hacia dónde la movió.
 */
function hacerseAUnLado(punta: Vector3, lado: number, choca: (punta: Vector3) => boolean): 'de lado' | 'hacia abajo' {
  const deLado = pasitosHastaSoltarse(punta, new Vector3(lado, 0, 0), choca);
  const haciaAbajo = pasitosHastaSoltarse(punta, new Vector3(0, -1, 0), choca);
  if (haciaAbajo.pasitos < deLado.pasitos) {
    punta.copy(haciaAbajo.punta);
    return 'hacia abajo';
  }
  punta.copy(deLado.punta);
  return 'de lado';
}

function pasitosHastaSoltarse(desde: Vector3, direccion: Vector3, choca: (punta: Vector3) => boolean): { punta: Vector3; pasitos: number } {
  const punta = desde.clone();
  let pasitos = 0;
  while (choca(punta) && pasitos < PASITOS_MAXIMOS_PARA_SOLTARSE) {
    punta.addScaledVector(direccion, PASITO_PARA_SOLTARSE);
    pasitos++;
  }
  return { punta, pasitos };
}
