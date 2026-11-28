// El balero armado dentro de su escena: coloca el barrilito donde se le pida y hace que el cordón, la sombra
// y la mano lo sigan. Las figuras se hacen en modelo.ts; cómo se mece y cómo brinca está en pendulo.ts y saltos.ts.
//
// Todas las medidas están en unidades del mundo y el origen es el nudo del cordón en el palito (ver modelo.ts).
// El barrilito se mueve en el «plano del vaivén»: de izquierda a derecha y de arriba a abajo, como un columpio
// visto de frente. Además puede acercarse a quien juega mientras vuela, para que el brinco se sienta.

import { Mesh, QuadraticBezierCurve3, TubeGeometry, Vector3 } from 'three';
import type { Group } from 'three';
import { animarDurante } from '../comun/animar-durante.ts';
import type { RelojDelJuego } from '../comun/reloj.ts';
import { lanzarConfeti } from '../comun/escena3d/confeti.ts';
import { crearEscena3D } from '../comun/escena3d/escena.ts';
import type { PuntoDelLienzo } from '../comun/escena3d/escena.ts';
import { pideMenosMovimiento } from '../comun/escena3d/movimientos.ts';
import { COLORES, colorSinLuz } from '../comun/escena3d/materiales.ts';
import { sombraDePiso } from '../comun/escena3d/piezas3d.ts';
import {
  ALTURA_DEL_NUDO_DEL_BARRILITO,
  ALTURA_DEL_PISO,
  crearBarrilito,
  crearLuzDeDondeCae,
  crearLuzDelVaiven,
  crearMano,
  crearPalito,
  crearTarima,
} from './modelo.ts';

/** Un punto del plano del vaivén: `x` hacia la derecha y `y` hacia arriba, desde el nudo del palito. */
export interface Punto {
  readonly x: number;
  readonly y: number;
}

/** Qué tan lejos del centro (en grados, hacia cada lado) llega la luz: lanzado ahí, el barrilito cae solo en el palito. */
export const TOLERANCIA_EN_GRADOS = 18;
/** Hasta dónde se mece el barrilito hacia cada lado. */
export const AMPLITUD_EN_GRADOS = 40;
/** Donde queda el centro del barrilito cuando está ensartado en el palito. */
export const POSICION_ENSARTADO: Punto = { x: 0, y: 0.68 };

/** Del nudo del palito al centro del barrilito cuando cuelga. */
const DISTANCIA_AL_COLGAR = 1.75;
/** Qué tanto se cuelga el cordón hacia un lado cuando está flojo (parte de lo que le sobra). */
const PARTE_DEL_SOBRANTE_QUE_SE_COMBA = 0.7;
const GROSOR_DEL_CORDON = 0.022;
const TRAMOS_DEL_CORDON = 14;
const LADOS_DEL_CORDON = 5;
/** La mano se inclina tantito hacia el lado contrario del barrilito, como quien lo va meciendo. */
const INCLINACION_DE_LA_MANO_POR_UNIDAD = 0.05;
const RADIO_DE_LA_SOMBRA = 0.42;
/** A esta altura sobre el piso la sombra se ve a la mitad de su tamaño: mientras más alto, más chica. */
const ALTURA_QUE_ACHICA_LA_SOMBRA_A_LA_MITAD = 4;
const GRADOS_POR_RADIAN = 180 / Math.PI;

const DURACION_DEL_BRINCO_DE_GUSTO_EN_MILISEGUNDOS = 450;
const DURACION_DE_LA_SACUDIDA_EN_MILISEGUNDOS = 400;
const DURACION_DEL_JALON_EN_MILISEGUNDOS = 260;
const ALTURA_DEL_JALON = 0.16;
const SACUDIDA_MAXIMA_EN_GRADOS = 7;
/** Qué tanto se ensancha y se aplasta el barrilito al caer en el palito, antes de recuperar su forma. */
const ENSANCHE_AL_APLASTARSE = 0.2;

