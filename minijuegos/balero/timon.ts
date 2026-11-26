// El «timón» del balero: sigue el dedo (o el ratón, o las flechas del teclado) para saber cuánto quiere
// mover el palito hacia los lados quien juega mientras el barrilito va por el aire.
//
// El movimiento se cuenta desde donde estaba el dedo al lanzar, no desde el palito: así no hace falta
// tocar justo encima del balero (el dedo lo taparía) y un toque sin deslizar deja el palito en su lugar.

const TECLA_A_LA_IZQUIERDA = 'ArrowLeft';
const TECLA_A_LA_DERECHA = 'ArrowRight';
/** Cuánto mueve el palito cada toque de flecha, en unidades del mundo. */
const PASO_DE_UNA_FLECHA = 0.3;

export interface Timon {
  /** A partir de este momento, `desvio` cuenta desde donde está el dedo ahora. */
  empezar(): void;
  /** Cuánto se ha movido el dedo desde `empezar`, en unidades del mundo: positivo a la derecha, negativo a la izquierda. */
  desvio(): number;
}

/**
 * `zonaDeToque` es donde se escucha el dedo. `unidadesPorPixel` dice cuánto del mundo abarca un píxel
 * de la pantalla (cambia si la pantalla cambia de tamaño, por eso es una función).
 */
export function crearTimon(zonaDeToque: HTMLElement, unidadesPorPixel: () => number, senal: AbortSignal): Timon {
  /** Dónde está el dedo, de izquierda a derecha, en píxeles. No se sabe hasta el primer toque o movimiento. */
  let xDelDedo: number | undefined;
  let xDelDedoAlEmpezar: number | undefined;
  let desvioConFlechas = 0;

  const seguirAlDedo = (evento: PointerEvent): void => {
    xDelDedo = evento.clientX;
  };
  zonaDeToque.addEventListener('pointerdown', seguirAlDedo, { signal: senal });
  zonaDeToque.addEventListener('pointermove', seguirAlDedo, { signal: senal });

  document.addEventListener(
    'keydown',
    (evento) => {
      if (evento.key === TECLA_A_LA_IZQUIERDA) {
        desvioConFlechas -= PASO_DE_UNA_FLECHA;
      }
      if (evento.key === TECLA_A_LA_DERECHA) {
        desvioConFlechas += PASO_DE_UNA_FLECHA;
      }
    },
    { signal: senal },
  );

  return {
    empezar() {
      xDelDedoAlEmpezar = xDelDedo;
      desvioConFlechas = 0;
    },
    desvio() {
      if (xDelDedo === undefined || xDelDedoAlEmpezar === undefined) return desvioConFlechas;
      return (xDelDedo - xDelDedoAlEmpezar) * unidadesPorPixel() + desvioConFlechas;
    },
  };
}
