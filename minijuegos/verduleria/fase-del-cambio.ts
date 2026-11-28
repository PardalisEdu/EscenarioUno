// Fase 3 de la verdulería: pagar y revisar el cambio.
// El jugador entrega su billete y Doña Tepo pone el cambio en la charola, pero a propósito le falta
// una moneda (la más chica del cambio correcto). El jugador cuenta las monedas tocándolas y, cuando ya las contó
// todas, contesta con uno de dos botones con dibujo: «sí está completo» o «falta dinero».
//
// Contar es lo importante: las respuestas no aparecen hasta que se tocaron todas las monedas. Si pasa un rato
// sin que se toque nada, Doña Tepo lo vuelve a pedir con una frase corta (pocas veces, para no regañar).
//
// Nunca se regaña: si dice que está completo, la propia Doña Tepo se da cuenta y pone la moneda que faltaba.

import type { Marco } from '../comun/marco.ts';
import { numeroEnEspanol, numeroEnIngles } from '../comun/numeros.ts';
import { crear, crearBotonConDibujo, crearImagen, esperar } from '../comun/piezas.ts';
import { crearAviso } from './aviso.ts';
import type { Charola } from './charola-del-cambio.ts';
import { crearCharola } from './charola-del-cambio.ts';
import { conMayusculaInicial } from '../comun/mayuscula-inicial.ts';
import { repartirEnPiezas } from './piezas-del-cambio.ts';
import type { Puesto } from './puesto.ts';
import { volar } from './volar.ts';
import type { VozEnDosIdiomas } from './voz-en-dos-idiomas.ts';

/** Cuánto cuesta todo y con qué billete se paga. Siempre `pagaCon` es mayor que `precio`. */
export interface Cuenta {
  readonly precio: number;
  readonly pagaCon: number;
}

/** Lo que necesita la fase del puesto donde se juega. */
export interface PuestoParaCobrar {
  readonly puesto: Puesto;
  readonly voz: VozEnDosIdiomas;
  readonly cuenta: Cuenta;
}

const PAUSA_ENTRE_PIEZAS_AL_DAR_EL_CAMBIO_EN_MILISEGUNDOS = 600;
const VOLUMEN_DE_LAS_MONEDAS_QUE_DEJA_TEPO = 0.6;
/** Lo menos que se espera a que Doña Tepo termine de hablar antes de poner la moneda que faltaba. */
const PAUSA_MIENTRAS_HABLA_TEPO_EN_MILISEGUNDOS = 1200;
const PAUSA_TRAS_PONER_LO_QUE_FALTABA_EN_MILISEGUNDOS = 900;
const PAUSA_AL_COMPLETAR_EL_CAMBIO_EN_MILISEGUNDOS = 3800;
/** Lo que se espera después de contar la última moneda para que se alcance a oír su número. */
const PAUSA_TRAS_CONTAR_EN_MILISEGUNDOS = 900;
/** Tanto tiempo sin que se toque nada y Doña Tepo vuelve a pedir lo que falta. */
const ESPERA_ANTES_DE_RECORDAR_EN_MILISEGUNDOS = 6000;
/** Cuántas veces lo recuerda, como mucho, en cada espera: más sonaría a regaño. */
const RECORDATORIOS_MAXIMOS = 2;

/**
 * El dibujo que significa «el cambio» en el ticket y en la franja: monedas apiladas sin número, porque
 * cuánto es lo cuenta el jugador (una moneda de diez junto a «$15» diría que diez es quince).
 */
const DIBUJO_DE_LAS_MONEDAS = 'item_cambio';
/** El dibujo del botón de «falta dinero»: una moneda con un signo de más. */
const DIBUJO_DE_FALTA_DINERO = `
  <svg class="mj-boton-dibujo" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="42" cy="44" r="34" fill="#fed449" stroke="#572d09" stroke-width="5"/>
    <circle cx="42" cy="44" r="22" fill="#f6b21a" stroke="#572d09" stroke-width="4"/>
    <circle cx="74" cy="74" r="22" fill="#e8338b" stroke="#572d09" stroke-width="5"/>
    <path d="M74 62 V86 M62 74 H86" fill="none" stroke="#fff6e0" stroke-width="8" stroke-linecap="round"/>
  </svg>`;