/**
 * Lo que se ve de la escena: el centro, desde dónde (un poco desde arriba) y cuánto debe caber siempre.
 * Arriba se deja aire de más: el contador de aciertos va encima de la escena, y el barrilito, en lo más alto
 * de su vuelo, debe pasar por debajo de él sin cortarse.
 */
const ENCUADRE = { mira: new Vector3(0, 0.05, 0), desde: new Vector3(0, 0.25, 1), ancho: 4.8, alto: 6.95 };
/**
 * En una pantalla bajita (un teléfono acostado) el contador se va a un lado (balero.css): ya no hace falta
 * ese aire de arriba, y sin él el balero se ve más grande en tan poco alto.
 */
const ENCUADRE_DE_PANTALLA_BAJITA = { mira: new Vector3(0, -0.15, 0), desde: ENCUADRE.desde, ancho: 4.8, alto: 5.7 };
/** La misma medida que en balero.css: debajo de esta altura la pantalla es «bajita». */
const PANTALLA_BAJITA = '(max-height: 520px)';

export interface Juguete {
  /** Pone el barrilito colgando del cordón, a tantos grados del centro (positivo = a la derecha). */
  colgar(anguloEnGrados: number): void;
  /**
   * Pone el centro del barrilito en un punto del plano del vaivén, girado tantos grados (positivo = su parte
   * de arriba se va a la izquierda) y acercado tanto a quien juega. El cordón, la sombra y la mano lo siguen.
   */
  colocar(posicion: Punto, giroEnGrados: number, acercamiento?: number): void;
  /** Mueve la mano (y con ella el palito) hacia los lados: 0 es el centro. */
  moverMano(x: number): void;
  /** Dónde está la mano, de izquierda a derecha. */
  xDeLaMano(): number;
  /**
   * Marca con una columna de luz dónde va a caer el barrilito lanzado (y apaga la luz del vaivén).
   * Con `undefined` regresa la luz del vaivén, bajo el palito.
   */
  senalarDondeCae(x: number | undefined): void;
  /** Prende o apaga la luz que se esté viendo. */
  encenderLuz(encendida: boolean): void;
  /**
   * Qué tanto más ancha se ve la luz de donde cae (1 es su tamaño normal). Se ensancha cuando se le
   * pone más fácil a quien lleva varios intentos sin atraparlo: así ve que ahora cabe más.
   */
  ensancharLuz(veces: number): void;
  /** A qué lugar del plano del vaivén (de izquierda a derecha) corresponde un punto de la pantalla, en píxeles. */
  xDelMundoEnPantalla(clienteX: number, clienteY: number): number;
  /** Dónde se ve un punto del plano del vaivén, en píxeles desde la esquina de arriba a la izquierda de la escena. */
  puntoEnPantalla(punto: Punto): PuntoDelLienzo;
  /** La mano da el jaloncito hacia arriba que lanza el barrilito. */
  darElJalon(): void;
  /** El barrilito se aplasta tantito sobre el palito, como un brinquito de gusto, y salta confeti. */
  festejar(): void;
  /** El palito se sacude por el golpe del barrilito que no le atinó. */
  sacudirPalito(): void;
}

/** Dónde queda el centro del barrilito cuando cuelga a tantos grados del centro. */
export function posicionAlColgar(anguloEnGrados: number): Punto {
  const anguloEnRadianes = anguloEnGrados / GRADOS_POR_RADIAN;
  return {
    x: DISTANCIA_AL_COLGAR * Math.sin(anguloEnRadianes),
    y: -DISTANCIA_AL_COLGAR * Math.cos(anguloEnRadianes),
  };
}

