// El anfitrión del Escenario Uno: enseña la pantalla de inicio, crea el juego con el motor, le entrega los
// minijuegos y decide lo que el motor deja en manos del sitio: guardar la partida, el botón de la bocina,
// pausar con el teléfono de pie, dibujar la lista del mandado y mostrar el final.
// (Con la pestaña escondida pausa el propio motor: la opción `pausarAlOcultar` viene prendida.)
//
// Direcciones útiles mientras se desarrolla:
//   /?nivel=mercado            entra directo a un nivel (casa, mercado o comedor)
//   /?nivel=mercado&depurar    además muestra las guías del mapa y activa la cámara libre (tecla C)
//   /?minijuego=Balero         abre un minijuego solo (ver interfaz/probar-minijuego.ts)
//   /?nueva                    olvida la partida y las palabras guardadas y empieza de cero

import { crearBotonDeSonido } from './interfaz/boton-de-sonido.ts';
import { borrarPalabrasGuardadas } from './interfaz/cuaderno-de-palabras.ts';
import { crearPantallaDeCarga } from './interfaz/pantalla-de-carga.ts';
import { mostrarPantallaDeInicio } from './interfaz/pantalla-de-inicio.ts';
import { borrarPartida, guardarPartida, leerPartidaGuardada } from './interfaz/partida-guardada.ts';
import { pausarConElTelefonoDePie } from './interfaz/pausa-automatica.ts';
import { crearInterfaz } from './interfaz/interfaz.ts';
import { probarMinijuego } from './interfaz/probar-minijuego.ts';
import { callarLaVozSinJuego, conectarSonidoAlJuego, desconectarSonidoDelJuego } from './interfaz/sonido.ts';
import { MINIJUEGOS } from './minijuegos/todos.ts';
import { crearEscenario } from './motor.ts';

const NIVELES = {
  casa: '/niveles/casa/nivel.json',
  mercado: '/niveles/mercado/nivel.json',
  comedor: '/niveles/comedor/nivel.json',
};
const NIVEL_INICIAL = 'casa';
/** El destino con el que termina el último nivel. No es un nivel: aquí se muestra la pantalla del final. */
const DESTINO_DEL_FINAL = 'Fin';
const NIVEL_DEL_MERCADO = 'mercado';
/** La cinemática del mercado que da la bienvenida de vuelta a una partida guardada (si el nivel la tiene). */
const CINEMATICA_DE_BIENVENIDA = 'de_vuelta';
/**
 * La música va un poco más bajita que lo demás, para que las voces (lo único que explica qué hacer) resalten.
 * El motor ya la toca a 0.35 de su volumen; medidas con ffmpeg, `mus_mercado` y `mus_fiesta` quedan así unos
 * 15 dB por debajo de la voz. Más bajo que esto la fiesta del final casi no se oye en una tableta.
 */
const VOLUMEN_DE_LA_MUSICA = 0.8;

const elementoDelJuego = document.querySelector<HTMLElement>('#juego');
const elementoDeLaInterfaz = document.querySelector<HTMLElement>('#interfaz');
const aviso = document.querySelector<HTMLElement>('#aviso');
const elementoDeCarga = document.querySelector<HTMLElement>('#cargando');
const barraDeCarga = document.querySelector<HTMLElement>('#cargando-avance');
if (elementoDelJuego === null || elementoDeLaInterfaz === null || aviso === null) {
  throw new Error('a la página le falta el elemento #juego, #interfaz o #aviso');
}
if (elementoDeCarga === null || barraDeCarga === null) {
  throw new Error('a la página le falta el elemento #cargando o #cargando-avance');
}
const pantallaDeCarga = crearPantallaDeCarga(elementoDeCarga, barraDeCarga);

// El juego se destruye al cerrar la página. Si el navegador la guarda y la regresa con «atrás» (pasa mucho en
// las tabletas), volvería muerta: entonces se carga de nuevo, y sigue desde la partida guardada.
addEventListener('pageshow', (evento) => {
  if (evento instanceof PageTransitionEvent && evento.persisted) location.reload();
});

const direccion = new URLSearchParams(location.search);
const minijuegoPorProbar = direccion.get('minijuego');

if (minijuegoPorProbar !== null) {
  pantallaDeCarga.quitar();
  await abrirMesaDePruebas(elementoDelJuego, minijuegoPorProbar);
} else {
  await empezarElJuego({ juego: elementoDelJuego, interfaz: elementoDeLaInterfaz, aviso, inicio: elementoDeCarga });
}

/** Los lugares de la página donde va cada cosa. */
interface LugaresDeLaPagina {
  readonly juego: HTMLElement;
  readonly interfaz: HTMLElement;
  readonly aviso: HTMLElement;
  /** La pantalla de inicio, que también es la de carga. */
  readonly inicio: HTMLElement;
}

