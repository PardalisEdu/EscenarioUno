// Minijuego «Balero»: el puesto de Don Guajo, el guajolote. Reta a Pardi al balero:
// si lo ensarta las veces que pide, le regala el maíz.
//
// El balero tiene volumen (está hecho con la escena 3D de comun/escena3d/) y se juega en dos tiempos:
//   1. El barrilito se mece bajo el palito. Al tocar la pantalla (o espacio o Enter), sale volando.
//   2. Mientras va por el aire, una columna de luz marca dónde va a caer: hay que llevar el palito hasta ahí
//      tocando o arrastrando el dedo hacia la luz (o con el ratón, o con las flechas).
// Quien lo lanza justo cuando pasa por la luz no tiene que moverse: le cae solito en el palito.
// Así hay dos maneras de lograrlo, atinarle al momento o alcanzarlo, y las dos valen igual.
// Las piezas están en la carpeta balero/.
//
// Nunca castiga: si no lo atrapa, el barrilito solo da una maroma y alguien anima; lo ganado no se pierde.
// A quien lleva varios seguidos sin atraparlo, Don Guajo se la pone más fácil (se mece más despacio y la luz
// se ensancha), y una manita le enseña a llevar el palito a la luz si parece que no sabía que se podía.
//
// Configuración que le pasa el nivel:
//   { "aciertos": 5 }

import type { Minijuego } from '../motor.ts';
import { crearContador } from './balero/contador.ts';
import { crearJuguete } from './balero/juguete.ts';
import { mecerHastaElToque } from './balero/pendulo.ts';
import { crearPista } from './balero/pista.ts';
import { acertar, acertarElUltimo, fallar } from './balero/reacciones.ts';
import type { Puesto, QuienAnima } from './balero/reacciones.ts';
import { DISTANCIA_PARA_ATRAPARLO, dondeCae, lanzar, SIN_AYUDA, soltarDelPalito } from './balero/saltos.ts';
import type { Ayuda } from './balero/saltos.ts';
import { sonarCampanita } from './balero/sonidos.ts';
import { crearTimon } from './balero/timon.ts';
import { abrirMarco } from './comun/marco.ts';
import { numeroEnEspanol } from './comun/numeros.ts';
import { crearPersonaje, precargarCuadros } from './comun/personaje.ts';
import { crear, esperar, leerNumero } from './comun/piezas.ts';
import { armarPremio, mostrarResultado } from './comun/resultado.ts';

const ACIERTOS_POR_DEFECTO = 5;
/** Más marcas que estas no caben en la fila del contador de un teléfono. */
const ACIERTOS_MAXIMOS = 8;
/** Lo que tarda el barrilito en ir y volver al principio. Con cada acierto se mece un poquito más rápido. */
const PERIODO_INICIAL_EN_MILISEGUNDOS = 2600;
const LO_QUE_QUEDA_DEL_PERIODO_CON_CADA_ACIERTO = 0.95;
const PERIODO_MINIMO_EN_MILISEGUNDOS = 1900;
const PAUSA_ANTES_DEL_FINAL_EN_MILISEGUNDOS = 700;
/** Con tan pocos lanzamientos sin atrapar se ganan las tres estrellas, o las dos. */
const FALLOS_PARA_TRES_ESTRELLAS = 2;
const FALLOS_PARA_DOS_ESTRELLAS = 6;

/**
 * La ayuda para quien lleva varios seguidos sin atraparlo. Con tantos fallos seguidos se sube un escalón;
 * cada acierto la baja un escalón (no de golpe, para que no se sienta que se la quitan).
 */
