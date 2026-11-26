// La canasta del minijuego «Chiles»: una figura con volumen que sigue al dedo o al ratón (arrastrando o solo
// moviendo) y también se mueve con las flechas izquierda y derecha.

import { animarDurante } from '../comun/animar-durante.ts';
import { ALTO_DE_LA_CANASTA, ANCHO_DE_LA_BOCA_DE_LA_CANASTA, crearCanasta as crearFiguraDeCanasta } from '../comun/modelos/canasta.ts';
import type { Marco } from '../comun/marco.ts';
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
  /** Un brinco de gusto (al atrapar) o un rebote (cuando cae un estorbo). */
  brincar(): void;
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

  const ponerEn = (nuevoCentro: number): void => {
    // La canasta nunca se sale del cielo: su centro se queda a media canasta de cada orilla.
    centro = Math.min(1 - mediaCanasta(), Math.max(mediaCanasta(), nuevoCentro));
    figura.position.copy(cielo.lugar(centro, ALTURA_DE_LA_BASE));
  };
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
    if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return;
    evento.preventDefault(); // para que la página no se deslice con las flechas
    const direccionDeLaTecla = evento.key === 'ArrowLeft' ? -1 : 1;
    if (apretada) {
      direccionDelTeclado = direccionDeLaTecla;
    } else if (direccionDelTeclado === direccionDeLaTecla) {
      direccionDelTeclado = 0;
    }
  };
  document.addEventListener('keydown', (evento) => alCambiarUnaTecla(evento, true), { signal: senalDeLaFase });
  document.addEventListener('keyup', (evento) => alCambiarUnaTecla(evento, false), { signal: senalDeLaFase });

  return {
    mover(segundos) {
      if (direccionDelTeclado === 0) return;
      ponerEn(centro + direccionDelTeclado * AVANCE_CON_TECLADO_POR_SEGUNDO * segundos);
    },
    boca() {
      // La boca está arriba de la base lo que mide la canasta de alto, pasado a fracción del cielo.
      const altura = ALTURA_DE_LA_BASE - (ALTO_DE_LA_CANASTA * TAMANO_DE_LA_CANASTA) / ALTO_DEL_CIELO;
      return { izquierda: centro - mediaCanasta(), derecha: centro + mediaCanasta(), altura };
    },
    brincar() {
      void animarDurante(DURACION_DEL_BRINCO_EN_MILISEGUNDOS, marco.senal, (avance) => {
        // Se aplasta y se recupera: el seno va de 0 a 1 y de vuelta a 0.
        const aplaston = APLASTON_DEL_BRINCO * Math.sin(avance * Math.PI);
        figura.scale.set(TAMANO_DE_LA_CANASTA * (1 + aplaston), TAMANO_DE_LA_CANASTA * (1 - aplaston), TAMANO_DE_LA_CANASTA);
      });
    },
  };
}
