// Los festejos del tablero: lo que se mueve cuando cambia algo del mandado.
//   - Se pagó: unas monedas salen volando del monedero hacia el puesto y el número baja contando.
//   - Se consiguió algo: su dibujo en la lista crece, brilla y le sale su palomita.
//   - Se ganaron estrellas: vuelan desde el centro (donde estaba la tarjeta del minijuego) hasta el contador,
//     y cada una que llega suma uno.
// Cada festejo dura menos de un segundo y medio, y van en fila (`ColaDeFestejos`): nunca se enciman.
// Con «menos movimiento» en el sistema no vuela nada: el número cambia con un brinquito.

import { crear, crearDibujoDeCosa, prefiereMenosMovimiento, reiniciarAnimacion } from './elementos.ts';
import { tocarSonido } from './sonido.ts';

/** Un festejo en la fila: lo que hace al empezar y cuánto hay que esperar antes del siguiente. */
export interface Festejo {
  readonly duracionEnMilisegundos: number;
  hacer(): void;
}

/** La fila de festejos. Solo avanza mientras `puedeSeguir()` diga que el tablero se ve completo. */
export interface ColaDeFestejos {
  /** Lo pone al final de la fila; empieza cuando se llame a `continuar`. */
  agregar(festejo: Festejo): void;
  /** Sigue con la fila (si estaba detenida), después de `retrasoEnMilisegundos`. */
  continuar(retrasoEnMilisegundos: number): void;
  /** Hace de golpe, sin esperas, lo que quedaba: deja todo pintado como debe. */
  terminarDeGolpe(): void;
  destruir(): void;
}

/** Hasta dónde vuelan las monedas pagadas: más o menos donde queda el puesto, abajo del centro. */
const DESTINO_DE_LAS_MONEDAS = { x: 0.5, y: 0.55 };
/** De dónde salen las estrellas: el centro, donde el minijuego enseñó su tarjeta de estrellas. */
const ORIGEN_DE_LAS_ESTRELLAS = { x: 0.5, y: 0.5 };
const MONEDAS_QUE_VUELAN = 3;
const PAUSA_ENTRE_MONEDAS_EN_MILISEGUNDOS = 110;
const VUELO_DE_UNA_MONEDA_EN_MILISEGUNDOS = 650;
const DURACION_DEL_PAGO_EN_MILISEGUNDOS = 1100;
const PASOS_DE_LA_CUENTA = 8;
const DURACION_DE_LA_CUENTA_EN_MILISEGUNDOS = 560;
const DURACION_DE_UNA_COMPRA_EN_MILISEGUNDOS = 900;
/** Con muchas estrellas solo vuelan unas cuantas; el número dice el total. */
const MAXIMO_DE_ESTRELLAS_QUE_VUELAN = 5;
const PAUSA_ENTRE_ESTRELLAS_EN_MILISEGUNDOS = 150;
const VUELO_DE_UNA_ESTRELLA_EN_MILISEGUNDOS = 620;
const MARGEN_TRAS_LAS_ESTRELLAS_EN_MILISEGUNDOS = 250;
const DURACION_DEL_BRINCO_EN_MILISEGUNDOS = 450;
const VOLUMEN_DE_LAS_MONEDAS = 0.55;
const VOLUMEN_DE_CADA_ESTRELLA = 0.4;
/** Qué tan alto sube el arco del vuelo, en proporción a la distancia. */
const ALTURA_DEL_ARCO = 0.35;
/** Lo más alto que sube el arco: el tablero está arriba y, sin tope, monedas y estrellas se salían de la pantalla. */
const TECHO_DEL_ARCO_EN_PIXELES = 36;

export function crearColaDeFestejos(puedeSeguir: () => boolean): ColaDeFestejos {
  const pendientes: Festejo[] = [];
  let temporizador: ReturnType<typeof setTimeout> | undefined;

  const avanzar = (): void => {
    temporizador = undefined;
    if (!puedeSeguir()) return;
    const festejo = pendientes.shift();
    if (festejo === undefined) return;
    festejo.hacer();
    temporizador = setTimeout(avanzar, festejo.duracionEnMilisegundos);
  };

  return {
    agregar(festejo) {
      pendientes.push(festejo);
    },
    continuar(retrasoEnMilisegundos) {
      if (temporizador !== undefined || pendientes.length === 0) return;
      temporizador = setTimeout(avanzar, retrasoEnMilisegundos);
    },
    terminarDeGolpe() {
      clearTimeout(temporizador);
      temporizador = undefined;
      for (const festejo of pendientes.splice(0)) {
        festejo.hacer();
      }
    },
    destruir() {
      clearTimeout(temporizador);
      pendientes.length = 0;
    },
  };
}

