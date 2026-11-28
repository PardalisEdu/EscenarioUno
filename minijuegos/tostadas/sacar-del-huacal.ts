// Segunda parte de «Tostadas», si la bolsa elegida está en el huacal: sacarla de entre las otras, jalándola
// para arriba despacito.
//
// Se arrastra la bolsa hacia arriba con el dedo (o se sube de a poquito con la flecha arriba o la barra
// espaciadora). Las bolsas de junto tiemblan más mientras más rápido se jala: esa es la pista de que va muy
// rápido, sin barras ni letreros. Si se jala demasiado rápido, roza con las otras y una tostada truena
// (crujidos.ts). Ya afuera, la bolsa brinca sola a la bolsa del mandado.

import { Vector3 } from 'three';
import { brincarHasta, brinquito } from '../comun/escena3d/movimientos.ts';
import type { Marco } from '../comun/marco.ts';
import { crear } from '../comun/piezas.ts';
import { ALTO_DE_LA_BOLSA, CENTRO_DEL_CUERPO } from './bolsa-de-tostadas.ts';
import { crearCrujidos } from './crujidos.ts';
import type { Crujidos } from './crujidos.ts';
import { LUGAR_DE_LA_BOLSA_DEL_MANDADO } from './puesto.ts';
import type { BolsaEnElPuesto, Puesto } from './puesto.ts';

/** Cuánto hay que subirla para que salga de entre las otras (en unidades del mundo). */
const SUBIDA_PARA_SALIR = 1.3;
/** La rapidez con la que roza y truena, en unidades del mundo por segundo. Generosa a propósito. */
const RAPIDEZ_QUE_TRUENA = 1.6;
/** Desde esta parte de esa rapidez se avisa «despacito». */
const PARTE_DE_LA_RAPIDEZ_PARA_AVISAR = 0.6;
/** Cuánto pesa cada movimiento nuevo en la rapidez medida: un brinquito del dedo no basta para tronar. */
const PESO_DEL_MOVIMIENTO_NUEVO = 0.3;
/** Dos movimientos casi juntos se miden como si los separara este tiempo, para no dividir entre casi cero. */
const SEGUNDOS_MINIMOS_ENTRE_MOVIMIENTOS = 0.008;
/** Cuánto queda de la rapidez medida en cada segundo con el dedo quieto. */
const LO_QUE_QUEDA_POR_SEGUNDO_EN_REPOSO = 0.02;
/** Cuánto sube cada toque de tecla: poquito, así con el teclado nunca truena. */
const SUBIDA_POR_TECLA = 0.09;
/** Por su `code`: la flecha de arriba y W (como al caminar en el mercado), y la barra espaciadora. */
const TECLAS_QUE_SUBEN = ['ArrowUp', 'KeyW', 'Space'];
/** Lo más que se ladean las bolsas de junto (en radianes) cuando se jala al límite, y qué tan rápido tiemblan. */
const TEMBLOR_MAXIMO = 0.14;
const RAPIDEZ_DEL_TEMBLOR = 38;
const PASO_MAXIMO_EN_SEGUNDOS = 0.05;
const DURACION_DEL_BRINCO_A_LA_BOLSA_EN_MILISEGUNDOS = 850;
const ALTURA_DEL_BRINCO_A_LA_BOLSA = 1.4;
const ESPACIO_SOBRE_LA_MESA = 0.08;

