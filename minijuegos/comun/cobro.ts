// Pagar con monedas: el jugador toca monedas de su monedero hasta juntar justo lo que cuesta.
// Cada moneda que pone se cuenta en voz alta («cinco… diez… quince»). Lo usan varios puestos.
//
// Nunca castiga: si se pasa, la moneda regresa sola al monedero y una voz amable lo explica.
// Las monedas del monedero siempre alcanzan para juntar el precio justo (ver `leerMonedas`).
//
// La pantalla se ve con profundidad (todo con CSS, en comun/minijuegos.css): la charola y el monedero están
// acostados como sobre una mesa, las monedas tienen canto y vuelan dando vueltas de un lado al otro.
// Cada moneda tiene su hueco en el monedero: al irse deja el hueco marcado y, si regresa, vuelve a ese mismo.
//
// Con teclado o lector de pantalla: el monedero y la charola son grupos con nombre, cada moneda dice dónde está
// («Moneda de dos» o «Quitar la moneda de dos») y, al poner una en la charola, el foco pasa a la siguiente del
// monedero. Así, apretar Enter varias veces sigue pagando en vez de regresar la moneda que se acaba de poner.

import type { Marco } from './marco.ts';
import { conMayusculaInicial } from './mayuscula-inicial.ts';
import { numeroEnEspanol, numeroEnIngles } from './numeros.ts';
import { crearPersonaje, type Personaje } from './personaje.ts';
import { animar, crear, crearImagen, esperar } from './piezas.ts';
import { tonoDeLaRacha } from './sonidos.ts';
import { volarDandoVueltas } from './vuelo.ts';

/** Las monedas que se ofrecen si el puesto no pide otras. Juntan cualquier precio de hasta 35 pesos. */
const MONEDAS_POR_DEFECTO: readonly number[] = [10, 10, 5, 5, 2, 2, 1];
/** Las monedas que existen en el juego (hay un dibujo `item_moneda<valor>` para cada una). */
const VALORES_DE_MONEDA: readonly number[] = [1, 2, 5, 10];
/** Más monedas ya no caben bien en el monedero de un teléfono. */
const MONEDAS_MAXIMAS_EN_EL_MONEDERO = 10;
/** La moneda que se agrega si ni las de por defecto alcanzan para un precio muy alto. */
const MONEDA_PARA_COMPLETAR = 10;
/** Hasta cuántas monedas se completa el monedero para un precio que no se alcanza con las de por defecto. */
const MONEDAS_MAXIMAS_PARA_COMPLETAR = 40;
/** Un respiro después de las voces, para ver la charola pagada antes de seguir. */
const PAUSA_AL_PAGAR_EN_MILISEGUNDOS = 600;
/**
 * Desde este valor las monedas son doradas por fuera, como la de 10 de verdad; las más chicas (también la de 5)
 * son plateadas por fuera. De eso depende el color de su canto.
 */
const VALOR_MINIMO_DE_UNA_MONEDA_DORADA = 10;
/** El vuelo de una moneda entre el monedero y la charola. */
const DURACION_DEL_VUELO_EN_MILISEGUNDOS = 420;
const ALTURA_DEL_VUELO_EN_PIXELES = 70;
const VUELTAS_DE_LA_MONEDA_EN_EL_AIRE = 2;
/** Regresar una moneda al monedero suena más bajito que ponerla en la charola. */
const VOLUMEN_AL_REGRESAR_UNA_MONEDA = 0.5;
/** Lo que se dice cuando una moneda haría pasarse del precio; se van turnando para no sonar repetido. */
const FRASES_DE_MONEDA_GRANDE = ['¡Uy, esa es muy grande! Prueba una más chiquita.', 'Esa se pasa. ¿Una más chica?'];

/** El dibujo del vendedor que cobra: el normal y el de hablar (por ejemplo `spr_axo` y `axo_habla`). */
export interface VendedorQueCobra {
  readonly reposo: string;
  readonly habla: string;
}

