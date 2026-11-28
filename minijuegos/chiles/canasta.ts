// La canasta del minijuego «Chiles»: una figura con volumen que sigue al dedo o al ratón (arrastrando o solo
// moviendo) y también se mueve con las flechas izquierda y derecha (o A y D, como al caminar).

import type { Vector3 } from 'three';
import { animarDurante } from '../comun/animar-durante.ts';
import { ALTO_DE_LA_CANASTA, ANCHO_DE_LA_BOCA_DE_LA_CANASTA, crearCanasta as crearFiguraDeCanasta } from '../comun/modelos/canasta.ts';
import type { Marco } from '../comun/marco.ts';
import { direccionDeLaTecla, evitarQueLaFlechaDesliceLaPagina } from '../comun/teclas-de-movimiento.ts';
import { ALTO_DEL_CIELO } from './cielo.ts';
import type { Cielo } from './cielo.ts';

/** Con las flechas, la canasta cruza todo el cielo en un segundo y medio, más o menos. */
const AVANCE_CON_TECLADO_POR_SEGUNDO = 0.7;
/** A qué altura del cielo se apoya la canasta (1 sería la orilla de abajo). */
const ALTURA_DE_LA_BASE = 0.9;
const TAMANO_DE_LA_CANASTA = 0.95;
/** La canasta se inclina hacia quien juega, para que se le vea la boca y lo que cae adentro. */
const INCLINACION_EN_RADIANES = 0.35;
const DURACION_DEL_BRINCO_EN_MILISEGUNDOS = 300;
/** Qué tanto se aplasta la canasta al recibir algo, antes de recuperar su forma. */
const APLASTON_DEL_BRINCO = 0.14;
const DURACION_DEL_SALTO_EN_MILISEGUNDOS = 420;
/** Qué tan alto salta la canasta en el festejo, en unidades del mundo (el cielo mide 6 de alto). */
const ALTURA_DEL_SALTO = 0.9;
/**
 * Lo que la canasta se ve más ancha que su boca, en unidades del mundo: el borde grueso, su contorno y lo que
 * se ensancha al brincar. Se deja ese aire en cada orilla para que el cielo nunca la recorte.
 */
const AIRE_EN_LAS_ORILLAS = 0.25;

/** Por dónde entran las cosas a la canasta, en fracciones del cielo (igual que las cosas que caen). */
export interface BocaDeLaCanasta {
  readonly izquierda: number;
  readonly derecha: number;
  readonly altura: number;
}

export interface Canasta {
  /** Aplica el movimiento del teclado de los últimos `segundos`. */
  mover(segundos: number): void;
  boca(): BocaDeLaCanasta;
  /** El centro de la boca en el mundo de la escena: de ahí sale el confeti de un chile atrapado. */
  centroDeLaBoca(): Vector3;
  /** Un brinco de gusto (al atrapar) o un rebote (cuando cae un estorbo). Termina cuando la canasta recupera su forma. */
  brincar(): Promise<void>;
  /** Un salto de verdad, despegándose del piso, y al caer se aplasta: el festejo del final. */
  saltar(): Promise<void>;
}