/** Juega la fase completa. Devuelve si el jugador notó que al cambio le faltaba dinero. */
export async function jugarFaseDelCambio(marco: Marco, { puesto, voz, cuenta }: PuestoParaCobrar): Promise<boolean> {
  const cambio = cuenta.pagaCon - cuenta.precio;
  const piezasDelCambio = repartirEnPiezas(cambio);
  const piezaQueFalta = piezasDelCambio[piezasDelCambio.length - 1]!; // el cambio es mayor que cero: hay al menos una
  const piezasDelPrincipio = piezasDelCambio.slice(0, -1);

  const sobreLaMesa = (await puesto.cambiarLoDeLaMesa('verduleria-fase-cambio')).elemento;
  const ticket = armarTicket(marco, cuenta, sobreLaMesa);
  const charola = crearCharola(marco, voz, sobreLaMesa);
  const acciones = crear('div', 'verduleria-acciones', sobreLaMesa);

  await entregarElBillete(marco, { puesto, voz, cuenta }, acciones);
  if (marco.senal.aborted) return false;
  ticket.classList.add('verduleria-ticket-pagado');
  charola.mostrar();
  for (const valor of piezasDelPrincipio) {
    await esperar(PAUSA_ENTRE_PIEZAS_AL_DAR_EL_CAMBIO_EN_MILISEGUNDOS, marco.senal);
    charola.ponerPieza(valor);
    // Tepo deja las monedas: suenan más bajito y sin subir de nota, para que la escalera que sube se oiga
    // cuando las cuenta quien juega.
    marco.sonarVariado('sfx_moneda', { volumen: VOLUMEN_DE_LAS_MONEDAS_QUE_DEJA_TEPO });
  }

  const cuantoDeCambio = `Te deben dar ${numeroEnEspanol(cambio)} de cambio.`;
  const pregunta = '¿Está completo?';
  if (piezasDelPrincipio.length > 0) {
    const pideContar = '¡Toca las monedas para contarlas!';
    puesto.indicar(`${cuantoDeCambio} ${pideContar}`, [DIBUJO_DE_LAS_MONEDAS]);
    await esperarRecordando(marco, { puesto, charola }, charola.alContarTodas(), pideContar);
    if (marco.senal.aborted) return false;
    // Un respiro para que se oiga el último número antes de que Doña Tepo pregunte.
    await esperar(PAUSA_TRAS_CONTAR_EN_MILISEGUNDOS, marco.senal);
    if (marco.senal.aborted) return false;
    puesto.brincarConTepo();
    // La pregunta queda como la indicación: tocar a Doña Tepo o la franja la repite, no lo de contar, que ya se hizo.
    puesto.indicar(pregunta, [DIBUJO_DE_LAS_MONEDAS]);
  } else {
    // La charola está vacía (todo el cambio era la moneda que falta): no hay nada que contar, solo se pregunta.
    puesto.indicar(`${cuantoDeCambio} ${pregunta}`, [DIBUJO_DE_LAS_MONEDAS]);
  }
  const respuesta = preguntarSiEstaCompleto(marco, acciones);
  const notoQueFaltaba = await esperarRecordando(marco, { puesto, charola }, respuesta, pregunta);
  if (marco.senal.aborted) return false;

  await completarElCambio(marco, { puesto, charola }, { piezaQueFalta, notoQueFaltaba });
  if (marco.senal.aborted) return notoQueFaltaba;
  charola.marcarComoCompleta();
  marco.sonar('sfx_bien');
  const totalDicho = conMayusculaInicial(numeroEnEspanol(cambio));
  void voz.decirEnDosIdiomas(`${totalDicho} pesos de cambio. ¡Completo!`, `${numeroEnIngles(cambio)}!`);
  await esperar(PAUSA_AL_COMPLETAR_EL_CAMBIO_EN_MILISEGUNDOS, marco.senal);
  return notoQueFaltaba;
}

/**
 * La cuenta escrita con dibujos y números: con cuánto se paga, cuánto cuesta y cuánto deben dar de cambio.
 * Al principio solo se ve el precio; lo demás aparece al pagar (clase `verduleria-ticket-pagado`).
 */
function armarTicket(marco: Marco, cuenta: Cuenta, padre: HTMLElement): HTMLElement {
  const ticket = crear('div', 'verduleria-papel verduleria-ticket', padre);
  const cambio = cuenta.pagaCon - cuenta.precio;
  const renglones = [
    { clase: 'verduleria-ticket-pago', dibujo: `item_billete${cuenta.pagaCon}`, signo: '', pesos: cuenta.pagaCon },
    { clase: 'verduleria-ticket-precio', dibujo: 'item_bolsa', signo: '−', pesos: cuenta.precio },
    { clase: 'verduleria-ticket-cambio', dibujo: DIBUJO_DE_LAS_MONEDAS, signo: '', pesos: cambio },
  ];
  for (const renglon of renglones) {
    const elemento = crear('div', `verduleria-ticket-renglon ${renglon.clase}`, ticket);
    crearImagen(marco.contexto, renglon.dibujo, 'verduleria-ticket-dibujo', elemento);
    const numero = crear('span', 'verduleria-ticket-numero', elemento);
    // El signo de menos va aparte porque solo tiene sentido (y solo se ve) cuando ya se pagó y hay una resta.
    crear('span', 'verduleria-ticket-signo', numero).textContent = renglon.signo;
    numero.append(`$${renglon.pesos}`);
  }
  return ticket;
}

