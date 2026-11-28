// El botón de la bocina: quita y pone el sonido de todo el juego (voces, música y efectos) con un toque.
// Solo lleva dibujo: la bocina con ondas cuando suena y con una tache cuando está callada. Va en la esquina de
// abajo a la izquierda, donde no estorba a la lista, al monedero, a los globos ni al botón de saltar del motor.
//
// Se ve en la pantalla de inicio, en el mercado y en la pantalla del final. Se esconde en las cinemáticas (ahí
// están las franjas de cine) y en los minijuegos, que ocupan toda la pantalla y ponen sus monedas y piezas
// también en esa esquina.

import { crearBoton, reiniciarAnimacion } from './elementos.ts';
import { ICONO_SONIDO_APAGADO, ICONO_SONIDO_PRENDIDO } from './iconos.ts';
import { alCambiarElSilencio, cambiarSilencio, estaSilenciado } from './sonido.ts';

export interface BotonDeSonido {
  /** Lo enseña o lo esconde (con un fundido corto). */
  mostrar(seVe: boolean): void;
  /**
   * Si la bocina tiene el foco (se oprimió con teclado), lo suelta. Se llama al empezar un diálogo o una
   * escena: ahí Enter y la barra espaciadora siguen la plática, y con el foco aquí quitarían el sonido.
   */
  soltarElFoco(): void;
  destruir(): void;
}

export function crearBotonDeSonido(padre: HTMLElement): BotonDeSonido {
  const cierre = new AbortController();
  const boton = crearBoton('bocina bocina-escondida', 'Sonido', padre);

  const pintar = (silenciado: boolean): void => {
    boton.innerHTML = silenciado ? ICONO_SONIDO_APAGADO : ICONO_SONIDO_PRENDIDO;
    boton.classList.toggle('bocina-callada', silenciado);
    boton.setAttribute('aria-label', silenciado ? 'Poner el sonido' : 'Quitar el sonido');
    boton.setAttribute('aria-pressed', String(silenciado));
  };
  pintar(estaSilenciado());
  alCambiarElSilencio(pintar, cierre.signal);

  boton.addEventListener(
    'click',
    (evento) => {
      cambiarSilencio(!estaSilenciado());
      reiniciarAnimacion(boton, 'bocina-tocada');
      // Tocado con el dedo o el ratón no se queda con el foco: la barra espaciadora sigue el diálogo del juego
      // y no debe volver a oprimir la bocina. Con teclado (`detail` 0) el foco se queda.
      if (evento.detail > 0) boton.blur();
    },
    { signal: cierre.signal },
  );

  return {
    mostrar(seVe) {
      boton.classList.toggle('bocina-escondida', !seVe);
    },
    soltarElFoco() {
      if (document.activeElement === boton) boton.blur();
    },
    destruir() {
      cierre.abort();
      boton.remove();
    },
  };
}