/** Arma el balero dentro de `padre`, con el barrilito colgando quieto en el centro. */
export function crearJuguete(padre: HTMLElement, radioDeLaLuzDondeCae: number, reloj: RelojDelJuego): Juguete {
  const escena3d = crearEscena3D(padre, ENCUADRE, reloj);
  const pantallaBajita = matchMedia(PANTALLA_BAJITA);
  escena3d.alCambiarDeTamano(() => {
    escena3d.encuadrar(pantallaBajita.matches ? ENCUADRE_DE_PANTALLA_BAJITA : ENCUADRE);
  });
  const palito = crearPalito();
  palito.add(crearMano());
  const barrilito = crearBarrilito();
  const luzDelVaiven = crearLuzDelVaiven(TOLERANCIA_EN_GRADOS);
  const luzDeDondeCae = crearLuzDeDondeCae(radioDeLaLuzDondeCae);
  luzDeDondeCae.figura.visible = false;
  const sombra = sombraDePiso(RADIO_DE_LA_SOMBRA);
  // Tantito arriba del círculo de luz, para que no lo tape.
  sombra.position.y = ALTURA_DEL_PISO + 0.02;
  const cordon = new Mesh(new TubeGeometry(), colorSinLuz(COLORES.tinta));
  escena3d.mundo.add(crearTarima(), luzDelVaiven.figura, luzDeDondeCae.figura, sombra, palito, cordon, barrilito);
  // El latido de la luz es puro adorno: quien pidió menos movimiento la ve quieta.
  if (!pideMenosMovimiento()) {
    escena3d.enCadaCuadro((momento) => {
      luzDelVaiven.latir(momento.segundos);
      luzDeDondeCae.latir(momento.segundos);
    });
  }

  /** Lo que la mano se inclina por seguir al barrilito y lo que se sacude por un golpe: se suman. */
  let inclinacionDeLaMano = 0;
  let sacudidaEnGrados = 0;

  function inclinarPalito(): void {
    palito.rotation.z = inclinacionDeLaMano + sacudidaEnGrados / GRADOS_POR_RADIAN;
  }

  const juguete: Juguete = {
    colgar(anguloEnGrados) {
      // Al colgar, la parte de arriba del barrilito apunta al nudo: por eso gira lo mismo que el ángulo.
      juguete.colocar(posicionAlColgar(anguloEnGrados), anguloEnGrados);
    },
    colocar(posicion, giroEnGrados, acercamiento = 0) {
      const giroEnRadianes = giroEnGrados / GRADOS_POR_RADIAN;
      barrilito.position.set(posicion.x, posicion.y, acercamiento);
      barrilito.rotation.z = giroEnRadianes;
      inclinacionDeLaMano = (posicion.x - palito.position.x) * INCLINACION_DE_LA_MANO_POR_UNIDAD;
      inclinarPalito();
      tenderCordon(cordon, palito, barrilito);
      ponerSombra(sombra, barrilito);
    },
    moverMano(x) {
      palito.position.x = x;
    },
    xDeLaMano() {
      return palito.position.x;
    },
    senalarDondeCae(x) {
      luzDelVaiven.figura.visible = x === undefined;
      luzDeDondeCae.figura.visible = x !== undefined;
      luzDeDondeCae.figura.position.x = x ?? 0;
    },
    encenderLuz(encendida) {
      luzDelVaiven.encender(encendida);
      luzDeDondeCae.encender(encendida);
    },
    ensancharLuz(veces) {
      // Solo a lo ancho y a lo hondo: la columna sigue igual de alta.
      luzDeDondeCae.figura.scale.set(veces, 1, veces);
    },
    xDelMundoEnPantalla(clienteX, clienteY) {
      const orillas = padre.getBoundingClientRect();
      if (orillas.width === 0 || orillas.height === 0) return 0;
      const fraccionX = (clienteX - orillas.left) / orillas.width;
      const fraccionY = (clienteY - orillas.top) / orillas.height;
      return escena3d.puntoDelMundoEn(fraccionX, fraccionY).x;
    },
    puntoEnPantalla(punto) {
      return escena3d.puntoEnElLienzo(new Vector3(punto.x, punto.y, 0));
    },
    darElJalon() {
      void animarDurante(reloj, DURACION_DEL_JALON_EN_MILISEGUNDOS, (avance) => {
        // Sube rápido y regresa: el seno va de 0 a 1 y de vuelta a 0 a lo largo del avance.
        palito.position.y = ALTURA_DEL_JALON * Math.sin(avance * Math.PI);
      });
    },
    festejar() {
      lanzarConfeti(escena3d, barrilito.position.clone());
      void animarDurante(reloj, DURACION_DEL_BRINCO_DE_GUSTO_EN_MILISEGUNDOS, (avance) => {
        aplastar(barrilito, avance);
      });
    },
    sacudirPalito() {
      void animarDurante(reloj, DURACION_DE_LA_SACUDIDA_EN_MILISEGUNDOS, (avance) => {
        // Va y viene dos veces, cada vez con menos fuerza, hasta quedar quieto.
        sacudidaEnGrados = SACUDIDA_MAXIMA_EN_GRADOS * Math.sin(avance * 2 * Math.PI) * (1 - avance);
        inclinarPalito();
      });
    },
  };
  juguete.colgar(0);
  return juguete;
}

