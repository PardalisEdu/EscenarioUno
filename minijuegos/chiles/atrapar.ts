// Fase 1 del minijuego «Chiles»: la lluvia de chiles y la canasta que los atrapa.
// Arma la escena (Doña Igu, Bobby, el cielo, los contadores, la canasta) y lleva el paso del juego cuadro por cuadro.
// Los chiles y la canasta son figuras con volumen; dónde se dibujan lo resuelve cielo.ts.
// Lo que se festeja (un chile atrapado, el final) está en festejos.ts; los estornudos, en estornudos.ts.
//
// Nunca castiga y siempre se puede terminar: los chiles que hacen falta siguen cayendo sin límite,
// y los de un contador ya lleno hacen «puf» en el aire en vez de rebotar en la canasta.

import type { Marco } from '../comun/marco.ts';
import { crearPersonaje } from '../comun/personaje.ts';
import { animar, crear } from '../comun/piezas.ts';
import { crearCanasta } from './canasta.ts';
import { crearCielo } from './cielo.ts';
import { CHILES_POR_TIPO, crearContadores } from './contadores.ts';
import type { Contadores } from './contadores.ts';
import { estornudar } from './estornudos.ts';
import { celebrarLaAtrapada, festejarElFinal } from './festejos.ts';
import { despedirCosa, moverCosa, soltarCosa } from './lluvia.ts';
import type { CosaQueCae, Despedida, Estorbo, TipoDeChile } from './lluvia.ts';
import { elegirUnChileQueFalte } from './partida.ts';
import type { Partida } from './partida.ts';
import { crearVoces } from './voces.ts';

const SEGUNDOS_ENTRE_COSAS = 1.1;
/** La lluvia empieza después de los chiles del primer estornudo, para que no se junten tantos a la vez. */
const SEGUNDOS_ANTES_DE_LA_LLUVIA = 3;
/** Una de cada tantas cosas que caen es un estorbo (jitomate, chile verde o flor). */
const CADA_CUANTAS_COSAS_CAE_UN_ESTORBO = 4;
/** Si el navegador se atora (o la pestaña se oculta), el juego no da un salto: avanza a lo más esto por cuadro. */
const SEGUNDOS_MAXIMOS_POR_CUADRO = 0.05;
/** Cuánto más abajo de la boca de la canasta todavía se puede atrapar algo (fracción del alto del cielo). */
const TOLERANCIA_BAJO_LA_BOCA = 0.08;
/** A esta altura las cosas tocan el piso y desaparecen. */
const ALTURA_DEL_PISO = 0.94;
/** El primer estornudo avienta tantos chiles; el segundo, que llega a la mitad del juego, tantos. */
const CHILES_DEL_PRIMER_ESTORNUDO = 4;
const CHILES_DEL_SEGUNDO_ESTORNUDO = 2;
const ATRAPADOS_PARA_EL_SEGUNDO_ESTORNUDO = 5;
/** Bobby dice su palabra en inglés cuando se han atrapado estos chiles en total. */
const ATRAPADOS_PARA_QUE_HABLE_BOBBY: Readonly<Record<number, string>> = { 3: 'Chili!', 7: 'Hot!' };
const CLAVES_DE_LO_QUE_DICE_BOBBY: Readonly<Record<number, string>> = { 3: 'vo_bobby_chili', 7: 'vo_bobby_hot' };
const MILISEGUNDOS_POR_SEGUNDO = 1000;

const NOMBRE_DE_CADA_CHILE: Readonly<Record<TipoDeChile, string>> = {
  guajillo: '¡Chile guajillo!',
  ancho: '¡Chile ancho!',
};
/** Lo que dice Bobby la primera vez que cae en la canasta cada estorbo: una palabra en inglés. */
const PALABRA_DE_CADA_ESTORBO: Readonly<Record<Estorbo, string>> = { jitomate: 'Tomato!', flor: 'Flower!', verde: 'Green!' };
/** La clave de su voz grabada lleva la palabra que se dice, para que quien grabe sepa cuál es. */
const CLAVE_DE_CADA_ESTORBO: Readonly<Record<Estorbo, string>> = { jitomate: 'vo_bobby_tomato', flor: 'vo_bobby_flower', verde: 'vo_bobby_green' };

/**
 * Juega la fase hasta llenar los dos contadores y la festeja. Devuelve cuántos chiles buenos se fueron al piso,
 * o `null` si el minijuego se cerró antes.
 */