const FALLOS_SEGUIDOS_PARA_LA_PRIMERA_AYUDA = 3;
const FALLOS_SEGUIDOS_PARA_LA_SEGUNDA_AYUDA = 5;
/** Con ayuda, el barrilito se mece más despacio y se le atrapa más lejos del centro de la luz. */
const PERIODO_CON_AYUDA = 1.35;
const DISTANCIA_CON_AYUDA = 1.6;
/**
 * En la segunda ayuda, además, el barrilito lanzado fuera de la luz cae a menos de la mitad de lejos: tan cerca
 * que, con la luz ensanchada, le cae en el palito aunque no lo mueva. Nadie se queda atorado.
 */
const PARTE_DEL_DESVIO_CON_MUCHA_AYUDA = 0.45;
/** Un palito que se movió menos que esto, en todo el vuelo, se quedó quieto: no se sabía que se podía mover. */
const MOVIMIENTO_MINIMO_DEL_PALITO = 0.1;

/** Lo que el juego va recordando de un lanzamiento a otro. */
interface Marcador {
  aciertos: number;
  /** Todos los fallos: de ellos salen las estrellas, con o sin ayuda. */
  fallos: number;
  /** 0 sin ayuda, 1 o 2 con ayuda. */
  nivelDeAyuda: number;
  /** La ayuda más grande que ya se anunció: Don Guajo lo dice una vez por escalón, no cada vez que regresa. */
  nivelDeAyudaYaAnunciado: number;
  fallosSeguidos: number;
  /** Si ya se le dijo a quien juega que lleve el palito a la luz. Se dice una sola vez. */
  yaSeDijoLlevaElPalito: boolean;
  /** Si hay que enseñar la manita en los vuelos: hasta que atrape uno moviendo el palito. */
  ensenarLaManita: boolean;
}