async function empezarElJuego(lugares: LugaresDeLaPagina): Promise<void> {
  // La bocina va suelta en la página (no dentro de la interfaz): se ve desde la pantalla de inicio.
  const bocina = crearBotonDeSonido(document.body);
  if (direccion.has('nueva')) {
    olvidarLaAventura();
    // Se quita de la dirección: si la página se recarga (al volver con «atrás» en una tableta), no debe
    // borrar otra vez la partida que se juegue desde aquí.
    direccion.delete('nueva');
    let nuevaDireccion = location.pathname;
    if (direccion.size > 0) nuevaDireccion += `?${direccion.toString()}`;
    history.replaceState(history.state, '', nuevaDireccion + location.hash);
  }
  const nivelPedido = leerNivelDeLaDireccion();
  // Si la dirección pide un nivel, se entra a ese sin la partida guardada (que podría nombrar otro).
  let partida = nivelPedido === undefined ? leerPartidaGuardada() : null;
  // Para desarrollar (`?nivel=`) no hay pantalla de inicio: el motor pone su botón de jugar.
  let iniciarCon: 'boton' | 'host' = 'boton';
  if (nivelPedido === undefined) {
    bocina.mostrar(true);
    const eleccion = await mostrarPantallaDeInicio(lugares.inicio, {
      hayPartida: partida !== null,
      senal: pantallaDeCarga.senal,
    });
    // Mientras carga, la bocina se va (la pantalla de inicio se queda solo con su barra) y se calla el saludo.
    bocina.mostrar(false);
    callarLaVozSinJuego();
    if (eleccion === 'nueva') {
      olvidarLaAventura();
      partida = null;
    }
    // El toque en la pantalla de inicio ya desbloqueó el audio.
    iniciarCon = 'host';
  }

  try {
    const juego = await crearEscenario(lugares.juego, {
      niveles: NIVELES,
      nivel: nivelPedido ?? NIVEL_INICIAL,
      minijuegos: MINIJUEGOS,
      partida,
      iniciarCon,
      depurar: direccion.has('depurar'),
      alCargar: (progreso) => pantallaDeCarga.avanzar(progreso),
    });
    pantallaDeCarga.quitar();
    conectarSonidoAlJuego(juego);
    juego.ajustarVolumenes({ musica: VOLUMEN_DE_LA_MUSICA });
    const interfaz = crearInterfaz(lugares.interfaz, juego, bocina);
    const alCerrarLaPagina = new AbortController();
    pausarConElTelefonoDePie(juego, alCerrarLaPagina.signal);

    // De vuelta al mercado con una partida guardada: Pardi y Bobby recuerdan en qué iban.
    if (partida !== null && juego.nivel === NIVEL_DEL_MERCADO) {
      void juego.reproducir(CINEMATICA_DE_BIENVENIDA).catch((error) => console.warn('[escenario-uno] sin bienvenida:', error));
    }

    juego.on('guardar', (partidaNueva) => guardarPartida(partidaNueva));
    juego.on('salida', (destino) => {
      if (destino === DESTINO_DEL_FINAL) {
        // La aventura terminó: la próxima vez se empieza de nuevo. La pantalla del final se lleva su copia
        // de las palabras, y las guardadas se borran ya, por si cierran la página en el final.
        interfaz.mostrarElFinal();
        olvidarLaAventura();
      }
    });
    juego.on('error', (error) => console.error('[escenario-uno] el juego avisó de un error:', error.problemas));
    addEventListener(
      'pagehide',
      () => {
        alCerrarLaPagina.abort();
        interfaz.destruir();
        bocina.destruir();
        desconectarSonidoDelJuego();
        juego.destruir();
      },
      { once: true },
    );
  } catch (error) {
    // Un nivel mal escrito se explica en la propia página: cada problema en su línea.
    pantallaDeCarga.quitar();
    const problemas = error instanceof Error && 'problemas' in error ? error.problemas : undefined;
    lugares.aviso.hidden = false;
    lugares.aviso.textContent = Array.isArray(problemas) ? problemas.join('\n') : String(error);
    console.error(error);
  }
}

/** Borra la partida y las palabras guardadas: la siguiente aventura empieza limpia. */
function olvidarLaAventura(): void {
  borrarPartida();
  borrarPalabrasGuardadas();
}

async function abrirMesaDePruebas(lugarDelJuego: HTMLElement, nombre: string): Promise<void> {
  if (!Object.hasOwn(MINIJUEGOS, nombre)) {
    lugarDelJuego.textContent = `No existe el minijuego "${nombre}". Los que hay: ${Object.keys(MINIJUEGOS).join(', ')}`;
    return;
  }
  let config: unknown = {};
  const configDeLaDireccion = direccion.get('config');
  if (configDeLaDireccion !== null) {
    config = JSON.parse(configDeLaDireccion);
  }
  await probarMinijuego(lugarDelJuego, MINIJUEGOS[nombre]!, config); // `hasOwn` acaba de comprobar que existe
}

/** El nivel que pide la dirección de la página con `?nivel=...`, si es uno de los del escenario. */
function leerNivelDeLaDireccion(): string | undefined {
  const pedido = direccion.get('nivel');
  if (pedido === null || !Object.hasOwn(NIVELES, pedido)) return undefined;
  return pedido;
}