export function atraparLosChiles(marco: Marco): Promise<number | null> {
  // Esta señal apaga lo que solo sirve durante la fase (dedo y teclado) cuando la fase termina o el juego se cierra.
  const fase = new AbortController();
  const partida = armarLaEscena(marco, fase.signal);
  // Sin dibujos en la franja: su lugar lo ocupan los contadores, que ya enseñan qué chiles hay que atrapar.
  const indicacion = marco.indicar('¡Los chiles salieron volando! Atrápalos con la canasta.');
  partida.voces.esperarA(indicacion);
  void partida.igu.hablarMientras(indicacion);
  void estornudar(partida, CHILES_DEL_PRIMER_ESTORNUDO, { sacudir: false });

  return new Promise((terminar) => {
    let cuadroPedido = 0;
    let momentoAnterior = performance.now();

    const alCerrarElJuego = (): void => {
      cancelAnimationFrame(cuadroPedido);
      fase.abort();
      terminar(null);
    };
    marco.senal.addEventListener('abort', alCerrarElJuego, { once: true });

    const avanzarUnCuadro = (momento: number): void => {
      const segundos = Math.min(SEGUNDOS_MAXIMOS_POR_CUADRO, (momento - momentoAnterior) / MILISEGUNDOS_POR_SEGUNDO);
      momentoAnterior = momento;
      avanzar(partida, segundos);

      if (!yaEstanTodos(partida.contadores)) {
        cuadroPedido = requestAnimationFrame(avanzarUnCuadro);
        return;
      }
      // Se dejan de escuchar el dedo y el teclado, pero la escena sigue viva para el festejo.
      fase.abort();
      despedirLoQueSigueCayendo(partida);
      void festejarElFinal(partida).then(() => {
        marco.senal.removeEventListener('abort', alCerrarElJuego);
        if (marco.senal.aborted) return;
        terminar(partida.chilesCaidos);
      });
    };
    cuadroPedido = requestAnimationFrame(avanzarUnCuadro);
  });
}

function armarLaEscena(marco: Marco, senalDeLaFase: AbortSignal): Partida {
  marco.area.replaceChildren();
  const escena = crear('div', 'chiles-escena', marco.area);
  crear('div', 'chiles-piso', escena);
  const igu = crearPersonaje(marco.contexto, { reposo: 'spr_igu', gesto: 'igu_habla' }, 'chiles-igu', escena);
  // Bobby mira desde el fondo, a la derecha: va antes que el cielo para que lo que cae pase por enfrente de él.
  const bobby = crearPersonaje(marco.contexto, { reposo: 'spr_bobby', gesto: 'bobby_habla' }, 'chiles-bobby', escena);
  const cielo = crearCielo(crear('div', 'chiles-cielo', escena), marco.senal);
  return {
    marco,
    senalDeLaFase,
    escena,
    cielo,
    igu,
    bobby,
    contadores: crearContadores(marco, escena),
    canasta: crearCanasta(marco, cielo, senalDeLaFase),
    voces: crearVoces(marco),
    cosas: [],
    segundosParaLaSiguienteCosa: SEGUNDOS_ANTES_DE_LA_LLUVIA,
    cosasSoltadas: 0,
    chilesCaidos: 0,
    racha: 0,
    yaEstornudoOtraVez: false,
    estorbosNombrados: new Set(),
    yaSeRioIgu: false,
  };
}

/** Un paso del juego: mueve la canasta, suelta cosas nuevas y hace caer las que ya vuelan. */
function avanzar(partida: Partida, segundos: number): void {
  partida.canasta.mover(segundos);

  partida.segundosParaLaSiguienteCosa -= segundos;
  if (partida.segundosParaLaSiguienteCosa <= 0) {
    partida.segundosParaLaSiguienteCosa = SEGUNDOS_ENTRE_COSAS;
    soltarLaSiguienteCosa(partida);
  }

  const boca = partida.canasta.boca();
  // Se recorre una copia: atrapar un chile puede quitar de la lista los que ya no hacen falta.
  for (const cosa of [...partida.cosas]) {
    if (!partida.cosas.includes(cosa)) continue;
    moverCosa(partida.cielo, cosa, segundos);
    const estaSobreLaBoca = cosa.x >= boca.izquierda && cosa.x <= boca.derecha;
    if (!cosa.yaPasoLaCanasta && cosa.y >= boca.altura && estaSobreLaBoca) {
      quitarDeLaLista(partida, cosa);
      recibirEnLaCanasta(partida, cosa);
    } else if (cosa.y >= ALTURA_DEL_PISO) {
      quitarDeLaLista(partida, cosa);
      dejarEnElPiso(partida, cosa);
    } else {
      cosa.yaPasoLaCanasta = cosa.y > boca.altura + TOLERANCIA_BAJO_LA_BOCA;
    }
  }
}

function quitarDeLaLista(partida: Partida, cosa: CosaQueCae): void {
  partida.cosas = partida.cosas.filter((otra) => otra !== cosa);
}

function soltarLaSiguienteCosa(partida: Partida): void {
  partida.cosasSoltadas += 1;
  const tocaEstorbo = partida.cosasSoltadas % CADA_CUANTAS_COSAS_CAE_UN_ESTORBO === 0;
  const chile = tocaEstorbo ? null : elegirUnChileQueFalte(partida.contadores);
  partida.cosas.push(soltarCosa(partida.cielo, chile));
}