export const Balero: Minijuego = (contexto) => {
  const { marco, resultado } = abrirMarco(contexto, 'rojo');
  const meta = leerMeta(contexto.config);

  void jugar();
  return resultado;

  async function jugar(): Promise<void> {
    const escena = crear('div', 'balero-pantalla', marco.area);
    const contador = crearContador(marco, escena, meta);
    const guajo = crearPersonaje(contexto, { reposo: 'spr_guajo', gesto: 'guajo_habla' }, 'balero-guajo', escena);
    const lugarDelJuguete = crear('div', 'balero-juguete', escena);
    const juguete = crearJuguete(lugarDelJuguete, DISTANCIA_PARA_ATRAPARLO, marco.senal);
    const pista = crearPista(marco, juguete, lugarDelJuguete);
    const timon = crearTimon(marco.area, marco.senal);
    const bobby = crearPersonaje(contexto, { reposo: 'spr_bobby', gesto: 'bobby_feliz', habla: 'bobby_habla' }, 'balero-bobby', escena);
    // Su cara de duda (reacciones.ts) se pide desde ya, para que no parpadee la primera vez.
    precargarCuadros(contexto, ['bobby_duda']);
    const puesto: Puesto = { marco, juguete, contador, guajo, bobby };

    // La primera indicación es solo el primer paso; el segundo se dice cuando hace falta.
    const instruccion = `¡Ensarta el balero ${numeroEnEspanol(meta)} veces! Toca cuando pase por la luz.`;
    void guajo.hablarMientras(marco.indicar(instruccion, ['item_balero', 'item_maiz'], { clave: `vo_guajo_ensarta_${meta}_veces` }));

    const marcador: Marcador = {
      aciertos: 0,
      fallos: 0,
      nivelDeAyuda: 0,
      nivelDeAyudaYaAnunciado: 0,
      fallosSeguidos: 0,
      yaSeDijoLlevaElPalito: false,
      ensenarLaManita: false,
    };
    let lado = 1;
    while (marcador.aciertos < meta) {
      const ayuda = ayudaDelNivel(marcador.nivelDeAyuda);
      juguete.ensancharLuz(ayuda.distanciaParaAtraparlo / DISTANCIA_PARA_ATRAPARLO);
      const angulo = await mecerHastaElToque(juguete, {
        lado,
        periodoEnMilisegundos: periodoDelVaiven(marcador),
        zonaDeToque: marco.area,
        senal: marco.senal,
        // La campanita ayuda a encontrar el momento; ya que se entendió, deja de sonar para no cansar.
        alEntrarALaLuz: marcador.aciertos === 0 ? () => sonarCampanita(marco) : undefined,
      });
      if (marco.senal.aborted) return;
      juguete.darElJalon();
      marco.sonarVariado('sfx_pop');

      const xDondeCae = dondeCae(angulo, ayuda);
      const hayQueMoverElPalito = xDondeCae !== 0;
      const seDijoAlgoEnElVuelo = guiarElVuelo(puesto, marcador, hayQueMoverElPalito);
      if (hayQueMoverElPalito && marcador.ensenarLaManita) pista.mostrar(juguete.xDeLaMano(), xDondeCae);
      const lanzamiento = await lanzar(juguete, timon, angulo, ayuda, marco.senal);
      pista.esconder();
      if (marco.senal.aborted) return;

      const movioElPalito = lanzamiento.loMasQueMovioElPalito >= MOVIMIENTO_MINIMO_DEL_PALITO;
      if (!lanzamiento.loAtrapo) {
        // Si cayó lejos y el palito ni se movió, a la siguiente la manita enseña que se puede llevar a la luz.
        if (hayQueMoverElPalito && !movioElPalito) marcador.ensenarLaManita = true;
        const quienAnima = contarElFallo(marcador, seDijoAlgoEnElVuelo);
        lado = await fallar(puesto, lanzamiento.xDondeCayo, quienAnima, marcador.fallos);
        continue;
      }

      contarElAcierto(marcador, movioElPalito);
      contador.llenarSiguiente();
      if (marcador.aciertos === meta) {
        await acertarElUltimo(puesto, lanzamiento.xDondeCayo, meta);
        break;
      }
      await acertar(puesto, lanzamiento.xDondeCayo, marcador.aciertos);
      // Se suelta hacia el otro lado cada vez, para que no siempre venga del mismo.
      lado = -lado;
      await soltarDelPalito(juguete, lado, marco.senal);
    }
    if (marco.senal.aborted) return;

    await esperar(PAUSA_ANTES_DEL_FINAL_EN_MILISEGUNDOS, marco.senal);
    const estrellas = contarEstrellas(marcador.fallos);
    await mostrarResultado(marco, { estrellas, cosas: ['item_maiz'], frase: '¡Me ganaste! El maíz es tuyo.', claveDeLaFrase: 'vo_guajo_me_ganaste', palabras: ['corn'] });
    // El maíz es regalo: por eso el precio es cero y no se descuenta dinero.
    marco.terminar({ exito: true, otorgar: armarPremio({ loPropio: { maiz: true }, precio: 0, estrellas }) });
  }
};

/**
 * Lo que se dice al lanzar. La primera vez que el barrilito va a caer fuera del palito, Don Guajo enseña el
 * segundo paso. Devuelve si dijo algo, para que la reacción al caer no le corte la frase.
 */
function guiarElVuelo(puesto: Puesto, marcador: Marcador, hayQueMoverElPalito: boolean): boolean {
  if (!hayQueMoverElPalito || marcador.yaSeDijoLlevaElPalito) return false;
  marcador.yaSeDijoLlevaElPalito = true;
  void puesto.guajo.hablarMientras(puesto.marco.decir('¡Lleva el palito a la luz!', 'es', 'vo_guajo_lleva_el_palito'));
  return true;
}

