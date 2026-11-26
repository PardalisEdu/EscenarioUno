// Fase 1 de la verdulería: señalar lo que pide la lista del mandado.
// En la mesa hay nueve huacales, cada uno con una verdura con volumen: cinco están en la hojita de la lista
// y cuatro no. Al tocar una de la lista, brinca a la bolsa y se palomea en la hojita; la voz dice su nombre
// y el primo lo repite en inglés. Al tocar una que no va, solo dice que no con un giro y la voz explica por qué.

import { Vector3 } from 'three';
import { brincarHasta, brinquito, decirQueNo } from '../comun/escena3d/movimientos.ts';
import { crearBolsa } from '../comun/modelos/bolsa.ts';
import { ALTURA_DE_ADENTRO_DEL_HUACAL, ANCHO_DEL_HUACAL, crearHuacal } from '../comun/modelos/huacal.ts';
import type { Marco } from '../comun/marco.ts';
import { crear, crearImagen, esperar, revolver } from '../comun/piezas.ts';
import { crearAviso } from './aviso.ts';
import { conMayusculaInicial } from './mayuscula-inicial.ts';
import type { Puesto, SobreLaMesa } from './puesto.ts';
import { ponerVerduraEnLaMesa } from './verdura-en-la-mesa.ts';
import type { VerduraEnLaMesa } from './verdura-en-la-mesa.ts';
import type { VozEnDosIdiomas } from './voz-en-dos-idiomas.ts';

interface Verdura {
  /** Clave de su dibujo. */
  readonly clave: string;
  /** Cómo la dice la voz en español. */
  readonly nombre: string;
  /** Cómo la dice el primo en inglés. Las que no van en la lista no se dicen en inglés. */
  readonly enIngles?: string;
}

const VERDURAS_DE_LA_LISTA: readonly Verdura[] = [
  { clave: 'item_lechuga', nombre: 'lechuga', enIngles: 'lettuce' },
  { clave: 'item_rabanos', nombre: 'rábanos', enIngles: 'radishes' },
  { clave: 'item_cebolla', nombre: 'cebolla', enIngles: 'onion' },
  { clave: 'item_oregano', nombre: 'orégano', enIngles: 'oregano' },
  { clave: 'item_limon', nombre: 'limón', enIngles: 'lime' },
];
const VERDURAS_QUE_NO_VAN: readonly Verdura[] = [
  { clave: 'item_jitomate', nombre: 'jitomate' },
  { clave: 'item_zanahoria', nombre: 'zanahoria' },
  { clave: 'item_aguacate', nombre: 'aguacate' },
  { clave: 'item_chile_verde', nombre: 'chile verde' },
];

/** Los dibujos de las cinco cosas de la lista, para la tarjeta del final. */
export const CLAVES_DE_LA_LISTA: readonly string[] = VERDURAS_DE_LA_LISTA.map((verdura) => verdura.clave);

/** Tiempo para que se alcance a oír la última verdura en español y en inglés antes de felicitar. */
const PAUSA_TRAS_LA_ULTIMA_VERDURA_EN_MILISEGUNDOS = 2300;
const PAUSA_AL_COMPLETAR_LA_LISTA_EN_MILISEGUNDOS = 2200;

/**
 * Dónde va cada huacal en la mesa: dos filas, la de atrás con cinco y la de adelante con cuatro, intercaladas
 * como en un puesto de verdad. `x` va de izquierda a derecha y `z` crece hacia quien juega.
 * A la izquierda queda libre el lugar de la hojita (que es HTML) y a la derecha, el de la bolsa.
 */
const HUACALES_DE_ATRAS = 5;
const SEPARACION_ENTRE_HUACALES = 1.72;
const X_DEL_PRIMER_HUACAL_DE_ATRAS = -3.5;
const Z_DE_LA_FILA_DE_ATRAS = -1.45;
const Z_DE_LA_FILA_DE_ADELANTE = 0.75;
const LUGAR_DE_LA_BOLSA = new Vector3(5.2, 0, 0);
const TAMANO_DE_LA_BOLSA = 1.1;
/** Las verduras se ven un poco más grandes que su tamaño normal, para que llenen su huacal. */
const TAMANO_DE_LAS_VERDURAS = 1.12;
/** Por dónde entra una verdura a la bolsa: tantito arriba de su boca. */
const ALTURA_DE_LA_BOCA_DE_LA_BOLSA = 1.45;

const DURACION_DEL_BRINCO_A_LA_BOLSA_EN_MILISEGUNDOS = 620;
const ALTURA_DEL_BRINCO_A_LA_BOLSA = 2.2;

