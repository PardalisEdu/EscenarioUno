// La interfaz del sitio, encima del juego: la lista del mandado, el monedero, las estrellas, el cuaderno
// de palabras, la bocina y la pantalla del final. El motor no dibuja nada de esto: solo avisa con eventos.
//
// Se ve solo en el mercado. Se esconde durante las cinemáticas y los minijuegos, y durante un diálogo se
// encoge hacia su esquina y se desvanece (evento `dialogo`), para no tapar nunca un globo.
// Lo que cambia mientras no se ve completa (una compra, estrellas, una palabra) se festeja cuando vuelve:
// la interfaz muestra siempre lo último que se alcanzó a ver, y al reaparecer pasa a lo de ahora con una
// fila de festejos (`festejos-del-tablero.ts`). El evento `minijuego` de fin dice qué cambió el minijuego:
// con eso las monedas vuelan hacia el puesto y las estrellas desde la tarjeta del minijuego.

import type { BotonDeSonido } from './boton-de-sonido.ts';
import { crearCuadernoDePalabras } from './cuaderno-de-palabras.ts';
import { crear, crearDibujoDeCosa } from './elementos.ts';
import { leerEstadoDelMercado, leerEstrellas, leerFlor, NIVEL_DEL_MERCADO } from './estado-del-mercado.ts';
import type { EstadoDelMercado } from './estado-del-mercado.ts';
import {
  crearColaDeFestejos,
  festejoDeLaCompra,
  festejoDeLasEstrellas,
  festejoDelCuaderno,
  festejoDelPago,
} from './festejos-del-tablero.ts';
import { crearListaDelMandado } from './lista-del-mandado.ts';
import { mostrarPantallaDelFinal } from './pantalla-del-final.ts';
import type { PantallaDelFinal } from './pantalla-del-final.ts';
import type { AvisoDeMinijuego, Juego } from '../motor.ts';

export interface Interfaz {
  mostrarElFinal(): void;
  destruir(): void;
}

/** La cinemática del mercado en la que Pardi y Bobby dicen qué falta (la lanza un toque en la lista). */
const CINEMATICA_DE_PISTA = 'pista';
/** Cuánto se espera al reaparecer antes de festejar: lo que tarda el tablero en volver a verse (ver estilos.css). */
const ESPERA_AL_REAPARECER_EN_MILISEGUNDOS = 380;

/** Lo que cambió el último minijuego y todavía no se festeja. */
interface LoQueDioElMinijuego {
  dinero: boolean;
  estrellas: boolean;
}