/** Devuelve cuántas tostadas se cuartearon al sacarla. */
export function sacarDelHuacal(marco: Marco, puesto: Puesto, elegida: BolsaEnElPuesto): Promise<number> {
  const crujidos = crearCrujidos(marco, elegida.bolsa, puesto.hablarConDonArmando);
  const vecinas = puesto.bolsas.filter((otra) => otra !== elegida && otra.lugar === 'huacal');
  const flecha = crearFlecha(puesto, elegida);
  marco.indicar('Está apretadita. ¡Jálala para arriba, despacito!', ['item_bolsa'], { clave: 'vo_armando_jalala' });

  const fin = new AbortController();
  const senal = AbortSignal.any([marco.senal, fin.signal]);
  let subida = 0;
  let rapidez = 0;
  /** Dónde estaba el dedo al empezar a jalar y cuánto se había subido entonces; sin dedo, `undefined`. */
  let agarre: { readonly yDelDedo: number; readonly subida: number } | undefined;
  /**
   * Cuándo se movió el dedo la última vez. Se usa la hora que trae cada movimiento (cuándo se movió de verdad) y no
   * la hora en que el juego lo atiende: si la página va lenta, el navegador entrega varios movimientos juntos, y
   * con la hora de atenderlos un jalón rápido parecería lento.
   */
  let momentoDelUltimoMovimiento = performance.now();

  /** `momento` es cuándo pasó el movimiento; `medirRapidez` es falso con el teclado, que sube de a poquito. */
  const subirA = (nuevaSubida: number, momento: number, medirRapidez: boolean): void => {
    const limitada = Math.max(0, Math.min(SUBIDA_PARA_SALIR, nuevaSubida));
    const segundos = Math.max(SEGUNDOS_MINIMOS_ENTRE_MOVIMIENTOS, (momento - momentoDelUltimoMovimiento) / 1000);
    if (medirRapidez) {
      const rapidezDeEsteMovimiento = Math.abs(limitada - subida) / segundos;
      rapidez += (rapidezDeEsteMovimiento - rapidez) * PESO_DEL_MOVIMIENTO_NUEVO;
    }
    momentoDelUltimoMovimiento = momento;
    subida = limitada;
    elegida.bolsa.figura.position.y = elegida.aro.y + subida;
  };

  elegida.boton.addEventListener(
    'pointerdown',
    (evento) => {
      agarre = { yDelDedo: evento.clientY, subida };
      momentoDelUltimoMovimiento = evento.timeStamp;
      elegida.boton.setPointerCapture(evento.pointerId);
    },
    { signal: senal },
  );
  elegida.boton.addEventListener(
    'pointermove',
    (evento) => {
      if (agarre === undefined) return;
      const unidadesPorPixel = 1 / puesto.escena3d.tamanoEnElLienzo(elegida.aro, 1);
      subirA(agarre.subida + (agarre.yDelDedo - evento.clientY) * unidadesPorPixel, evento.timeStamp, true);
    },
    { signal: senal },
  );
  for (const evento of ['pointerup', 'pointercancel']) {
    elegida.boton.addEventListener(evento, () => (agarre = undefined), { signal: senal });
  }
  document.addEventListener(
    'keydown',
    (evento) => {
      if (!TECLAS_QUE_SUBEN.includes(evento.code)) return;
      // Con el foco en otro botón (la ✕, «repetir»), la tecla es para ese botón: así se puede salir con teclado.
      if (evento.target instanceof HTMLButtonElement && evento.target !== elegida.boton) return;
      evento.preventDefault(); // para que la barra espaciadora no vuelva a «tocar» el botón enfocado
      subirA(subida + SUBIDA_POR_TECLA, evento.timeStamp, false);
    },
    { signal: senal },
  );

  return new Promise((terminar) => {
    marco.senal.addEventListener('abort', () => terminar(crujidos.cuantos()), { once: true });
    const dejarDeMover = puesto.escena3d.enCadaCuadro((momento) => {
      if (senal.aborted) return;
      const paso = Math.min(momento.segundosDesdeElCuadroAnterior, PASO_MAXIMO_EN_SEGUNDOS);
      // Con el dedo quieto, la rapidez medida se va apagando sola.
      rapidez *= LO_QUE_QUEDA_POR_SEGUNDO_EN_REPOSO ** paso;
      temblar(vecinas, elegida, rapidez / RAPIDEZ_QUE_TRUENA, momento.segundos);
      revisarRapidez(rapidez, crujidos);
      flecha.style.opacity = subida > 0 ? '0' : '1';
      if (subida < SUBIDA_PARA_SALIR) return;

      dejarDeMover();
      fin.abort();
      temblar(vecinas, elegida, 0, 0);
      flecha.remove();
      void llevarALaBolsaDelMandado(marco, puesto, elegida).then(() => terminar(crujidos.cuantos()));
    });
  });
}

/** Las bolsas de junto (y tantito la elegida) tiemblan más mientras más cerca está la rapidez del límite. */
function temblar(vecinas: readonly BolsaEnElPuesto[], elegida: BolsaEnElPuesto, parteDelLimite: number, segundos: number): void {
  const fuerza = Math.min(1, parteDelLimite) * TEMBLOR_MAXIMO;
  vecinas.forEach((vecina, indice) => {
    vecina.bolsa.figura.rotation.z = fuerza * Math.sin(segundos * RAPIDEZ_DEL_TEMBLOR + indice * 2);
  });
  elegida.bolsa.figura.rotation.z = (fuerza / 3) * Math.sin(segundos * RAPIDEZ_DEL_TEMBLOR * 1.3);
}

function revisarRapidez(rapidez: number, crujidos: Crujidos): void {
  if (rapidez > RAPIDEZ_QUE_TRUENA) {
    crujidos.crujir();
    return;
  }
  if (rapidez > RAPIDEZ_QUE_TRUENA * PARTE_DE_LA_RAPIDEZ_PARA_AVISAR) crujidos.avisar();
}

/** Ya libre, la bolsa brinca a la bolsa del mandado. */
async function llevarALaBolsaDelMandado(marco: Marco, puesto: Puesto, elegida: BolsaEnElPuesto): Promise<void> {
  marco.sonar('sfx_pop');
  void marco.decir('¡Ya salió!', 'es', 'vo_armando_ya_salio');
  const hasta = LUGAR_DE_LA_BOLSA_DEL_MANDADO.clone();
  hasta.y += ESPACIO_SOBRE_LA_MESA + ALTO_DE_LA_BOLSA;
  await brincarHasta(
    elegida.bolsa.figura,
    { hasta, altura: ALTURA_DEL_BRINCO_A_LA_BOLSA, vueltas: 0, tamanoAlLlegar: 1, duracionEnMilisegundos: DURACION_DEL_BRINCO_A_LA_BOLSA_EN_MILISEGUNDOS },
    marco,
  );
  void brinquito(puesto.bolsaDelMandado, marco);
  marco.sonar('sfx_bien');
}

/** Una flecha que late arriba de la bolsa elegida: «jala para arriba». Se esconde en cuanto la bolsa empieza a subir. */
function crearFlecha(puesto: Puesto, elegida: BolsaEnElPuesto): HTMLElement {
  const flecha = crear('div', 'tostadas-flecha', puesto.capa);
  flecha.innerHTML = DIBUJO_DE_LA_FLECHA; // es un texto fijo de este archivo, no viene de afuera
  puesto.escena3d.alMoverseLaCamara(() => {
    const lugar = new Vector3(elegida.aro.x, elegida.aro.y - CENTRO_DEL_CUERPO, elegida.aro.z);
    const enElLienzo = puesto.escena3d.puntoEnElLienzo(lugar);
    flecha.style.left = `${enElLienzo.x}px`;
    flecha.style.top = `${enElLienzo.y}px`;
  });
  return flecha;
}

const DIBUJO_DE_LA_FLECHA = `
  <svg viewBox="0 0 60 80" aria-hidden="true">
    <path d="M30 6 L54 36 H40 V72 H20 V36 H6 Z" fill="#fff6e0" stroke="#572d09" stroke-width="6" stroke-linejoin="round"/>
  </svg>`;