/** Cuenta un fallo, sube la ayuda si toca y decide quién anima esta vez. */
function contarElFallo(marcador: Marcador, seDijoAlgoEnElVuelo: boolean): QuienAnima {
  marcador.fallos += 1;
  marcador.fallosSeguidos += 1;
  marcador.nivelDeAyuda = Math.max(marcador.nivelDeAyuda, nivelSegunLosFallosSeguidos(marcador.fallosSeguidos));
  if (marcador.nivelDeAyuda > marcador.nivelDeAyudaYaAnunciado) {
    marcador.nivelDeAyudaYaAnunciado = marcador.nivelDeAyuda;
    return 'guajo-ayuda';
  }
  if (seDijoAlgoEnElVuelo) return 'nadie';
  // Se turnan: un fallo anima Don Guajo y el siguiente, Bobby, con una palabra en inglés.
  if (marcador.fallos % 2 === 1) return 'guajo';
  return 'bobby';
}

function contarElAcierto(marcador: Marcador, movioElPalito: boolean): void {
  marcador.aciertos += 1;
  marcador.nivelDeAyuda = Math.max(0, marcador.nivelDeAyuda - 1);
  // La cuenta de fallos seguidos se queda donde empieza el escalón al que bajó: si vuelve a costarle,
  // la ayuda regresa pronto, sin tener que juntar todos los fallos otra vez.
  marcador.fallosSeguidos = fallosSeguidosDelNivel(marcador.nivelDeAyuda);
  // Ya que lo atrapó llevando el palito, aprendió el segundo paso: la manita ya no hace falta.
  if (movioElPalito) marcador.ensenarLaManita = false;
}

function nivelSegunLosFallosSeguidos(fallosSeguidos: number): number {
  if (fallosSeguidos >= FALLOS_SEGUIDOS_PARA_LA_SEGUNDA_AYUDA) return 2;
  if (fallosSeguidos >= FALLOS_SEGUIDOS_PARA_LA_PRIMERA_AYUDA) return 1;
  return 0;
}

function fallosSeguidosDelNivel(nivelDeAyuda: number): number {
  if (nivelDeAyuda >= 2) return FALLOS_SEGUIDOS_PARA_LA_SEGUNDA_AYUDA;
  if (nivelDeAyuda === 1) return FALLOS_SEGUIDOS_PARA_LA_PRIMERA_AYUDA;
  return 0;
}

function ayudaDelNivel(nivelDeAyuda: number): Ayuda {
  if (nivelDeAyuda <= 0) return SIN_AYUDA;
  const distanciaParaAtraparlo = DISTANCIA_PARA_ATRAPARLO * DISTANCIA_CON_AYUDA;
  if (nivelDeAyuda === 1) return { distanciaParaAtraparlo, parteDelDesvio: 1 };
  return { distanciaParaAtraparlo, parteDelDesvio: PARTE_DEL_DESVIO_CON_MUCHA_AYUDA };
}

/** Con cada acierto se mece un poquito más rápido; con ayuda, más despacio. */
function periodoDelVaiven(marcador: Marcador): number {
  const periodo = PERIODO_INICIAL_EN_MILISEGUNDOS * LO_QUE_QUEDA_DEL_PERIODO_CON_CADA_ACIERTO ** marcador.aciertos;
  const periodoSinAyuda = Math.max(PERIODO_MINIMO_EN_MILISEGUNDOS, periodo);
  if (marcador.nivelDeAyuda === 0) return periodoSinAyuda;
  return periodoSinAyuda * PERIODO_CON_AYUDA;
}

/** Cuántas veces hay que ensartarlo. `config` viene del nivel: se revisa que sea un entero razonable. */
function leerMeta(config: unknown): number {
  const pedidos = Math.round(leerNumero(config, 'aciertos', ACIERTOS_POR_DEFECTO));
  return Math.min(ACIERTOS_MAXIMOS, Math.max(1, pedidos));
}

/** De 1 a 3 estrellas según los intentos fallados. Una estrella también es una felicitación. */
function contarEstrellas(fallos: number): number {
  if (fallos <= FALLOS_PARA_TRES_ESTRELLAS) return 3;
  if (fallos <= FALLOS_PARA_DOS_ESTRELLAS) return 2;
  return 1;
}
