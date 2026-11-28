// La interfaz del sitio, encima del juego: la lista del mandado, el monedero, las estrellas, el cuaderno
// de palabras y la pantalla del final. El motor no dibuja nada de esto: solo avisa con eventos.
//
// Se ve solo en el mercado, y se esconde durante las cinemáticas y los minijuegos para no estorbar.
// Lo que cambia mientras está escondida (una compra, estrellas, una palabra) se festeja cuando vuelve a verse:
// la interfaz muestra siempre lo último que se alcanzó a ver, y al reaparecer pasa a lo de ahora con brincos.

import { crearCuadernoDePalabras } from './cuaderno-de-palabras.ts';
import { crear, crearDibujoDeCosa, reiniciarAnimacion, tocarSonido } from './elementos.ts';
import { leerEstadoDelMercado, leerEstrellas, leerFlor, NIVEL_DEL_MERCADO } from './estado-del-mercado.ts';
import type { EstadoDelMercado } from './estado-del-mercado.ts';
import { crearListaDelMandado } from './lista-del-mandado.ts';
import { mostrarPantallaDelFinal } from './pantalla-del-final.ts';
import type { PantallaDelFinal } from './pantalla-del-final.ts';
import type { Juego } from '../motor.ts';

export interface Interfaz {
  mostrarElFinal(): void;
  destruir(): void;
}

/** La cinemática del mercado en la que Pardi y Bobby dicen qué falta (la lanza un toque en la lista). */
const CINEMATICA_DE_PISTA = 'pista';
/** Cuánto se espera al reaparecer antes de festejar: lo que tarda la interfaz en volver a verse. */
const ESPERA_AL_REAPARECER_EN_MILISEGUNDOS = 350;
/** Si en la misma vuelta hay palomitas y estrellas, las estrellas esperan un poco: así se notan las dos. */
const PAUSA_ANTES_DE_LAS_ESTRELLAS_EN_MILISEGUNDOS = 450;