/** Pone la canasta en el cielo. Deja de escuchar al jugador cuando se dispara `senalDeLaFase`. */
export function crearCanasta(marco: Marco, cielo: Cielo, senalDeLaFase: AbortSignal): Canasta {
  const figura = crearFiguraDeCanasta();
  figura.scale.setScalar(TAMANO_DE_LA_CANASTA);
  figura.rotation.x = INCLINACION_EN_RADIANES;
  cielo.escena3d.mundo.add(figura);

  /** Dónde está el centro de la canasta a lo ancho del cielo, de 0 a 1. */
  let centro = 0.5;
  /** -1 mientras se aprieta la flecha izquierda, 1 con la derecha, 0 si ninguna. */
  let direccionDelTeclado = 0;

  /** Lo que mide media boca de la canasta, como fracción del ancho del cielo. */
  const mediaCanasta = (): number => (ANCHO_DE_LA_BOCA_DE_LA_CANASTA * TAMANO_DE_LA_CANASTA) / 2 / cielo.ancho();

  /** Lo más cerca de una orilla que puede quedar el centro de la canasta, como fracción del ancho del cielo. */
  const orillaDelCentro = (): number => mediaCanasta() + AIRE_EN_LAS_ORILLAS / cielo.ancho();

  const ponerEn = (nuevoCentro: number): void => {
    // La canasta nunca se sale del cielo, ni con su borde: su centro se queda lejos de cada orilla.
    centro = Math.min(1 - orillaDelCentro(), Math.max(orillaDelCentro(), nuevoCentro));
    figura.position.copy(cielo.lugar(centro, ALTURA_DE_LA_BASE));
  };
  /** La boca está arriba de la base lo que mide la canasta de alto, pasado a fracción del cielo. */
  const alturaDeLaBoca = (): number => ALTURA_DE_LA_BASE - (ALTO_DE_LA_CANASTA * TAMANO_DE_LA_CANASTA) / ALTO_DEL_CIELO;

  // Si la pantalla cambia de tamaño, la canasta se vuelve a acomodar en su lugar.
  cielo.escena3d.alCambiarDeTamano(() => ponerEn(centro));

  const seguirAlDedo = (evento: PointerEvent): void => {
    const orillas = cielo.elemento.getBoundingClientRect();
    ponerEn((evento.clientX - orillas.left) / orillas.width);
  };
  // Se escucha en toda el área (no solo en el cielo) para que el dedo pueda pasar por encima de Doña Igu.
  marco.area.addEventListener('pointermove', seguirAlDedo, { signal: senalDeLaFase });
  marco.area.addEventListener('pointerdown', seguirAlDedo, { signal: senalDeLaFase });

  const alCambiarUnaTecla = (evento: KeyboardEvent, apretada: boolean): void => {
    // A y D, igual que las flechas: son las teclas con que Pardi camina en el mercado.
    const direccion = direccionDeLaTecla(evento);
    if (direccion === undefined || direccion.x === 0) return;
    evitarQueLaFlechaDesliceLaPagina(evento);
    if (apretada) {
      direccionDelTeclado = direccion.x;
    } else if (direccionDelTeclado === direccion.x) {
      direccionDelTeclado = 0;
    }
  };
  document.addEventListener('keydown', (evento) => alCambiarUnaTecla(evento, true), { signal: senalDeLaFase });
  document.addEventListener('keyup', (evento) => alCambiarUnaTecla(evento, false), { signal: senalDeLaFase });

  const brincar = (): Promise<void> =>
    animarDurante(marco, DURACION_DEL_BRINCO_EN_MILISEGUNDOS, (avance) => {
      // Se aplasta y se recupera: el seno va de 0 a 1 y de vuelta a 0.
      const aplaston = APLASTON_DEL_BRINCO * Math.sin(avance * Math.PI);
      figura.scale.set(TAMANO_DE_LA_CANASTA * (1 + aplaston), TAMANO_DE_LA_CANASTA * (1 - aplaston), TAMANO_DE_LA_CANASTA);
    });

  return {
    mover(segundos) {
      if (direccionDelTeclado === 0) return;
      ponerEn(centro + direccionDelTeclado * AVANCE_CON_TECLADO_POR_SEGUNDO * segundos);
    },
    boca() {
      return { izquierda: centro - mediaCanasta(), derecha: centro + mediaCanasta(), altura: alturaDeLaBoca() };
    },
    centroDeLaBoca() {
      return cielo.lugar(centro, alturaDeLaBoca());
    },
    brincar,
    async saltar() {
      const piso = cielo.lugar(centro, ALTURA_DE_LA_BASE).y;
      await animarDurante(marco, DURACION_DEL_SALTO_EN_MILISEGUNDOS, (avance) => {
        // Una parábola: `avance * (1 - avance)` vale 0 al despegar y al caer, y lo más a la mitad.
        figura.position.y = piso + ALTURA_DEL_SALTO * 4 * avance * (1 - avance);
      });
      figura.position.y = piso;
      await brincar();
    },
  };
}