/** Enseña el billete del jugador y espera a que lo toque; entonces el billete vuela hasta Doña Tepo. */
async function entregarElBillete(marco: Marco, { puesto, cuenta }: PuestoParaCobrar, acciones: HTMLElement): Promise<void> {
  const claveDelBillete = `item_billete${cuenta.pagaCon}`;
  const billete = crear('button', 'verduleria-billete', acciones);
  billete.type = 'button';
  billete.setAttribute('aria-label', `Pagar con el billete de ${numeroEnEspanol(cuenta.pagaCon)}`);
  const dibujo = crearImagen(marco.contexto, claveDelBillete, 'verduleria-billete-dibujo', billete);
  const frase = `Son ${numeroEnEspanol(cuenta.precio)} pesos. Toca tu billete para pagar.`;
  puesto.indicar(frase, ['item_bolsa', claveDelBillete]);

  const billeteTocado = crearAviso<void>(marco.senal, undefined);
  billete.addEventListener('click', () => billeteTocado.avisar(), { once: true, signal: marco.senal });
  await billeteTocado.promesa;
  if (marco.senal.aborted) return;

  billete.disabled = true;
  marco.sonar('sfx_pop');
  await volar({ dibujo, destino: puesto.tepo, escena: puesto.escena }, marco.senal);
  puesto.brincarConTepo();
  billete.remove();
}

/**
 * Espera a que termine `promesa`. Si mientras tanto pasa un rato sin que se toque ninguna moneda, Doña Tepo dice
 * otra vez `recordatorio` (a lo más unas pocas veces). Termina también si el motor cierra el minijuego.
 */
async function esperarRecordando<Valor>(
  marco: Marco,
  { puesto, charola }: { puesto: Puesto; charola: Charola },
  promesa: Promise<Valor>,
  recordatorio: string,
): Promise<Valor> {
  const fin = new AbortController();
  const senal = AbortSignal.any([marco.senal, fin.signal]);
  let recordatoriosDichos = 0;
  let momentoDelUltimoToque = performance.now();
  charola.alTocar(() => {
    momentoDelUltimoToque = performance.now();
  }, senal);

  const recordar = async (): Promise<void> => {
    while (!senal.aborted && recordatoriosDichos < RECORDATORIOS_MAXIMOS) {
      await esperar(ESPERA_ANTES_DE_RECORDAR_EN_MILISEGUNDOS, senal);
      if (senal.aborted) return;
      const sinTocarDesde = performance.now() - momentoDelUltimoToque;
      if (sinTocarDesde < ESPERA_ANTES_DE_RECORDAR_EN_MILISEGUNDOS) continue;
      recordatoriosDichos += 1;
      momentoDelUltimoToque = performance.now();
      void puesto.hablarConTepo(recordatorio);
    }
  };
  void recordar();
  try {
    return await promesa;
  } finally {
    fin.abort();
  }
}

/** Pone los dos botones de respuesta y espera a que se toque uno. Devuelve `true` si fue el de «falta dinero». */
async function preguntarSiEstaCompleto(marco: Marco, acciones: HTMLElement): Promise<boolean> {
  const respuesta = crearAviso<boolean>(marco.senal, false);

  const estaCompleto = crearBotonConDibujo(marco.contexto, 'item_palomita', 'Sí está completo', acciones);
  estaCompleto.classList.add('mj-boton-grande', 'verduleria-boton-completo', 'verduleria-llega');
  estaCompleto.addEventListener('click', () => respuesta.avisar(false), { signal: marco.senal });

  const faltaDinero = crear('button', 'mj-boton mj-boton-grande verduleria-boton-falta verduleria-llega', acciones);
  faltaDinero.type = 'button';
  faltaDinero.setAttribute('aria-label', 'Falta dinero');
  faltaDinero.innerHTML = DIBUJO_DE_FALTA_DINERO; // es un texto fijo de este archivo, no viene del nivel
  faltaDinero.addEventListener('click', () => respuesta.avisar(true), { signal: marco.senal });

  const notoQueFaltaba = await respuesta.promesa;
  acciones.classList.add('verduleria-se-va');
  estaCompleto.disabled = true;
  faltaDinero.disabled = true;
  return notoQueFaltaba;
}

/** Doña Tepo contesta, pone la pieza que faltaba y se cuenta todo el cambio en voz alta. */
async function completarElCambio(
  marco: Marco,
  { puesto, charola }: { puesto: Puesto; charola: Charola },
  { piezaQueFalta, notoQueFaltaba }: { piezaQueFalta: number; notoQueFaltaba: boolean },
): Promise<void> {
  let frase = '¡Ay, mis orejas! Me faltó una moneda.';
  if (notoQueFaltaba) {
    marco.sonar('sfx_bien');
    frase = `¡Qué buen ojo! Me faltaban ${decirPesos(piezaQueFalta)}.`;
  }
  // Se espera a que termine de decirlo, pero sin quedarse colgado si la voz no avisa: lo que tarde más.
  await Promise.all([puesto.hablarConTepo(frase), esperar(PAUSA_MIENTRAS_HABLA_TEPO_EN_MILISEGUNDOS, marco.senal)]);
  if (marco.senal.aborted) return;

  charola.ponerPieza(piezaQueFalta);
  marco.sonar('sfx_moneda');
  await esperar(PAUSA_TRAS_PONER_LO_QUE_FALTABA_EN_MILISEGUNDOS, marco.senal);
  await charola.contarTodoEnVozAlta();
}

/** «cinco pesos», pero «un peso». */
function decirPesos(cantidad: number): string {
  if (cantidad === 1) return 'un peso';
  return `${numeroEnEspanol(cantidad)} pesos`;
}