export function crearInterfaz(elemento: HTMLElement, juego: Juego, bocina: BotonDeSonido): Interfaz {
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

  /**
   * Al empezar un diálogo o una escena, el tablero y la bocina sueltan el foco del teclado. El motor deja que
   * Enter y la barra espaciadora opriman el botón enfocado (así funcionan los del tablero), pero en una
   * plática esas teclas deben seguir a la siguiente línea, no volver a oprimir la lista o quitar el sonido.
   * Los lectores de pantalla no pierden nada: el globo del motor anuncia cada línea por su cuenta.
   */
  const soltarElFoco = (): void => {
    const enfocado = document.activeElement;
    if (enfocado instanceof HTMLElement && tablero.contains(enfocado)) enfocado.blur();
    bocina.soltarElFoco();
  };

  let hayCinematica = false;
  let hayMinijuego = false;
  let hayDialogo = false;
  let pistaEnCurso = false;
  let estabaDespejado = false;
  let hayPalabraNueva = false;
  const delMinijuego: LoQueDioElMinijuego = { dinero: false, estrellas: false };
  /** Lo que la interfaz está enseñando. `undefined` fuera del mercado: al entrar se pinta sin festejar. */
  let mostrado: EstadoDelMercado | undefined;
  let final: PantallaDelFinal | undefined;

  /** El tablero se ve (aunque esté encogido por un diálogo). */
  const seVeAhora = (): boolean =>
    juego.nivel === NIVEL_DEL_MERCADO && !hayCinematica && !hayMinijuego && final === undefined;
  /** El tablero se ve completo: ahí se festeja. */
  const estaDespejado = (): boolean => seVeAhora() && !hayDialogo;
  const cola = crearColaDeFestejos(estaDespejado);

  const pintar = (estado: EstadoDelMercado): void => {
    lista.actualizar(estado.conseguido);
    estrellas.textContent = String(estado.estrellas);
    dinero.textContent = `$${estado.dinero}`;
  };

  /** Pone en la fila un festejo por cada cosa que cambió desde lo que se estaba enseñando. */
  const festejarLosCambios = (): void => {
    if (mostrado === undefined) return;
    const antes = mostrado;
    const ahora = leerEstadoDelMercado(juego);
    mostrado = ahora;

    if (ahora.dinero !== antes.dinero) {
      cola.agregar(
        festejoDelPago({ monedero, numero: dinero, antes: antes.dinero, ahora: ahora.dinero, fueUnaCompra: delMinijuego.dinero }),
      );
    }
    const nuevos = new Set([...ahora.conseguido].filter((objetivo) => !antes.conseguido.has(objetivo)));
    if (nuevos.size > 0) {
      cola.agregar(festejoDeLaCompra(() => lista.actualizar(ahora.conseguido), () => lista.festejar(nuevos)));
    }
    if (ahora.estrellas > antes.estrellas) {
      cola.agregar(
        festejoDeLasEstrellas({
          estrellero,
          numero: estrellas,
          antes: antes.estrellas,
          ahora: ahora.estrellas,
          vienenDeUnMinijuego: delMinijuego.estrellas,
        }),
      );
    } else if (ahora.estrellas !== antes.estrellas) {
      // Menos estrellas no debería pasar, pero si pasa se pinta sin festejo.
      estrellas.textContent = String(ahora.estrellas);
    }
    if (hayPalabraNueva) {
      hayPalabraNueva = false;
      cola.agregar(festejoDelCuaderno(() => cuaderno.brincar()));
    }
    delMinijuego.dinero = false;
    delMinijuego.estrellas = false;
  };

  const actualizar = (): void => {
    const seVe = seVeAhora();
    tablero.classList.toggle('hud-escondido', !seVe);
    tablero.classList.toggle('hud-en-dialogo', seVe && hayDialogo);
    // La bocina también se queda en la pantalla del final, donde sigue la música de fiesta.
    bocina.mostrar(seVe || final !== undefined);
    if (juego.nivel !== NIVEL_DEL_MERCADO) {
      cola.terminarDeGolpe();
      mostrado = undefined;
      estabaDespejado = false;
      return;
    }
    // La primera vez en el mercado (o al volver de otro nivel) se pinta tal cual: no hay nada que festejar.
    if (mostrado === undefined) {
      mostrado = leerEstadoDelMercado(juego);
      pintar(mostrado);
      estabaDespejado = estaDespejado();
      return;
    }
    const despejado = estaDespejado();
    const acabaDeReaparecer = despejado && !estabaDespejado;
    estabaDespejado = despejado;
    // Escondido o encogido no se festeja: se guarda para cuando vuelva a verse completo.
    if (!despejado) return;
    festejarLosCambios();
    cola.continuar(acabaDeReaparecer ? ESPERA_AL_REAPARECER_EN_MILISEGUNDOS : 0);
  };

  /** Un toque en la lista: Pardi y Bobby dicen qué falta. Solo con el mercado a la vista y sin otra escena. */
  const pedirPista = (): void => {
    if (!estaDespejado() || pistaEnCurso) return;
    pistaEnCurso = true;
    juego
      .reproducir(CINEMATICA_DE_PISTA)
      .catch((error) => console.warn('[escenario-uno] no se pudo decir qué falta:', error))
      .finally(() => {
        pistaEnCurso = false;
      });
  };

  const alAvisarDeUnMinijuego = (aviso: AvisoDeMinijuego): void => {
    hayMinijuego = aviso.fase === 'inicio';
    if (aviso.fase === 'inicio') {
      cuaderno.cerrar();
    } else {
      // Llega con el estado ya cambiado: aquí se anota qué fue obra del minijuego, para festejarlo a su modo.
      if (Object.hasOwn(aviso.cambios, 'dinero')) delMinijuego.dinero = true;
      if (Object.hasOwn(aviso.cambios, 'estrellas')) delMinijuego.estrellas = true;
    }
    actualizar();
  };

  const dejarDeEscuchar = [
    juego.on('cinematica', (cinematica) => {
      hayCinematica = cinematica.fase === 'inicio';
      if (hayCinematica) {
        cuaderno.cerrar();
        soltarElFoco();
      }
      actualizar();
    }),
    // Un minijuego ocupa toda la pantalla, pero se dibuja debajo de esta interfaz: mientras dura, se esconde.
    juego.on('minijuego', alAvisarDeUnMinijuego),
    // Durante un diálogo el tablero se encoge y se desvanece: los globos pueden salir hasta arriba de la
    // pantalla. También con los comentarios de zona: su globo es igual de ancho y, en un teléfono acostado,
    // la lista tapaba el principio de la frase. Cada zona comenta a lo más cada 40 segundos: no parpadea.
    // Solo si alguien está repasando el cuaderno, un comentario no lo cierra: se oye y ya.
    juego.on('dialogo', (dialogo) => {
      if (dialogo.origen === 'comentario' && dialogo.fase === 'inicio' && cuaderno.estaAbierto()) return;
      hayDialogo = dialogo.fase === 'inicio';
      if (hayDialogo) {
        cuaderno.cerrar();
        soltarElFoco();
      }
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
      actualizar();
    },
    destruir() {
      for (const dejar of dejarDeEscuchar) {
        dejar();
      }
      cola.destruir();
      cuaderno.destruir();
      final?.destruir();
      tablero.remove();
    },
  };
}