function recibirEnLaCanasta(partida: Partida, cosa: CosaQueCae): void {
  const { marco, canasta, contadores } = partida;
  void canasta.brincar();
  if (cosa.chile === null || !contadores.falta(cosa.chile)) {
    // No hacía falta: rebota chistoso y se va. Sin regaño; si es la primera vez, Bobby dice cómo se llama.
    marco.sonarVariado('sfx_toc');
    despedir(partida, cosa, 'rebota');
    if (cosa.estorbo !== null) nombrarElEstorbo(partida, cosa.estorbo);
    return;
  }

  const chile = cosa.chile;
  despedir(partida, cosa, 'atrapada');
  celebrarLaAtrapada(partida, chile);
  decirLoQueSeAtrapo(partida, chile);
  if (!contadores.falta(chile)) despedirLosQueYaNoHacenFalta(partida, chile);
  if (!partida.yaEstornudoOtraVez && atrapadosEnTotal(contadores) >= ATRAPADOS_PARA_EL_SEGUNDO_ESTORNUDO) {
    partida.yaEstornudoOtraVez = true;
    void estornudar(partida, CHILES_DEL_SEGUNDO_ESTORNUDO, { sacudir: true });
  }
}

/** Doña Igu nombra cada chile la primera vez que se atrapa; Bobby dice su palabra en inglés un par de veces. */
function decirLoQueSeAtrapo(partida: Partida, chile: TipoDeChile): void {
  const { contadores, voces, igu, bobby } = partida;
  if (contadores.cuantos(chile) === 1) {
    voces.decirEnSuTurno({ texto: NOMBRE_DE_CADA_CHILE[chile], idioma: 'es', clave: `vo_igu_${chile}`, quien: igu });
    return;
  }
  const total = atrapadosEnTotal(contadores);
  if (!Object.hasOwn(ATRAPADOS_PARA_QUE_HABLE_BOBBY, total)) return;
  // `hasOwn` acaba de comprobar que existe.
  voces.decirEnSuTurno({ texto: ATRAPADOS_PARA_QUE_HABLE_BOBBY[total]!, idioma: 'en', clave: CLAVES_DE_LO_QUE_DICE_BOBBY[total]!, quien: bobby });
}

/**
 * La primera vez que cae en la canasta cada estorbo, Bobby lo nombra en inglés; antes del primero de todos,
 * Doña Igu se ríe. Es comentario, no indicación: solo se dice si hay calma, y si no, queda para la siguiente.
 */
function nombrarElEstorbo(partida: Partida, estorbo: Estorbo): void {
  const { voces, igu, bobby } = partida;
  if (partida.estorbosNombrados.has(estorbo)) return;
  const palabra = { texto: PALABRA_DE_CADA_ESTORBO[estorbo], idioma: 'en', clave: CLAVE_DE_CADA_ESTORBO[estorbo], quien: bobby } as const;
  if (!partida.yaSeRioIgu) {
    const risa = { texto: '¡Jaja, ese no va en el pozole!', idioma: 'es', clave: 'vo_igu_no_va_en_el_pozole', quien: igu } as const;
    if (!voces.decirEnDosIdiomasSiHayCalma(risa, palabra)) return;
    partida.yaSeRioIgu = true;
    partida.estorbosNombrados.add(estorbo);
    return;
  }
  if (voces.decirSiHayCalma(palabra)) partida.estorbosNombrados.add(estorbo);
}

function dejarEnElPiso(partida: Partida, cosa: CosaQueCae): void {
  despedir(partida, cosa, 'se-va');
  if (cosa.chile === null || !partida.contadores.falta(cosa.chile)) return;
  // La racha de notas vuelve a empezar desde abajo, sin regaño.
  partida.racha = 0;
  // Doña Igu se asusta un poquito, pero nadie regaña: ya viene otro chile.
  animar(partida.igu.elemento, 'chiles-igu-susto');
  // Lo que avienta un estornudo es un regalo de más: si se cae, no cuenta para las estrellas.
  if (!cosa.delEstornudo) partida.chilesCaidos += 1;
}

/** Su contador se llenó: los chiles de ese tipo que siguen en el aire hacen «puf» y desaparecen. */
function despedirLosQueYaNoHacenFalta(partida: Partida, chile: TipoDeChile): void {
  const yaNoHacenFalta = partida.cosas.filter((cosa) => cosa.chile === chile);
  partida.cosas = partida.cosas.filter((cosa) => cosa.chile !== chile);
  for (const cosa of yaNoHacenFalta) {
    despedir(partida, cosa, 'puf');
  }
}

/** Quita una cosa con su movimiento de despedida, sin esperar a que termine: el juego sigue mientras tanto. */
function despedir(partida: Partida, cosa: CosaQueCae, despedida: Despedida): void {
  void despedirCosa(cosa, despedida, partida.marco.senal);
}

function atrapadosEnTotal(contadores: Contadores): number {
  return contadores.cuantos('guajillo') + contadores.cuantos('ancho');
}

function yaEstanTodos(contadores: Contadores): boolean {
  return contadores.cuantos('guajillo') === CHILES_POR_TIPO && contadores.cuantos('ancho') === CHILES_POR_TIPO;
}

function despedirLoQueSigueCayendo(partida: Partida): void {
  for (const cosa of partida.cosas) {
    despedir(partida, cosa, 'puf');
  }
  partida.cosas = [];
}
