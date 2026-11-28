// La pista de la «Rascadita»: una moneda que va y viene en zigzag sobre la plata, como si la rascara sola,
// para que se entienda sin palabras qué hay que hacer. Se va en cuanto alguien empieza a rascar.
//
// Si pasan unos segundos sin rascar, la moneda regresa y Don Tlacua anima: «¡Ráscale, ráscale!».
// Nunca apura ni regaña: solo recuerda, y se puede tardar lo que quiera. Los segundos son de juego: en pausa no cuentan.

import type { Marco } from '../comun/marco.ts';
import type { Personaje } from '../comun/personaje.ts';
import { crearImagen } from '../comun/piezas.ts';

const TIEMPO_SIN_RASCAR_PARA_RECORDAR_EN_MILISEGUNDOS = 7000;
const CLASE_DE_LA_PISTA_ESCONDIDA = 'rascadita-pista-escondida';
const FRASE_PARA_RECORDAR = '¡Ráscale, ráscale!';
const CLAVE_DE_LA_FRASE_PARA_RECORDAR = 'vo_tlacua_rascale';

export interface Pista {
  /** Avisa que se rascó: la moneda se esconde y la cuenta para recordar empieza de nuevo. */
  alRascar(): void;
  /** Quita la pista para siempre (el boleto ya se destapó). */
  quitar(): void;
}

/** Pone la moneda de la pista sobre la plata de `ventana`. */
export function ponerLaPista(marco: Marco, ventana: HTMLElement, tlacua: Personaje): Pista {
  // `pointer-events: none` (rascadita.css): la moneda nunca estorba al dedo que rasca.
  const moneda = crearImagen(marco.contexto, 'item_moneda5', 'rascadita-pista', ventana);
  /** Apaga la cuenta que está corriendo: cada rascón la vuelve a empezar. */
  let cuenta = new AbortController();
  let quitada = false;

  const recordar = (): void => {
    if (quitada || marco.senal.aborted) return;
    moneda.classList.remove(CLASE_DE_LA_PISTA_ESCONDIDA);
    void tlacua.hablarMientras(marco.decir(FRASE_PARA_RECORDAR, 'es', CLAVE_DE_LA_FRASE_PARA_RECORDAR));
    programar();
  };
  const programar = (): void => {
    cuenta.abort();
    cuenta = new AbortController();
    const estaCuenta = cuenta.signal;
    void marco.esperar(TIEMPO_SIN_RASCAR_PARA_RECORDAR_EN_MILISEGUNDOS, estaCuenta).then(() => {
      if (!estaCuenta.aborted) recordar();
    });
  };
  programar();

  return {
    alRascar() {
      if (quitada) return;
      moneda.classList.add(CLASE_DE_LA_PISTA_ESCONDIDA);
      programar();
    },
    quitar() {
      quitada = true;
      cuenta.abort();
      moneda.remove();
    },
  };
}