/**
 * El cordón, del nudo del palito al nudo del barrilito. Cuando el barrilito está cerca del palito,
 * al cordón le sobra largo: se dibuja como una curva que se comba hacia un lado y hacia abajo.
 * Se vuelve a hacer en cada cuadro porque cambia de forma todo el tiempo; es una figura muy chiquita.
 */
function tenderCordon(cordon: Mesh, palito: Group, barrilito: Group): void {
  const nudoDelPalito = palito.position;
  // El nudo del barrilito está en su parte de arriba: se le pregunta al barrilito dónde quedó, ya girado.
  barrilito.updateMatrixWorld();
  const nudoDelBarrilito = barrilito.localToWorld(new Vector3(0, ALTURA_DEL_NUDO_DEL_BARRILITO, 0));
  const largoDelCordon = DISTANCIA_AL_COLGAR - ALTURA_DEL_NUDO_DEL_BARRILITO;
  const comba = Math.max(0, largoDelCordon - nudoDelPalito.distanceTo(nudoDelBarrilito)) * PARTE_DEL_SOBRANTE_QUE_SE_COMBA;
  const medio = nudoDelPalito.clone().add(nudoDelBarrilito).divideScalar(2);
  medio.x += comba;
  medio.y -= comba;

  const curva = new QuadraticBezierCurve3(nudoDelPalito.clone(), medio, nudoDelBarrilito);
  cordon.geometry.dispose();
  cordon.geometry = new TubeGeometry(curva, TRAMOS_DEL_CORDON, GROSOR_DEL_CORDON, LADOS_DEL_CORDON);
}

/** La sombra queda en el piso justo debajo del barrilito, y se achica cuando el barrilito sube. */
function ponerSombra(sombra: Mesh, barrilito: Group): void {
  sombra.position.x = barrilito.position.x;
  sombra.position.z = barrilito.position.z;
  const alturaSobreElPiso = Math.max(0, barrilito.position.y - ALTURA_DEL_PISO);
  const escala = ALTURA_QUE_ACHICA_LA_SOMBRA_A_LA_MITAD / (ALTURA_QUE_ACHICA_LA_SOMBRA_A_LA_MITAD + alturaSobreElPiso);
  sombra.scale.setScalar(escala);
}

/**
 * El brinquito de gusto: al principio el barrilito está ancho y chaparro (recién cayó) y va recuperando
 * su forma, pasándose tantito de flaco a medio camino, como una gelatina.
 */
function aplastar(barrilito: Group, avance: number): void {
  const rebote = Math.cos(avance * 1.5 * Math.PI) * (1 - avance);
  const ensanche = 1 + ENSANCHE_AL_APLASTARSE * rebote;
  barrilito.scale.set(ensanche, 1 / ensanche, ensanche);
}
