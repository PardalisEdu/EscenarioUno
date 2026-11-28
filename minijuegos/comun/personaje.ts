// Un personaje que mira el minijuego desde un lado y reacciona: cambia un momento a su dibujo de «gesto»
// (Don Guajo levanta el ala, Bobby se pone feliz) y luego vuelve solo al de reposo.
//
// Está vivo, como en el mercado: el motor anima sus cuadros (`assets.animar`). En reposo respira y parpadea
// con su `spr_<quien>`; mientras habla mueve la boca con su `<quien>_habla`. Además se mece apenas al hablar,
// para que se note quién está hablando aunque su boca sea chiquita en la pantalla.

import type { AnimacionDeImagen, ContextoDeMinijuego } from '../../motor.ts';
import { crearImagen, esperar } from './piezas.ts';

/** Cuánto dura un gesto si quien lo pide no dice otra cosa. */
const DURACION_DEL_GESTO_EN_MILISEGUNDOS = 1500;
/** La clase que lo mece mientras habla (está en comun/minijuegos.css). */
const CLASE_MIENTRAS_HABLA = 'mj-personaje-hablando';

export interface DibujosDelPersonaje {
  /** Clave de su animación normal (respira y parpadea), por ejemplo `spr_tepo`. */
  readonly reposo: string;
  /** Clave del dibujo cuando reacciona. */
  readonly gesto: string;
  /** Clave de su animación de hablar (`<quien>_habla`). Si no se da, al hablar pone su `gesto`. */
  readonly habla?: string;
}

export interface Personaje {
  /** La imagen del personaje, para acomodarla o animarla desde fuera. */
  readonly elemento: HTMLImageElement;
  /** Enseña un dibujo de gesto (el suyo, si no se pide otro) un momento y luego regresa solo al de reposo. */
  gesticular(gesto?: string, milisegundos?: number): Promise<void>;
  /** Mueve la boca y se mece mientras la promesa no termine (por ejemplo, mientras dice algo). */
  hablarMientras<Valor>(promesa: Promise<Valor>): Promise<Valor>;
}

export function crearPersonaje(
  contexto: ContextoDeMinijuego,
  dibujos: DibujosDelPersonaje,
  clase: string,
  padre: HTMLElement,
): Personaje {
  const imagen = crearImagen(contexto, dibujos.reposo, clase, padre);
  const dibujoDeHablar = dibujos.habla ?? dibujos.gesto;
  precargarCuadros(contexto, [dibujos.reposo, dibujos.gesto, dibujoDeHablar]);
  // La animación se detiene sola al cerrarse el minijuego; la señal la detiene también si el minijuego
  // la quiere soltar antes (por ejemplo, al pasar de una pantalla a otra).
  const animacion: AnimacionDeImagen = contexto.assets.animar(imagen, dibujos.reposo, contexto.senal);
  // Cada gesto toma un turno: el que termina solo regresa al reposo si nadie más empezó otro mientras tanto.
  let turnoDelGesto = 0;

  const empezarGesto = (gesto: string): number => {
    turnoDelGesto += 1;
    animacion.cambiar(gesto);
    return turnoDelGesto;
  };
  const terminarGesto = (miTurno: number): void => {
    if (miTurno !== turnoDelGesto) return;
    imagen.classList.remove(CLASE_MIENTRAS_HABLA);
    animacion.cambiar(dibujos.reposo);
  };

  return {
    elemento: imagen,
    async gesticular(gesto = dibujos.gesto, milisegundos = DURACION_DEL_GESTO_EN_MILISEGUNDOS) {
      const miTurno = empezarGesto(gesto);
      imagen.classList.remove(CLASE_MIENTRAS_HABLA);
      await esperar(milisegundos, contexto.senal);
      terminarGesto(miTurno);
    },
    async hablarMientras(promesa) {
      const miTurno = empezarGesto(dibujoDeHablar);
      imagen.classList.add(CLASE_MIENTRAS_HABLA);
      try {
        return await promesa;
      } finally {
        terminarGesto(miTurno);
      }
    },
  };
}

/**
 * Pide al navegador todos los cuadros de antemano: sin esto, la primera vez que el personaje abre la boca
 * se vería un instante vacío mientras llega el dibujo.
 */
export function precargarCuadros(contexto: ContextoDeMinijuego, claves: readonly string[]): void {
  const direcciones = new Set(claves.flatMap((clave) => contexto.assets.cuadros(clave).urls));
  for (const direccion of direcciones) {
    new Image().src = direccion;
  }
}