/** Lo que necesita el festejo del pago. */
export interface DatosDelPago {
  readonly monedero: HTMLElement;
  readonly numero: HTMLElement;
  readonly antes: number;
  readonly ahora: number;
  /** Si el dinero salió en una compra (un minijuego): entonces las monedas vuelan hacia el puesto. */
  readonly fueUnaCompra: boolean;
}

export function festejoDelPago(datos: DatosDelPago): Festejo {
  return {
    duracionEnMilisegundos: DURACION_DEL_PAGO_EN_MILISEGUNDOS,
    hacer() {
      reiniciarAnimacion(datos.monedero, 'hud-brinco');
      contarHasta(datos.numero, datos.antes, datos.ahora);
      const gastado = datos.antes - datos.ahora;
      if (gastado <= 0) return;
      tocarSonido('sfx_moneda', VOLUMEN_DE_LAS_MONEDAS);
      ponerEtiquetaFlotante(datos.monedero, `−$${gastado}`, 'hud-menos');
      if (!datos.fueUnaCompra || prefiereMenosMovimiento()) return;
      const origen = centroDe(datos.monedero);
      const destino = puntoDeLaPantalla(DESTINO_DE_LAS_MONEDAS);
      for (let cual = 0; cual < MONEDAS_QUE_VUELAN; cual++) {
        hacerVolar('item_moneda10', origen, destino, {
          retrasoEnMilisegundos: cual * PAUSA_ENTRE_MONEDAS_EN_MILISEGUNDOS,
          duracionEnMilisegundos: VUELO_DE_UNA_MONEDA_EN_MILISEGUNDOS,
          desvanecerAlFinal: true,
        });
      }
    },
  };
}

/** Lo recién conseguido en la lista: `pintar` pone las palomitas y `festejar` hace el brinco. */
export function festejoDeLaCompra(pintar: () => void, festejar: () => void): Festejo {
  return {
    duracionEnMilisegundos: DURACION_DE_UNA_COMPRA_EN_MILISEGUNDOS,
    hacer() {
      pintar();
      festejar();
      tocarSonido('sfx_pop');
    },
  };
}

/** Lo que necesita el festejo de las estrellas. */
export interface DatosDeLasEstrellas {
  readonly estrellero: HTMLElement;
  readonly numero: HTMLElement;
  readonly antes: number;
  readonly ahora: number;
  /** Si las dio un minijuego: entonces vuelan desde el centro, donde estaba su tarjeta. */
  readonly vienenDeUnMinijuego: boolean;
}

export function festejoDeLasEstrellas(datos: DatosDeLasEstrellas): Festejo {
  const ganadas = datos.ahora - datos.antes;
  const quePuedenVolar = datos.vienenDeUnMinijuego && !prefiereMenosMovimiento();
  const queVuelan = quePuedenVolar ? Math.min(ganadas, MAXIMO_DE_ESTRELLAS_QUE_VUELAN) : 0;
  const duracion =
    queVuelan > 0
      ? (queVuelan - 1) * PAUSA_ENTRE_ESTRELLAS_EN_MILISEGUNDOS +
        VUELO_DE_UNA_ESTRELLA_EN_MILISEGUNDOS +
        MARGEN_TRAS_LAS_ESTRELLAS_EN_MILISEGUNDOS
      : DURACION_DEL_BRINCO_EN_MILISEGUNDOS;

  return {
    duracionEnMilisegundos: duracion,
    hacer() {
      if (queVuelan === 0) {
        datos.numero.textContent = String(datos.ahora);
        reiniciarAnimacion(datos.estrellero, 'hud-brinco');
        ponerEtiquetaFlotante(datos.estrellero, `+${ganadas}`, 'hud-mas');
        tocarSonido('sfx_estrella');
        return;
      }
      const origen = puntoDeLaPantalla(ORIGEN_DE_LAS_ESTRELLAS);
      const destino = centroDe(datos.estrellero);
      for (let cual = 0; cual < queVuelan; cual++) {
        const esLaUltima = cual === queVuelan - 1;
        // Cada estrella que llega suma; la última deja el total (pudieron ganarse más de las que vuelan).
        const alLlegar = (): void => {
          datos.numero.textContent = String(esLaUltima ? datos.ahora : datos.antes + cual + 1);
          reiniciarAnimacion(datos.estrellero, 'hud-brinco');
          tocarSonido('sfx_estrella', VOLUMEN_DE_CADA_ESTRELLA);
          if (esLaUltima) ponerEtiquetaFlotante(datos.estrellero, `+${ganadas}`, 'hud-mas');
        };
        hacerVolar('item_estrella', origen, destino, {
          retrasoEnMilisegundos: cual * PAUSA_ENTRE_ESTRELLAS_EN_MILISEGUNDOS,
          duracionEnMilisegundos: VUELO_DE_UNA_ESTRELLA_EN_MILISEGUNDOS,
          desvanecerAlFinal: false,
          alLlegar,
        });
      }
    },
  };
}

