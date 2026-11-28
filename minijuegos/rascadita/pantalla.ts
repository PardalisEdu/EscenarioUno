// La pantalla del boleto de la «Rascadita»: Don Tlacua a la izquierda, el boleto grande en medio, la tabla de
// premios a la derecha y Bobby, de papel, junto a Don Tlacua.
//
// Don Tlacua y Bobby son personajes vivos (comun/personaje.ts): respiran mientras esperan y ponen su cara de
// hablar cuando les toca decir algo (rascadita/voces.ts).

import type { Marco } from '../comun/marco.ts';
import { crearPersonaje, type Personaje } from '../comun/personaje.ts';
import { crear, crearImagen } from '../comun/piezas.ts';
import { ladearConElDedo } from './inclinacion.ts';
import { crearTablaDePremios, type Premio, type TablaDePremios } from './premios.ts';

/** Cuántas estrellitas adornan la orilla de arriba del boleto. */
const ESTRELLAS_DE_ADORNO = 3;

/** Las piezas de la pantalla del boleto que cambian mientras se juega. */
export interface PantallaDelBoleto {
  readonly escena: HTMLElement;
  readonly boleto: HTMLElement;
  readonly tlacua: Personaje;
  readonly bobby: Personaje;
  readonly ventana: HTMLElement;
  /** El dibujo del premio, debajo de la plata. */
  readonly premio: HTMLImageElement;
  readonly plata: HTMLCanvasElement;
  readonly tabla: TablaDePremios;
  readonly filaDelPremio: HTMLElement;
}

export function armarLaPantalla(marco: Marco, premio: Premio): PantallaDelBoleto {
  marco.area.replaceChildren();
  const escena = crear('div', 'rascadita-escena', marco.area);
  // Cada personaje va dentro de su «lugar», que es el que respira: así respirar no le gana a los brincos
  // ni al mecerse al hablar, que se le ponen a la imagen.
  // Bobby se para a la izquierda de Don Tlacua, en el mismo grupo y delante de la punta de su cola: así nunca le
  // tapa la cara ni las patas. Va primero para quedar a la izquierda.
  const personajes = crear('div', 'rascadita-personajes', escena);
  const lugarDeBobby = crear('div', 'rascadita-bobby-lugar', personajes);
  const bobby = crearPersonaje(marco.contexto, { reposo: 'spr_bobby', gesto: 'bobby_habla' }, 'rascadita-bobby', lugarDeBobby);
  const lugarDeTlacua = crear('div', 'rascadita-tlacua-lugar', personajes);
  const tlacua = crearPersonaje(marco.contexto, { reposo: 'spr_tlacua', gesto: 'tlacua_habla' }, 'rascadita-tlacua', lugarDeTlacua);

  const boleto = crear('div', 'rascadita-boleto', escena);
  const adorno = crear('div', 'rascadita-adorno', boleto);
  for (let i = 0; i < ESTRELLAS_DE_ADORNO; i++) {
    crearImagen(marco.contexto, 'item_estrella', 'rascadita-adorno-estrella', adorno);
  }
  // El premio ya está dibujado desde el principio; la plata del `<canvas>` lo tapa hasta que se rasca.
  const ventana = crear('div', 'rascadita-ventana', boleto);
  const dibujoDelPremio = crearImagen(marco.contexto, premio.dibujo, 'rascadita-premio', ventana);
  const plata = crear('canvas', 'rascadita-plata', ventana);
  // Un brillo que cruza el boleto cuando se ladea, como el de una tarjeta nueva.
  crear('div', 'rascadita-brillo', boleto);
  ladearConElDedo(marco, escena, boleto);

  const tabla = crearTablaDePremios(marco, escena);

  return {
    escena,
    boleto,
    tlacua,
    bobby,
    ventana,
    premio: dibujoDelPremio,
    plata,
    tabla,
    filaDelPremio: tabla.filaDe(premio),
  };
}