export interface PorCobrar {
  /** Cuántos pesos hay que juntar. */
  readonly precio: number;
  /** Clave del dibujo de lo que se compra, para que se vea qué se está pagando. */
  readonly compra: string;
  /** Quien cobra, junto a la charola. Si no viene, solo se ven la compra, la charola y el monedero. */
  readonly vendedor?: VendedorQueCobra;
  /** Las monedas del monedero. Si no sirven para juntar el precio justo, se usan las de por defecto. */
  readonly monedas?: readonly number[];
}

/**
 * Revisa las monedas que pide un puesto: valores que existen, no demasiadas, y que con ellas se pueda juntar
 * el precio exacto. Si algo no cumple, entrega las de por defecto, completadas si el precio es muy alto:
 * el dinero nunca debe faltar para pagar.
 */
export function leerMonedas(pedidas: unknown, precio: number): number[] {
  if (Array.isArray(pedidas)) {
    const sonMonedas = pedidas.every((valor) => typeof valor === 'number' && VALORES_DE_MONEDA.includes(valor));
    const caben = pedidas.length > 0 && pedidas.length <= MONEDAS_MAXIMAS_EN_EL_MONEDERO;
    // `every` acaba de comprobar que cada valor es un número.
    if (sonMonedas && caben && sePuedeJuntarJusto(pedidas as number[], precio)) return [...(pedidas as number[])];
  }
  const monedas = [...MONEDAS_POR_DEFECTO];
  // El tope solo protege de un precio absurdo que mande un nivel; los del juego no pasan de 35 pesos.
  while (!sePuedeJuntarJusto(monedas, precio) && monedas.length < MONEDAS_MAXIMAS_PARA_COMPLETAR) {
    monedas.unshift(MONEDA_PARA_COMPLETAR);
  }
  return monedas;
}

/** Si con algunas de estas monedas se junta exactamente el precio (cada una se usa una vez a lo más). */
function sePuedeJuntarJusto(monedas: readonly number[], precio: number): boolean {
  if (!Number.isInteger(precio) || precio < 0) return false;
  // Cuentas que ya se pueden juntar, empezando por no poner nada.
  let alcanzables = new Set<number>([0]);
  for (const moneda of monedas) {
    const conEsta = new Set(alcanzables);
    for (const cuenta of alcanzables) {
      if (cuenta + moneda <= precio) conEsta.add(cuenta + moneda);
    }
    alcanzables = conEsta;
  }
  return alcanzables.has(precio);
}

/**
 * La clave de la voz grabada de un vendedor: `spr_axo` → `vo_axo_<algo>`. Sin vendedor no hay clave y lo dice
 * el narrador.
 */
export function claveDeVoz(vendedor: VendedorQueCobra | undefined, algo: string): string | undefined {
  if (vendedor === undefined) return undefined;
  return `vo_${vendedor.reposo.replace(/^spr_/, '')}_${algo}`;
}

/** Las cuentas al pagar las va diciendo Pardi: quien juega es quien cuenta sus monedas. */
function claveDeLaCuenta(total: number): string {
  return `vo_pardi_cuenta_${total}`;
}

/**
 * Muestra la pantalla de pago dentro del área del marco. La promesa termina con `true` cuando ya se pagó,
 * o con `false` si el minijuego se cerró antes.
 */