/** Juega la fase completa. Devuelve cuántas veces se tocó una verdura que no iba. */
export async function jugarFaseDeLaLista(marco: Marco, puesto: Puesto, voz: VozEnDosIdiomas): Promise<number> {
  const sobreLaMesa = await puesto.cambiarLoDeLaMesa('verduleria-fase-lista');
  const casillasDeLaHojita = armarHojita(marco, sobreLaMesa.elemento);
  const bolsa = crearBolsa();
  bolsa.position.copy(LUGAR_DE_LA_BOLSA);
  bolsa.scale.setScalar(TAMANO_DE_LA_BOLSA);
  sobreLaMesa.figuras.add(bolsa);
  puesto.indicar('Toca las verduras que están en la lista del mandado.', ['item_bolsa']);

  let faltanPorGuardar = VERDURAS_DE_LA_LISTA.length;
  let toquesEquivocados = 0;
  const listaCompleta = crearAviso<void>(marco.senal, undefined);

  revolver([...VERDURAS_DE_LA_LISTA, ...VERDURAS_QUE_NO_VAN]).forEach((verdura, lugar) => {
    const enLaMesa = ponerEnSuHuacal(marco, puesto, sobreLaMesa, verdura, lugar);
    enLaMesa.boton.addEventListener('click', () => alTocar(verdura, enLaMesa), { signal: marco.senal });
  });

  function alTocar(verdura: Verdura, enLaMesa: VerduraEnLaMesa): void {
    const enIngles = verdura.enIngles;
    if (enIngles === undefined) {
      toquesEquivocados += 1;
      void decirQueNo(enLaMesa.figura, marco.senal);
      marco.sonar('sfx_no');
      voz.decir(`Eso es ${verdura.nombre}. No está en la lista.`);
      return;
    }
    void guardarEnLaBolsa(verdura, enLaMesa, enIngles);
  }

  async function guardarEnLaBolsa(verdura: Verdura, enLaMesa: VerduraEnLaMesa, enIngles: string): Promise<void> {
    enLaMesa.boton.disabled = true;
    enLaMesa.soltar();
    faltanPorGuardar -= 1;
    marco.sonar('sfx_pop');
    void voz.decirEnDosIdiomas(`¡${conMayusculaInicial(verdura.nombre)}!`, `${enIngles}!`);

    const bocaDeLaBolsa = LUGAR_DE_LA_BOLSA.clone().setY(ALTURA_DE_LA_BOCA_DE_LA_BOLSA);
    await brincarHasta(
      enLaMesa.figura,
      { hasta: bocaDeLaBolsa, altura: ALTURA_DEL_BRINCO_A_LA_BOLSA, vueltas: 1, tamanoAlLlegar: 0.35, duracionEnMilisegundos: DURACION_DEL_BRINCO_A_LA_BOLSA_EN_MILISEGUNDOS },
      marco.senal,
    );
    enLaMesa.figura.removeFromParent();
    void brinquito(bolsa, marco.senal);
    palomear(marco, casillasDeLaHojita.get(verdura.clave));
    if (faltanPorGuardar > 0) return;

    await esperar(PAUSA_TRAS_LA_ULTIMA_VERDURA_EN_MILISEGUNDOS, marco.senal);
    listaCompleta.avisar();
  }

  await listaCompleta.promesa;
  if (marco.senal.aborted) return toquesEquivocados;
  marco.sonar('sfx_bien');
  void brinquito(bolsa, marco.senal);
  puesto.brincarConTepo();
  voz.decir('¡Muy bien! Ya está todo lo de la lista.');
  await esperar(PAUSA_AL_COMPLETAR_LA_LISTA_EN_MILISEGUNDOS, marco.senal);
  return toquesEquivocados;
}

/** Pone un huacal en el lugar número `lugar` de la mesa (del 0 al 8), con la verdura adentro. */
function ponerEnSuHuacal(marco: Marco, puesto: Puesto, sobreLaMesa: SobreLaMesa, verdura: Verdura, lugar: number): VerduraEnLaMesa {
  const posicion = lugarDelHuacal(lugar);
  const huacal = crearHuacal();
  huacal.position.copy(posicion);
  sobreLaMesa.figuras.add(huacal);

  return ponerVerduraEnLaMesa(
    puesto,
    sobreLaMesa,
    {
      clave: verdura.clave,
      nombre: verdura.nombre,
      posicion: posicion.clone().setY(ALTURA_DE_ADENTRO_DEL_HUACAL),
      tamano: TAMANO_DE_LAS_VERDURAS,
      claseDelBoton: 'verduleria-caja',
      anchoDelBoton: ANCHO_DEL_HUACAL,
      altoDelBoton: ANCHO_DEL_HUACAL,
    },
    marco.senal,
  );
}

/** Los primeros cinco lugares son la fila de atrás; los demás, la de adelante, recorrida medio huacal. */
function lugarDelHuacal(lugar: number): Vector3 {
  if (lugar < HUACALES_DE_ATRAS) {
    return new Vector3(X_DEL_PRIMER_HUACAL_DE_ATRAS + lugar * SEPARACION_ENTRE_HUACALES, 0, Z_DE_LA_FILA_DE_ATRAS);
  }
  const lugarEnLaFila = lugar - HUACALES_DE_ATRAS;
  const x = X_DEL_PRIMER_HUACAL_DE_ATRAS + (lugarEnLaFila + 0.5) * SEPARACION_ENTRE_HUACALES;
  return new Vector3(x, 0, Z_DE_LA_FILA_DE_ADELANTE);
}

/**
 * Dibuja la hojita de «la lista del mandado»: un renglón por verdura, con una casilla para palomear.
 * Devuelve la casilla de cada verdura, por la clave de su dibujo.
 */
function armarHojita(marco: Marco, padre: HTMLElement): Map<string, HTMLElement> {
  const hojita = crear('div', 'verduleria-papel verduleria-hojita', padre);
  const casillas = new Map<string, HTMLElement>();
  for (const verdura of VERDURAS_DE_LA_LISTA) {
    const renglon = crear('div', 'verduleria-renglon', hojita);
    casillas.set(verdura.clave, crear('div', 'verduleria-casilla', renglon));
    crearImagen(marco.contexto, verdura.clave, 'verduleria-renglon-dibujo', renglon);
  }
  return casillas;
}

/** Pone la palomita en una casilla de la hojita. */
function palomear(marco: Marco, casilla: HTMLElement | undefined): void {
  if (casilla === undefined || marco.senal.aborted) return;
  crearImagen(marco.contexto, 'item_palomita', 'verduleria-palomita', casilla);
  casilla.parentElement?.classList.add('verduleria-renglon-listo');
}
