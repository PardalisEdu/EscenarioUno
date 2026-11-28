// Un personaje que mira el minijuego desde un lado y reacciona: cambia un momento a su dibujo de «gesto»
// (Don Guajo levanta el ala, Bobby se pone feliz, el vendedor habla) y luego vuelve solo al de reposo.
//
// Mientras habla, además de su dibujo de gesto se mece un poquito: el motor solo entrega el primer cuadro
// de cada animación, y sin ese movimiento parecería una foto que no dice nada.

import type { ContextoDeMinijuego } from '../../motor.ts';
import { crearImagen, esperar } from './piezas.ts';

/** Cuánto dura un gesto si quien lo pide no dice otra cosa. */
const DURACION_DEL_GESTO_EN_MILISEGUNDOS = 1500;
/** La clase que lo mece mientras habla (está en comun/minijuegos.css). */
const CLASE_MIENTRAS_HABLA = 'mj-personaje-hablando';

export interface DibujosDelPersonaje {
  /** Clave del dibujo normal. */
  readonly reposo: string;
  /** Clave del dibujo cuando reacciona o habla. */
  readonly gesto: string;
}

export interface Personaje {
  /** La imagen del personaje, para acomodarla o animarla desde fuera. */
  readonly elemento: HTMLImageElement;
  /** Enseña un dibujo de gesto (el suyo, si no se pide otro) un momento y luego regresa solo al de reposo. */
  gesticular(gesto?: string, milisegundos?: number): Promise<void>;
  /** Pone la cara de gesto y se mece mientras la promesa no termine (por ejemplo, mientras dice algo). */
  hablarMientras<Valor>(promesa: Promise<Valor>): Promise<Valor>;
}

export function crearPersonaje(
  contexto: ContextoDeMinijuego,
  dibujos: DibujosDelPersonaje,
  clase: string,
  padre: HTMLElement,
): Personaje {
  const imagen = crearImagen(contexto, dibujos.reposo, clase, padre);
  // Cada gesto toma un turno: el que termina solo regresa al reposo si nadie más empezó otro mientras tanto.
  let turnoDelGesto = 0;

  const empezarGesto = (gesto: string): number => {
    turnoDelGesto += 1;
    imagen.src = contexto.assets.url(gesto);
    return turnoDelGesto;
  };
  const terminarGesto = (miTurno: number): void => {
    if (miTurno !== turnoDelGesto) return;
    imagen.classList.remove(CLASE_MIENTRAS_HABLA);
    imagen.src = contexto.assets.url(dibujos.reposo);
  };

  return {
    elemento: imagen,
    async gesticular(gesto = dibujos.gesto, milisegundos = DURACION_DEL_GESTO_EN_MILISEGUNDOS) {
      const miTurno = empezarGesto(gesto);
      await esperar(milisegundos, contexto.senal);
      terminarGesto(miTurno);
    },
    async hablarMientras(promesa) {
      const miTurno = empezarGesto(dibujos.gesto);
      imagen.classList.add(CLASE_MIENTRAS_HABLA);
      try {
        return await promesa;
      } finally {
        terminarGesto(miTurno);
      }
    },
  };
}