export async function cobrar(marco: Marco, porCobrar: PorCobrar): Promise<boolean> {
  const { contexto, area } = marco;
  area.replaceChildren();
  // Entra con un fundido corto, para que el paso del puesto al pago no sea un salto.
  const pantalla = crear('div', 'mj-cobro mj-cobro-entra', area);

  // Arriba: lo que se compra y su precio.
  const etiqueta = crear('div', 'mj-cobro-etiqueta', pantalla);
  // La compra flota sobre su sombra, dentro de una «vitrina» que solo sirve para acomodar las dos.
  const vitrina = crear('div', 'mj-cobro-vitrina', etiqueta);
  crearImagen(contexto, porCobrar.compra, 'mj-cobro-compra', vitrina);
  const precio = crear('div', 'mj-precio', etiqueta);
  precio.textContent = `$${porCobrar.precio}`;

  // En medio: quien cobra, la charola donde caen las monedas y la cuenta que se lleva.
  const mostrador = crear('div', 'mj-cobro-mostrador', pantalla);
  let vendedor: Personaje | undefined;
  if (porCobrar.vendedor !== undefined) {
    vendedor = crearPersonaje(contexto, { reposo: porCobrar.vendedor.reposo, gesto: porCobrar.vendedor.habla }, 'mj-cobro-vendedor', mostrador);
  }
  const charola = crear('div', 'mj-charola', mostrador);
  charola.setAttribute('role', 'group');
  charola.setAttribute('aria-label', 'La charola');
  const monedasEnLaCharola = crear('div', 'mj-charola-monedas', charola);
  const cuenta = crear('div', 'mj-cuenta', charola);
  cuenta.textContent = '$0';

  // Abajo: el monedero, con un hueco para cada moneda.
  const monedero = crear('div', 'mj-monedero', pantalla);
  monedero.setAttribute('role', 'group');
  monedero.setAttribute('aria-label', 'Tu monedero');

  let total = 0;
  let yaSePago = false;
  // Las frases de «te pasas» empiezan en una al azar y luego se turnan.
  let fraseDeMonedaGrande = Math.floor(contexto.azar() * FRASES_DE_MONEDA_GRANDE.length);
  // Quien cobra es quien dice el precio: habla justo lo que dura la frase.
  const indicacion = marco.indicar(`Son ${numeroEnEspanol(porCobrar.precio)} pesos. Toca tus monedas para pagar.`, [porCobrar.compra, 'item_moneda10'], {
    clave: claveDeVoz(porCobrar.vendedor, `son_${porCobrar.precio}_pesos`),
  });
  if (vendedor !== undefined) void vendedor.hablarMientras(indicacion);

  return new Promise<boolean>((terminar) => {
    marco.senal.addEventListener('abort', () => terminar(false), { once: true });

    for (const valor of leerMonedas(porCobrar.monedas, porCobrar.precio)) {
      const hueco = crear('div', 'mj-moneda-hueco', monedero);
      const moneda = crear('button', 'mj-moneda', hueco);
      moneda.type = 'button';
      const nombreEnElMonedero = `Moneda de ${numeroEnEspanol(valor)}`;
      const nombreEnLaCharola = `Quitar la moneda de ${numeroEnEspanol(valor)}`;
      moneda.setAttribute('aria-label', nombreEnElMonedero);
      moneda.classList.add(claseDelCantoDeLaMoneda(valor));
      const dibujo = crearImagen(contexto, `item_moneda${valor}`, 'mj-moneda-dibujo', moneda);

      /** Pasa la moneda a otro lugar y la hace llegar volando desde donde estaba. */
      const mudarMoneda = (lugarNuevo: HTMLElement): void => {
        const salida = dibujo.getBoundingClientRect();
        // Al mover un botón de lugar el navegador le quita el foco; quien juega con teclado lo perdería en cada moneda.
        const teniaElFoco = document.activeElement === moneda;
        const vaALaCharola = lugarNuevo === monedasEnLaCharola;
        lugarNuevo.append(moneda);
        moneda.setAttribute('aria-label', vaALaCharola ? nombreEnLaCharola : nombreEnElMonedero);
        if (teniaElFoco) enfocarDespuesDeMudar(moneda, hueco, vaALaCharola);
        void volarDandoVueltas(
          {
            dibujo,
            salida,
            capa: pantalla,
            clase: 'mj-moneda-en-el-aire',
            alturaDelArcoEnPixeles: ALTURA_DEL_VUELO_EN_PIXELES,
            vueltas: VUELTAS_DE_LA_MONEDA_EN_EL_AIRE,
            duracionEnMilisegundos: DURACION_DEL_VUELO_EN_MILISEGUNDOS,
          },
          marco.senal,
        );
      };

      moneda.addEventListener(
        'click',
        () => {
          // Ya pagado, ninguna moneda se mueve (con el teclado también se podría tocar una).
          if (yaSePago) return;
          const estaEnLaCharola = moneda.parentElement === monedasEnLaCharola;
          if (estaEnLaCharola) {
            // Tocar una moneda de la charola la regresa a su hueco del monedero.
            total -= valor;
            mudarMoneda(hueco);
            // Regresar una moneda suena bajito y un escalón abajo: deshacer no es un error.
            marco.sonar('sfx_moneda', { tono: tonoDeLaRacha(monedasEnLaCharola.childElementCount - 1), volumen: VOLUMEN_AL_REGRESAR_UNA_MONEDA });
          } else if (total + valor > porCobrar.precio) {
            animar(moneda, 'mj-no-cabe');
            void marco.decir(FRASES_DE_MONEDA_GRANDE[fraseDeMonedaGrande] ?? '', 'es', claveDeVoz(porCobrar.vendedor, `moneda_grande_${fraseDeMonedaGrande + 1}`));
            fraseDeMonedaGrande = (fraseDeMonedaGrande + 1) % FRASES_DE_MONEDA_GRANDE.length;
            return;
          } else {
            total += valor;
            mudarMoneda(monedasEnLaCharola);
            // Cada moneda que se suma suena una nota más arriba: se oye cómo se va juntando el precio.
            marco.sonar('sfx_moneda', { tono: tonoDeLaRacha(monedasEnLaCharola.childElementCount - 1) });
          }
          cuenta.textContent = `$${total}`;
          animar(cuenta, 'mj-brinco');
          if (total === porCobrar.precio) {
            void celebrarElPago();
          } else if (total > 0) {
            void marco.decir(numeroEnEspanol(total), 'es', claveDeLaCuenta(total));
          }
        },
        { signal: marco.senal },
      );
    }

    /**
     * Al poner una moneda en la charola, el foco pasa a la siguiente que siga en el monedero (dando la vuelta al
     * llegar al final); si ya no queda ninguna, se queda en la que se movió. Al regresarla, se queda con ella.
     */
    function enfocarDespuesDeMudar(moneda: HTMLButtonElement, suHueco: Element, fueALaCharola: boolean): void {
      const huecos = [...monedero.children];
      const desde = huecos.indexOf(suHueco);
      const enOrden = [...huecos.slice(desde + 1), ...huecos.slice(0, desde)];
      const siguiente = fueALaCharola ? enOrden.map((hueco) => hueco.querySelector<HTMLButtonElement>('.mj-moneda')).find((otra) => otra !== null) : null;
      (siguiente ?? moneda).focus({ preventScroll: true });
    }

    async function celebrarElPago(): Promise<void> {
      yaSePago = true;
      pantalla.classList.add('mj-cobro-pagado');
      marco.sonar('sfx_bien');
      if (vendedor !== undefined) animar(vendedor.elemento, 'mj-brinco');
      // El primo repite el total en inglés: así se oye el número en los dos idiomas.
      await marco.decirEnDosIdiomas(conMayusculaInicial(`${numeroEnEspanol(total)} pesos. ¡Justo!`), `${numeroEnIngles(total)}!`, {
        claveEs: claveDeVoz(porCobrar.vendedor, `justo_${total}`),
        claveEn: `vo_bobby_${numeroEnIngles(total).replace(/[^a-z]+/g, '_')}`,
      });
      if (vendedor !== undefined && porCobrar.vendedor !== undefined && !marco.senal.aborted) {
        await vendedor.hablarMientras(marco.decir('¡Gracias!', 'es', claveDeVoz(porCobrar.vendedor, 'gracias')));
      }
      await esperar(PAUSA_AL_PAGAR_EN_MILISEGUNDOS, marco.senal);
      terminar(!marco.senal.aborted);
    }
  });
}

/**
 * La clase que pinta el canto de una moneda (minijuegos.css): dorado si es dorada por fuera, plateado si no.
 * También la usa la charola del cambio de la verdulería, para que las monedas se vean igual en todos lados.
 */
export function claseDelCantoDeLaMoneda(valor: number): string {
  if (valor >= VALOR_MINIMO_DE_UNA_MONEDA_DORADA) return 'mj-moneda-dorada';
  return 'mj-moneda-plateada';
}
