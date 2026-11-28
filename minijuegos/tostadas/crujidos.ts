// El «¡cronch!» de la bolsa elegida: cuando se jala muy rápido o choca, se cuartea una de sus tostadas.
//
// Nunca castiga: suena, se ve la grieta y alguien dice algo amable, pero la bolsa sigue su camino. Hay un respiro
// entre un cronch y otro (un solo golpe largo no rompe toda la bolsa) y un máximo: pase lo que pase, la bolsa
// llega con casi todas sus tostadas enteras.

import { brinquito } from '../comun/escena3d/movimientos.ts';
import type { Marco } from '../comun/marco.ts';
import type { BolsaDeTostadas } from './bolsa-de-tostadas.ts';

/** Más tostadas que estas no se rompen, por más que se jale o se choque. */
const CRUJIDOS_MAXIMOS = 2;
const RESPIRO_ENTRE_CRUJIDOS_EN_MILISEGUNDOS = 1000;
/** «¡Despacito!» se dice a lo más cada tanto, para no repetirlo a cada rato. */
const RESPIRO_ENTRE_AVISOS_EN_MILISEGUNDOS = 4500;
/** «¡Despacito!» es cortito: la boca se mueve poco. */
const DURACION_DE_DESPACITO_EN_MILISEGUNDOS = 700;

export interface Crujidos {
  /** Cuartea una tostada, si ya pasó el respiro desde la anterior y no se llegó al máximo. */
  crujir(): void;
  /** Avisa con cariño que vaya más despacio, antes de que algo truene. */
  avisar(): void;
  cuantos(): number;
}

/** `hablarConDonArmando` le mueve la boca a Don Armando mientras dice lo suyo. */
export function crearCrujidos(marco: Marco, bolsa: BolsaDeTostadas, hablarConDonArmando: (milisegundos?: number) => void): Crujidos {
  let cuantos = 0;
  let momentoDelUltimoCrujido = -Infinity;
  let momentoDelUltimoAviso = -Infinity;

  return {
    crujir() {
      const ahora = marco.milisegundosDeJuego();
      if (cuantos >= CRUJIDOS_MAXIMOS || ahora - momentoDelUltimoCrujido < RESPIRO_ENTRE_CRUJIDOS_EN_MILISEGUNDOS) return;
      if (!bolsa.romperUna()) return;
      cuantos += 1;
      momentoDelUltimoCrujido = ahora;
      momentoDelUltimoAviso = ahora;
      marco.sonarVariado('sfx_crujido');
      void brinquito(bolsa.figura, marco);
      hablarConDonArmando();
      if (cuantos === 1) {
        void marco.decirEnDosIdiomas('¡Cronch! Se cuarteó una. Más despacito.', 'crunchy!', { claveEs: 'vo_armando_se_cuarteo', claveEn: 'vo_bobby_crunchy' });
      } else {
        void marco.decir('¡Uy! Otra. Despacito, despacito.', 'es', 'vo_armando_otra');
      }
    },
    avisar() {
      const ahora = marco.milisegundosDeJuego();
      if (ahora - momentoDelUltimoAviso < RESPIRO_ENTRE_AVISOS_EN_MILISEGUNDOS) return;
      momentoDelUltimoAviso = ahora;
      hablarConDonArmando(DURACION_DE_DESPACITO_EN_MILISEGUNDOS);
      void marco.decirEnDosIdiomas('¡Despacito!', 'slowly!', { claveEs: 'vo_armando_despacito', claveEn: 'vo_bobby_slowly' });
    },
    cuantos: () => cuantos,
  };
}
