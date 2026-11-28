// La charola donde Doña Tepo pone el cambio. Cada moneda es un botón: al tocarla se suma a la cuenta
// y la voz dice cuánto va («diez… quince»). Un letrero enseña la cuenta con números.
//
// La charola no se ve hasta que se paga (sería un cambio de algo que todavía no se compra). Las monedas que
// faltan por contar laten despacito: así se sabe, sin leer, que hay que tocarlas. Cuando ya se contaron todas,
// `alContarTodas` avisa para que aparezcan las dos respuestas.

import { claseDelCantoDeLaMoneda } from '../comun/cobro.ts';
import type { Marco } from '../comun/marco.ts';
import { numeroEnEspanol } from '../comun/numeros.ts';
import { animar, crear, crearImagen, esperar } from '../comun/piezas.ts';
import { tonoDeLaRacha } from '../comun/sonidos.ts';
import { crearAviso } from './aviso.ts';
import { claveDelDibujoDeLaPieza, esBillete } from './piezas-del-cambio.ts';
import type { VozEnDosIdiomas } from './voz-en-dos-idiomas.ts';

/** Al contar sola, el tiempo entre una moneda y la siguiente (alcanza para oír el número). */
const PAUSA_ENTRE_PIEZAS_AL_CONTAR_EN_MILISEGUNDOS = 1100;
const CLASE_CONTADA = 'verduleria-pieza-contada';
/** La pieza que espera que la cuenten late (verduleria.css). */
const CLASE_POR_CONTAR = 'verduleria-latir';

interface PiezaEnLaCharola {
  readonly valor: number;
  readonly boton: HTMLButtonElement;
}

export interface Charola {
  /** Enseña la charola, que llega con suavidad. Antes de pagar está escondida. */
  mostrar(): void;
  /** Doña Tepo pone una moneda o billete de ese valor. */
  ponerPieza(valor: number): void;
  /**
   * Termina cuando el jugador ya contó, tocándolas, todas las piezas que hay ahorita en la charola
   * (o cuando el motor cierra el minijuego). Desde ese momento las piezas dejan de latir.
   */
  alContarTodas(): Promise<void>;
  /** Llama a `oyente` cada vez que el jugador toca una pieza (sirve para saber que no se ha ido), hasta que `senal` se dispare. */
  alTocar(oyente: () => void, senal: AbortSignal): void;
  /** Cuenta todo desde cero, moneda por moneda y en voz alta. Mientras cuenta, los toques no hacen nada. */
  contarTodoEnVozAlta(): Promise<void>;
  /** Se pinta de «ya está completo» y deja de responder a los toques. */
  marcarComoCompleta(): void;
}

export function crearCharola(marco: Marco, voz: VozEnDosIdiomas, padre: HTMLElement): Charola {
  const elemento = crear('div', 'verduleria-charola verduleria-charola-oculta', padre);
  const lugarDeLasPiezas = crear('div', 'verduleria-charola-piezas', elemento);
  const letrero = crear('div', 'verduleria-charola-cuenta', elemento);
  letrero.textContent = '$0';

  const piezas: PiezaEnLaCharola[] = [];
  const oyentesDeToques = new Set<() => void>();
  let totalContado = 0;
  let respondeALosToques = true;
  let yaSeContaronTodas = false;
  let avisoDeContarTodas = crearAviso<void>(marco.senal, undefined);

  function empezarLaCuentaDeNuevo(): void {
    totalContado = 0;
    for (const pieza of piezas) {
      pieza.boton.classList.remove(CLASE_CONTADA);
      pieza.boton.classList.toggle(CLASE_POR_CONTAR, !yaSeContaronTodas);
    }
  }

  /** Suma una pieza a la cuenta y dice cuánto va. Si ya estaba contada, la cuenta empieza otra vez con ella. */
  function contar(pieza: PiezaEnLaCharola): void {
    if (pieza.boton.classList.contains(CLASE_CONTADA)) {
      empezarLaCuentaDeNuevo();
    }
    pieza.boton.classList.add(CLASE_CONTADA);
    pieza.boton.classList.remove(CLASE_POR_CONTAR);
    totalContado += pieza.valor;
    letrero.textContent = `$${totalContado}`;
    animar(letrero, 'mj-brinco');
    // Cada moneda contada suena una nota más arriba, como la cuenta que va subiendo.
    const contadas = piezas.filter((otra) => otra.boton.classList.contains(CLASE_CONTADA)).length;
    marco.sonar('sfx_moneda', { tono: tonoDeLaRacha(contadas - 1) });
    // Cuenta Pardi: quien juega es quien cuenta su cambio.
    voz.decir(numeroEnEspanol(totalContado), `vo_pardi_cuenta_${totalContado}`);
    revisarSiYaSeContaronTodas();
  }

  function revisarSiYaSeContaronTodas(): void {
    if (yaSeContaronTodas) return;
    const todasContadas = piezas.every((pieza) => pieza.boton.classList.contains(CLASE_CONTADA));
    if (!todasContadas) return;
    yaSeContaronTodas = true;
    avisoDeContarTodas.avisar();
  }

  return {
    mostrar() {
      elemento.classList.remove('verduleria-charola-oculta');
      elemento.classList.add('verduleria-llega');
    },
    ponerPieza(valor) {
      const boton = crear('button', `verduleria-pieza verduleria-llega ${CLASE_POR_CONTAR}`, lugarDeLasPiezas);
      boton.type = 'button';
      boton.setAttribute('aria-label', `Contar ${numeroEnEspanol(valor)} pesos`);
      // Los billetes no tienen canto; cada moneda, el de su color por fuera.
      boton.classList.add(esBillete(valor) ? 'verduleria-pieza-billete' : claseDelCantoDeLaMoneda(valor));
      crearImagen(marco.contexto, claveDelDibujoDeLaPieza(valor), 'verduleria-pieza-dibujo', boton);

      const pieza: PiezaEnLaCharola = { valor, boton };
      piezas.push(pieza);
      // Una pieza nueva todavía no se ha contado: hay que volver a esperar a que la cuenten.
      if (yaSeContaronTodas) {
        yaSeContaronTodas = false;
        avisoDeContarTodas = crearAviso<void>(marco.senal, undefined);
      }
      boton.addEventListener(
        'click',
        () => {
          if (!respondeALosToques) return;
          contar(pieza);
          for (const oyente of oyentesDeToques) oyente();
        },
        { signal: marco.senal },
      );
    },
    alContarTodas() {
      // Sin piezas no hay nada que contar (pasa si todo el cambio era una sola moneda: la que falta).
      if (piezas.length === 0) return Promise.resolve();
      return avisoDeContarTodas.promesa;
    },
    alTocar(oyente, senal) {
      if (senal.aborted) return;
      oyentesDeToques.add(oyente);
      senal.addEventListener('abort', () => oyentesDeToques.delete(oyente), { once: true });
    },
    async contarTodoEnVozAlta() {
      respondeALosToques = false;
      yaSeContaronTodas = true;
      empezarLaCuentaDeNuevo();
      for (const pieza of piezas) {
        if (marco.senal.aborted) return;
        contar(pieza);
        await esperar(PAUSA_ENTRE_PIEZAS_AL_CONTAR_EN_MILISEGUNDOS, marco.senal);
      }
    },
    marcarComoCompleta() {
      respondeALosToques = false;
      elemento.classList.add('verduleria-charola-completa');
      animar(elemento, 'mj-brinco');
    },
  };
}
