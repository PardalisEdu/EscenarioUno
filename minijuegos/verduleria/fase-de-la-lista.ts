// Fase 1 de la verdulería: señalar lo que pide la lista del mandado.
// En la mesa hay nueve huacales, cada uno con una verdura con volumen: cinco están en la hojita de la lista
// y cuatro no. Al tocar una de la lista, brinca a la bolsa, se queda asomándose por la boca (así se ve que la
// bolsa se va llenando) y se palomea en la hojita; la voz dice su nombre y el primo lo repite en inglés.
// Al tocar una que no va, solo dice que no con un giro y Doña Tepo explica por qué.

import { Vector3 } from 'three';
import type { Object3D } from 'three';
import { brincarHasta, brinquito, decirQueNo } from '../comun/escena3d/movimientos.ts';
import { crearBolsa } from '../comun/modelos/bolsa.ts';
import { ALTURA_DE_ADENTRO_DEL_HUACAL, ANCHO_DEL_HUACAL, crearHuacal } from '../comun/modelos/huacal.ts';
import type { Marco } from '../comun/marco.ts';
import { crear, crearImagen, esperar, revolver } from '../comun/piezas.ts';
import { crearAviso } from './aviso.ts';
import { conMayusculaInicial } from '../comun/mayuscula-inicial.ts';
import { tonoDeLaRacha, VOLUMEN_DEL_SONIDO_DE_NO } from '../comun/sonidos.ts';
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
/** Sus nombres en inglés, en el mismo orden, para que el primo los repase en la tarjeta del final. */
export const PALABRAS_DE_LA_LISTA: readonly string[] = VERDURAS_DE_LA_LISTA.map((verdura) => verdura.enIngles ?? verdura.nombre);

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
/**
 * Dónde se queda cada verdura dentro de la bolsa, medido desde la bolsa (su boca está a 1.25 de alto y mide
 * 0.82 de radio, aplastada a lo hondo). Quedan hundidas tantito: se asoman por la boca, como en el mandado.
 * Hay un lugar por cada verdura de la lista; la primera va al centro y las demás alrededor.
 */
const LUGARES_DENTRO_DE_LA_BOLSA = [
  new Vector3(0, 1.12, -0.04),
  new Vector3(-0.38, 1.08, -0.1),
  new Vector3(0.38, 1.08, -0.08),
  new Vector3(-0.2, 1.05, 0.16),
  new Vector3(0.22, 1.05, 0.16),
];
/** Qué tan grande se queda una verdura dentro de la bolsa, comparada con su tamaño en el huacal. */
const TAMANO_DENTRO_DE_LA_BOLSA = 0.58;

const DURACION_DEL_BRINCO_A_LA_BOLSA_EN_MILISEGUNDOS = 620;
const ALTURA_DEL_BRINCO_A_LA_BOLSA = 2.2;
const VUELTA_COMPLETA = 2 * Math.PI;

/** Juega la fase completa. Devuelve cuántas veces se tocó una verdura que no iba. */
export async function jugarFaseDeLaLista(marco: Marco, puesto: Puesto, voz: VozEnDosIdiomas): Promise<number> {
  const sobreLaMesa = await puesto.cambiarLoDeLaMesa('verduleria-fase-lista');
  const casillasDeLaHojita = armarHojita(marco, sobreLaMesa.elemento);
  const bolsa = crearBolsa();
  bolsa.position.copy(LUGAR_DE_LA_BOLSA);
  bolsa.scale.setScalar(TAMANO_DE_LA_BOLSA);
  sobreLaMesa.figuras.add(bolsa);
  puesto.indicar('Toca las verduras que están en la lista del mandado.', ['item_bolsa'], 'vo_tepo_toca_las_verduras');

  let faltanPorGuardar = VERDURAS_DE_LA_LISTA.length;
  let guardadas = 0;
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
      marco.sonarVariado('sfx_no', { volumen: VOLUMEN_DEL_SONIDO_DE_NO });
      void puesto.hablarConTepo(`Eso es ${verdura.nombre}. No está en la lista.`, `vo_tepo_no_esta_${nombreEnLaClave(verdura)}`);
      return;
    }
    void guardarEnLaBolsa(verdura, enLaMesa, enIngles);
  }

  async function guardarEnLaBolsa(verdura: Verdura, enLaMesa: VerduraEnLaMesa, enIngles: string): Promise<void> {
    enLaMesa.boton.disabled = true;
    enLaMesa.soltar();
    faltanPorGuardar -= 1;
    // Cada verdura que se guarda suena una nota más arriba: se oye que la lista va avanzando.
    marco.sonar('sfx_pop', { tono: tonoDeLaRacha(guardadas) });
    // Pardi nombra lo que mete en la bolsa (quien juega es quien lo escoge) y Bobby lo repite en inglés.
    void voz.decirEnDosIdiomas(`¡${conMayusculaInicial(verdura.nombre)}!`, `${enIngles}!`, {
      claveEs: `vo_pardi_${nombreEnLaClave(verdura)}`,
      claveEn: `vo_bobby_${enIngles}`,
    });

    // Cada verdura tiene su lugar en la bolsa: se aparta ahora, antes del brinco, por si tocan otra mientras vuela.
    const lugarEnLaBolsa = LUGARES_DENTRO_DE_LA_BOLSA[guardadas % LUGARES_DENTRO_DE_LA_BOLSA.length]!; // el módulo lo deja en la lista
    guardadas += 1;
    bolsa.updateWorldMatrix(true, false);
    const destino = bolsa.localToWorld(lugarEnLaBolsa.clone());
    await brincarHasta(
      enLaMesa.figura,
      {
        hasta: destino,
        altura: ALTURA_DEL_BRINCO_A_LA_BOLSA,
        vueltas: 1,
        tamanoAlLlegar: TAMANO_DENTRO_DE_LA_BOLSA * TAMANO_DE_LA_BOLSA,
        duracionEnMilisegundos: DURACION_DEL_BRINCO_A_LA_BOLSA_EN_MILISEGUNDOS,
      },
      marco.senal,
    );
    if (marco.senal.aborted) return;
    meterEnLaBolsa(marco, enLaMesa, bolsa, lugarEnLaBolsa);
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
  void puesto.hablarConTepo('¡Muy bien! Ya está todo lo de la lista.', 'vo_tepo_ya_esta_todo');
  await esperar(PAUSA_AL_COMPLETAR_LA_LISTA_EN_MILISEGUNDOS, marco.senal);
  return toquesEquivocados;
}

/** La verdura como va en la clave de una voz grabada: `item_chile_verde` → `chile_verde`. */
function nombreEnLaClave(verdura: Verdura): string {
  return verdura.clave.replace(/^item_/, '');
}

/**
 * Deja la verdura dentro de la bolsa, como hija suya: así brinca con la bolsa y se va con ella al cambiar de fase.
 * Sin su sombra (ya no está sobre la mesa) y girada al azar, para que no se vean todas iguales.
 */
function meterEnLaBolsa(marco: Marco, enLaMesa: VerduraEnLaMesa, bolsa: Object3D, lugar: Vector3): void {
  enLaMesa.sombra.removeFromParent();
  enLaMesa.verdura.position.y = 0;
  bolsa.add(enLaMesa.figura);
  enLaMesa.figura.position.copy(lugar);
  enLaMesa.figura.rotation.set(0, marco.contexto.azar() * VUELTA_COMPLETA, 0);
  enLaMesa.figura.scale.setScalar(TAMANO_DENTRO_DE_LA_BOLSA);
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