/** El cuaderno da un brinquito: llegó una palabra nueva. */
export function festejoDelCuaderno(brincar: () => void): Festejo {
  return { duracionEnMilisegundos: DURACION_DEL_BRINCO_EN_MILISEGUNDOS, hacer: brincar };
}

interface Punto {
  readonly x: number;
  readonly y: number;
}

interface OpcionesDeVuelo {
  readonly retrasoEnMilisegundos: number;
  readonly duracionEnMilisegundos: number;
  /** Las monedas se desvanecen al llegar al puesto; las estrellas se meten al contador. */
  readonly desvanecerAlFinal: boolean;
  readonly alLlegar?: () => void;
}

/** Un dibujo que vuela en arco de `origen` a `destino` (en pixeles de la pantalla) y luego se quita. */
function hacerVolar(clave: string, origen: Punto, destino: Punto, opciones: OpcionesDeVuelo): void {
  const dibujo = crearDibujoDeCosa(clave, 'hud-vuelo', document.body);
  const distancia = Math.hypot(destino.x - origen.x, destino.y - origen.y);
  const mitad = {
    x: (origen.x + destino.x) / 2,
    y: Math.max(TECHO_DEL_ARCO_EN_PIXELES, Math.min(origen.y, destino.y) - distancia * ALTURA_DEL_ARCO),
  };
  const opacidadFinal = opciones.desvanecerAlFinal ? 0 : 1;
  const escalaFinal = opciones.desvanecerAlFinal ? 0.7 : 0.55;
  const vuelo = dibujo.animate(
    [
      { transform: `translate(${origen.x}px, ${origen.y}px) scale(0.4) rotate(0deg)`, opacity: 0 },
      { transform: `translate(${origen.x}px, ${origen.y}px) scale(1.1) rotate(0deg)`, opacity: 1, offset: 0.12 },
      { transform: `translate(${mitad.x}px, ${mitad.y}px) scale(1.25) rotate(200deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${destino.x}px, ${destino.y}px) scale(${escalaFinal}) rotate(360deg)`, opacity: opacidadFinal },
    ],
    {
      duration: opciones.duracionEnMilisegundos,
      delay: opciones.retrasoEnMilisegundos,
      easing: 'cubic-bezier(0.45, 0, 0.55, 1)',
      fill: 'both',
    },
  );
  vuelo.finished
    .then(() => opciones.alLlegar?.())
    // Si se cancela (la página se cierra), no hay nada que hacer.
    .catch(() => {})
    .finally(() => dibujo.remove());
}

/** El número va de `desde` a `hasta` en unos cuantos pasos, como una cuenta rápida. */
function contarHasta(numero: HTMLElement, desde: number, hasta: number): void {
  const pausa = DURACION_DE_LA_CUENTA_EN_MILISEGUNDOS / PASOS_DE_LA_CUENTA;
  for (let paso = 1; paso <= PASOS_DE_LA_CUENTA; paso++) {
    const valor = Math.round(desde + ((hasta - desde) * paso) / PASOS_DE_LA_CUENTA);
    setTimeout(() => (numero.textContent = `$${valor}`), paso * pausa);
  }
}

/** El «+2» o el «−$35» que flota sobre una pastilla y se va. */
function ponerEtiquetaFlotante(pastilla: HTMLElement, texto: string, clase: string): void {
  const etiqueta = crear('span', clase, pastilla);
  etiqueta.textContent = texto;
  etiqueta.addEventListener('animationend', () => etiqueta.remove(), { once: true });
}

function centroDe(elemento: HTMLElement): Punto {
  const caja = elemento.getBoundingClientRect();
  return { x: caja.left + caja.width / 2, y: caja.top + caja.height / 2 };
}

function puntoDeLaPantalla(proporcion: Punto): Punto {
  return { x: innerWidth * proporcion.x, y: innerHeight * proporcion.y };
}