export function crearInterfaz(elemento: HTMLElement, juego: Juego): Interfaz {
  const tablero = crear('div', 'hud', elemento);
  const lista = crearListaDelMandado(tablero, () => pedirPista());

  const derecha = crear('div', 'hud-derecha', tablero);
  const monedero = crear('div', 'hud-pastilla', derecha);
  crearDibujoDeCosa('item_moneda10', 'hud-pastilla-dibujo', monedero);
  const dinero = crear('span', 'hud-pastilla-numero', monedero);
  const estrellero = crear('div', 'hud-pastilla hud-pastilla-estrellas', derecha);
  crearDibujoDeCosa('item_estrella', 'hud-pastilla-dibujo', estrellero);
  const estrellas = crear('span', 'hud-pastilla-numero', estrellero);
  const cuaderno = crearCuadernoDePalabras(derecha);
  // Un botón tocado con el dedo o el ratón no se queda con el foco: si no, la barra espaciadora (que en el
  // juego sigue el diálogo) también lo volvería a oprimir. Con teclado (`detail` 0) el foco se queda.
  tablero.addEventListener('click', (evento) => {
    const enfocado = document.activeElement;
    if (evento.detail > 0 && enfocado instanceof HTMLElement && tablero.contains(enfocado)) enfocado.blur();
  });

  let hayCinematica = false;
  let hayMinijuego = false;
  let pistaEnCurso = false;
  let seVeia = false;
  let hayPalabraNueva = false;
  /** Lo que la interfaz está enseñando. `undefined` fuera del mercado: al entrar se pinta sin festejar. */
  let mostrado: EstadoDelMercado | undefined;
  let final: PantallaDelFinal | undefined;
  const temporizadores = new Set<ReturnType<typeof setTimeout>>();
  let festejoPendiente: ReturnType<typeof setTimeout> | undefined;

  const despues = (milisegundos: number, funcion: () => void): ReturnType<typeof setTimeout> => {
    const temporizador = setTimeout(() => {
      temporizadores.delete(temporizador);
      funcion();
    }, milisegundos);
    temporizadores.add(temporizador);
    return temporizador;
  };

  const seVeAhora = (): boolean => juego.nivel === NIVEL_DEL_MERCADO && !hayCinematica && !hayMinijuego;

  const pintar = (estado: EstadoDelMercado): void => {
    lista.actualizar(estado.conseguido);
    estrellas.textContent = String(estado.estrellas);
    dinero.textContent = `$${estado.dinero}`;
  };

  /** Pasa de lo que se estaba enseñando a lo de ahora, con un brinco o un sonido para cada cambio. */
  const festejarLosCambios = (): void => {
    festejoPendiente = undefined;
    if (!seVeAhora() || mostrado === undefined) return;
    const antes = mostrado;
    const ahora = leerEstadoDelMercado(juego);
    mostrado = ahora;
    pintar(ahora);

    const nuevos = new Set([...ahora.conseguido].filter((objetivo) => !antes.conseguido.has(objetivo)));
    if (nuevos.size > 0) {
      lista.festejar(nuevos);
      tocarSonido('sfx_pop');
    }
    if (ahora.dinero !== antes.dinero) reiniciarAnimacion(monedero, 'hud-brinco');
    const estrellasGanadas = ahora.estrellas - antes.estrellas;
    if (estrellasGanadas > 0) {
      const pausa = nuevos.size > 0 ? PAUSA_ANTES_DE_LAS_ESTRELLAS_EN_MILISEGUNDOS : 0;
      estrellas.textContent = String(antes.estrellas);
      despues(pausa, () => festejarEstrellas(ahora.estrellas, estrellasGanadas));
    }
    if (hayPalabraNueva) {
      hayPalabraNueva = false;
      cuaderno.brincar();
    }
  };

  const festejarEstrellas = (total: number, ganadas: number): void => {
    estrellas.textContent = String(total);
    reiniciarAnimacion(estrellero, 'hud-brinco');
    const mas = crear('span', 'hud-mas', estrellero);
    mas.textContent = `+${ganadas}`;
    mas.addEventListener('animationend', () => mas.remove(), { once: true });
    tocarSonido('sfx_estrella');
  };

  const actualizar = (): void => {
    const seVe = seVeAhora();
    tablero.classList.toggle('hud-escondido', !seVe);
    if (juego.nivel !== NIVEL_DEL_MERCADO) {
      mostrado = undefined;
      seVeia = seVe;
      return;
    }
    // La primera vez en el mercado (o al volver de otro nivel) se pinta tal cual: no hay nada que festejar.
    if (mostrado === undefined) {
      mostrado = leerEstadoDelMercado(juego);
      pintar(mostrado);
      seVeia = seVe;
      return;
    }
    if (!seVe) {
      // Se volvió a esconder antes del festejo: se guarda para cuando reaparezca.
      seVeia = false;
      if (festejoPendiente !== undefined) {
        clearTimeout(festejoPendiente);
        temporizadores.delete(festejoPendiente);
        festejoPendiente = undefined;
      }
      return;
    }
    if (festejoPendiente !== undefined) return; // ya viene un festejo, y leerá lo más nuevo
    if (!seVeia) {
      seVeia = true;
      festejoPendiente = despues(ESPERA_AL_REAPARECER_EN_MILISEGUNDOS, festejarLosCambios);
      return;
    }
    festejarLosCambios();
  };

  /** Un toque en la lista: Pardi y Bobby dicen qué falta. Solo con el mercado a la vista y sin otra escena. */
  const pedirPista = (): void => {
    if (!seVeAhora() || pistaEnCurso) return;
    pistaEnCurso = true;
    juego
      .reproducir(CINEMATICA_DE_PISTA)
      .catch((error) => console.warn('[escenario-uno] no se pudo decir qué falta:', error))
      .finally(() => {
        pistaEnCurso = false;
      });
  };

  const dejarDeEscuchar = [
    juego.on('cinematica', (cinematica) => {
      hayCinematica = cinematica.fase === 'inicio';
      if (hayCinematica) cuaderno.cerrar();
      actualizar();
    }),
    // Un minijuego ocupa toda la pantalla, pero se dibuja debajo de esta interfaz: mientras dura, se esconde.
    juego.on('minijuego', (minijuego) => {
      hayMinijuego = minijuego.fase === 'inicio';
      if (hayMinijuego) cuaderno.cerrar();
      actualizar();
    }),
    // El motor avisa de cada cambio (el dinero al pagar, un objetivo, las estrellas), pero no al empezar
    // un nivel: por eso también se pinta al cambiar de nivel y una vez al crear la interfaz.
    juego.on('estado', actualizar),
    juego.on('nivel', actualizar),
    juego.on('palabra', (palabra) => {
      cuaderno.agregar(palabra);
      hayPalabraNueva = true;
      actualizar();
    }),
  ];
  actualizar();

  return {
    mostrarElFinal() {
      tablero.classList.add('hud-escondido');
      cuaderno.cerrar();
      // Una copia de las palabras: las guardadas se borran en cuanto llega el final.
      final = mostrarPantallaDelFinal(elemento, {
        estrellas: leerEstrellas(juego),
        flor: leerFlor(juego),
        palabras: [...cuaderno.palabras],
        alJugarOtraVez: () => {
          final?.destruir();
          // Empezar de nuevo es recargar la página sin partida guardada (ya se borró al llegar al final).
          location.assign(location.pathname);
        },
      });
    },
    destruir() {
      for (const dejar of dejarDeEscuchar) {
        dejar();
      }
      for (const temporizador of temporizadores) {
        clearTimeout(temporizador);
      }
      cuaderno.destruir();
      final?.destruir();
      tablero.remove();
    },
  };
}
