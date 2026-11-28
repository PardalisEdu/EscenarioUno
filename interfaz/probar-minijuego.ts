// Mesa de pruebas: abre un minijuego solo, sin recorrer el nivel.
//   http://localhost:3000/?minijuego=Balero
//   http://localhost:3000/?minijuego=Cobro&config={"precio":15,"compra":"item_tostadas"}
//
// Le arma al minijuego lo mismo que le daría el motor (imágenes, voz, sonidos y estado), pero de mentiras:
// el estado empieza con 100 pesos y, al terminar, el resultado se muestra en la pantalla
// (las sumas y restas de `otorgar` se ven tal cual: aquí no hay motor que haga la cuenta).
// También le da un reloj del juego como el del motor: avanza cuadro por cuadro y se pausa como el juego de verdad,
// mientras la página no se ve o el teléfono está de pie (con el aviso de girarlo encima).

import { CONSULTA_DE_TELEFONO_DE_PIE } from './pausa-automatica.ts';
import type { AnimacionDeImagen, ContextoDeMinijuego, CuadrosDeAsset, ImagenAnimable, Minijuego, ValorDeEstado } from '../motor.ts';

/** Las carpetas de assets que usa el mercado, en el orden de su `nivel.json`. */
const CARPETAS_DE_ASSETS = ['/niveles/mercado/', '/niveles/comun/'];
const DINERO_DE_PRUEBA = 100;
const MILISEGUNDOS_POR_SEGUNDO = 1000;
/** Como en el motor: si el dispositivo se traba, un cuadro cuenta a lo más esto, para que el juego no dé un salto. */
const SEGUNDOS_MAXIMOS_POR_CUADRO = 0.1;

/** Los cuadros de cada asset de la mesa de pruebas: un asset fijo tiene uno solo y 0 cuadros por segundo. */
type CuadrosPorClave = Map<string, CuadrosDeAsset>;

export async function probarMinijuego(elemento: HTMLElement, minijuego: Minijuego, config: unknown): Promise<void> {
  const cuadrosPorClave = await leerLosCuadrosDeLosAssets();
  const direcciones = new Map([...cuadrosPorClave].map(([clave, cuadros]) => [clave, cuadros.urls[0] ?? '']));
  const estado: Record<string, ValorDeEstado> = { dinero: DINERO_DE_PRUEBA };
  const cierre = new AbortController();
  const reloj = crearRelojDeLaMesa(cierre.signal);

  const espacio = document.createElement('div');
  espacio.style.cssText = 'position:absolute; inset:0; display:grid;';
  const lugarDelMinijuego = document.createElement('div');
  lugarDelMinijuego.setAttribute('data-escenario-minijuego', '');
  espacio.append(lugarDelMinijuego);
  elemento.style.position = 'relative';
  elemento.append(espacio);

  const contexto: ContextoDeMinijuego = {
    elemento: lugarDelMinijuego,
    config,
    senal: cierre.signal,
    estado: {
      obtener: (nombre) => (Object.hasOwn(estado, nombre) ? estado[nombre] : undefined),
      cumple: (condicion) => Boolean(estado[condicion.replace(/^tengo /, '')]),
    },
    audio: {
      tocar(clave, opciones) {
        const direccion = direcciones.get(clave);
        if (direccion === undefined) {
          console.warn(`[prueba] no existe el sonido "${clave}"`);
          return;
        }
        // Como en el motor: el tono cambia la velocidad y, sin preservesPitch, también lo agudo del sonido.
        const sonido = new Audio(direccion);
        sonido.preservesPitch = false;
        sonido.playbackRate = opciones?.tono ?? 1;
        sonido.volume = opciones?.volumen ?? 1;
        void sonido.play().catch(() => {});
      },
      tocarTono(frecuenciaEnHertz, duracionEnSegundos) {
        console.log(`[prueba] tono de ${frecuenciaEnHertz} Hz por ${duracionEnSegundos} s`);
      },
      async decir(texto, idioma, _clave, quien) {
        // Como en el motor, en pausa no se habla: la frase espera a que se reanude.
        await esperarAQueSeReanude(reloj, cierre.signal);
        if (cierre.signal.aborted) return;
        // La mesa de pruebas no tiene los personajes del nivel: solo anota quién hablaría.
        console.log(`[prueba] voz (${idioma}${quien === undefined ? '' : `, ${quien}`}): ${texto}`);
        await decirConLaVozDelNavegador(texto, idioma);
      },
    },
    // Aquí el azar no se fija: cada prueba sale distinta, como en el juego sin la opción `semilla`.
    azar: () => Math.random(),
    assets: {
      url(clave) {
        const direccion = direcciones.get(clave);
        if (direccion === undefined) {
          console.warn(`[prueba] no existe el asset "${clave}"`);
          return '';
        }
        return direccion;
      },
      cuadros(clave) {
        return cuadrosPorClave.get(clave) ?? { urls: [], cuadrosPorSegundo: 0 };
      },
      animar(imagen, clave, senal) {
        return animarEnLaMesa(imagen, clave, { cuadrosPorClave, reloj, senal });
      },
    },
    get pausado() {
      return reloj.pausado;
    },
    alPausarOReanudar: (funcion, senal) => reloj.alPausarOReanudar(funcion, senal),
    enCadaCuadro: (funcion, senal) => reloj.enCadaCuadro(funcion, senal),
  };

  let resultado: unknown;
  try {
    resultado = await minijuego(contexto);
  } catch (error) {
    resultado = { exito: false, error: String(error) };
    console.error(error);
  }
  cierre.abort();
  espacio.remove();

  const informe = document.createElement('pre');
  informe.id = 'resultado-de-la-prueba';
  informe.style.cssText = 'margin:0; padding:24px; color:#fff6e0; font:18px/1.5 ui-monospace, monospace; white-space:pre-wrap;';
  informe.textContent = `El minijuego terminó con:\n${JSON.stringify(resultado, null, 2)}\n\nRecarga la página para jugarlo otra vez.`;
  elemento.append(informe);
}

/** Lo más que se espera a que una voz termine, por si el navegador nunca avisa del final. */
const ESPERA_MAXIMA_DE_UNA_VOZ_EN_MILISEGUNDOS = 6000;

/** Dice una frase y termina cuando acaba de hablar. Como en el motor, una frase nueva corta a la anterior. */
function decirConLaVozDelNavegador(texto: string, idioma: 'es' | 'en'): Promise<void> {
  if (!('speechSynthesis' in window)) return Promise.resolve();
  return new Promise((terminar) => {
    const frase = new SpeechSynthesisUtterance(texto);
    frase.lang = idioma === 'en' ? 'en-US' : 'es-MX';
    const limite = setTimeout(terminar, ESPERA_MAXIMA_DE_UNA_VOZ_EN_MILISEGUNDOS);
    const alAcabar = (): void => {
      clearTimeout(limite);
      terminar();
    };
    frase.onend = alAcabar;
    frase.onerror = alAcabar;
    speechSynthesis.cancel();
    speechSynthesis.speak(frase);
  });
}

/** El reloj del juego de la mesa de pruebas: lo que el contexto del motor ofrece con `pausado`, `alPausarOReanudar` y `enCadaCuadro`. */
type RelojDeLaMesa = Pick<ContextoDeMinijuego, 'pausado' | 'alPausarOReanudar' | 'enCadaCuadro'>;

/**
 * Un reloj como el del motor: llama a quien lo pida en cada cuadro con los segundos de juego desde el anterior.
 * Se pausa mientras la página no se ve (como `pausarAlOcultar`) o el teléfono está de pie (como `pausa-automatica.ts`),
 * y se apaga del todo con `cierre`.
 */
function crearRelojDeLaMesa(cierre: AbortSignal): RelojDeLaMesa {
  // Cada registro es un objeto propio: así la misma función puede pedirse dos veces y quitarse cada una por su lado.
  const enCadaCuadro: { readonly funcion: (segundos: number) => void }[] = [];
  const alPausarOReanudar: { readonly funcion: (pausado: boolean) => void }[] = [];
  const telefonoDePie = matchMedia(CONSULTA_DE_TELEFONO_DE_PIE);
  const debeEstarEnPausa = (): boolean => document.hidden || telefonoDePie.matches;
  let pausado = debeEstarEnPausa();
  let momentoAnterior: number | undefined;
  let cuadroPedido = requestAnimationFrame(avanzar);

  function avanzar(momento: number): void {
    const anterior = momentoAnterior ?? momento;
    momentoAnterior = momento;
    cuadroPedido = requestAnimationFrame(avanzar);
    if (pausado) return;
    const segundos = Math.min(SEGUNDOS_MAXIMOS_POR_CUADRO, (momento - anterior) / MILISEGUNDOS_POR_SEGUNDO);
    // Se recorre una copia: quien se llama puede quitarse a sí mismo.
    for (const registro of [...enCadaCuadro]) {
      registro.funcion(segundos);
    }
  }

  const revisarLaPausa = (): void => {
    if (debeEstarEnPausa() === pausado) return;
    pausado = !pausado;
    // Al volver, el primer cuadro no cuenta el rato que estuvo en pausa.
    momentoAnterior = undefined;
    for (const registro of [...alPausarOReanudar]) {
      registro.funcion(pausado);
    }
  };
  document.addEventListener('visibilitychange', revisarLaPausa, { signal: cierre });
  telefonoDePie.addEventListener('change', revisarLaPausa, { signal: cierre });
  cierre.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(cuadroPedido);
      enCadaCuadro.length = 0;
      alPausarOReanudar.length = 0;
    },
    { once: true },
  );

  return {
    get pausado() {
      return pausado;
    },
    alPausarOReanudar: (funcion, senal) => registrar(alPausarOReanudar, funcion, [cierre, senal]),
    enCadaCuadro: (funcion, senal) => registrar(enCadaCuadro, funcion, [cierre, senal]),
  };
}

/** Termina en cuanto el reloj no está en pausa (de inmediato, si no lo está) o se dispara `senal`. */
function esperarAQueSeReanude(reloj: RelojDeLaMesa, senal: AbortSignal): Promise<void> {
  if (!reloj.pausado || senal.aborted) return Promise.resolve();
  return new Promise((terminar) => {
    const fin = new AbortController();
    const terminarYa = (): void => {
      fin.abort();
      terminar();
    };
    senal.addEventListener('abort', terminarYa, { once: true, signal: fin.signal });
    reloj.alPausarOReanudar((pausado) => {
      if (!pausado) terminarYa();
    }, fin.signal);
  });
}

/** Agrega `funcion` a la lista hasta que se llame a la función que devuelve o se dispare alguna de las señales. */
function registrar<Funcion>(
  lista: { readonly funcion: Funcion }[],
  funcion: Funcion,
  senales: readonly (AbortSignal | undefined)[],
): () => void {
  const registro = { funcion };
  // Al quitarse, también se dejan de escuchar las señales: si no, cada espera dejaría un oyente en `cierre`.
  const baja = new AbortController();
  const quitar = (): void => {
    baja.abort();
    const lugar = lista.indexOf(registro);
    if (lugar >= 0) lista.splice(lugar, 1);
  };
  if (senales.some((senal) => senal?.aborted)) return quitar;
  lista.push(registro);
  for (const senal of senales) {
    senal?.addEventListener('abort', quitar, { once: true, signal: baja.signal });
  }
  return quitar;
}

/**
 * Anima una imagen como lo hace el motor: pasa sus cuadros al ritmo de su `fps`, con el reloj de la mesa (en pausa
 * se queda quieta), hasta que se cierra el minijuego, se dispara `senal` o se llama a `detener()`.
 */
function animarEnLaMesa(
  imagen: ImagenAnimable,
  clave: string,
  opciones: { readonly cuadrosPorClave: CuadrosPorClave; readonly reloj: RelojDeLaMesa; readonly senal: AbortSignal | undefined },
): AnimacionDeImagen {
  let dejarDeContar: (() => void) | undefined;
  let estaDetenida = false;

  const empezar = (claveNueva: string): void => {
    const cuadros = opciones.cuadrosPorClave.get(claveNueva);
    if (cuadros === undefined || cuadros.urls.length === 0) {
      console.warn(`[prueba] no existe la imagen "${claveNueva}"`);
      return;
    }
    dejarDeContar?.();
    let segundosAndando = 0;
    let cuadroPuesto = 0;
    imagen.src = cuadros.urls[0] ?? '';
    if (cuadros.cuadrosPorSegundo <= 0 || cuadros.urls.length < 2) return;
    dejarDeContar = opciones.reloj.enCadaCuadro((segundos) => {
      segundosAndando += segundos;
      const cuadroActual = Math.floor(segundosAndando * cuadros.cuadrosPorSegundo) % cuadros.urls.length;
      // Solo se cambia la dirección cuando toca otro cuadro: ponerla igual en cada cuadro la volvería a cargar.
      if (cuadroActual === cuadroPuesto) return;
      cuadroPuesto = cuadroActual;
      imagen.src = cuadros.urls[cuadroActual] ?? '';
    }, opciones.senal);
  };
  const detener = (): void => {
    estaDetenida = true;
    dejarDeContar?.();
  };

  opciones.senal?.addEventListener('abort', detener, { once: true });
  empezar(clave);
  return {
    cambiar: (claveNueva: string) => {
      if (!estaDetenida) empezar(claveNueva);
    },
    detener,
  };
}

/** Lee los manifiestos `assets.json` y arma un diccionario de clave → sus cuadros, con la dirección completa. */
async function leerLosCuadrosDeLosAssets(): Promise<CuadrosPorClave> {
  const cuadrosPorClave: CuadrosPorClave = new Map();
  for (const carpeta of CARPETAS_DE_ASSETS) {
    const respuesta = await fetch(`${carpeta}assets.json`);
    const manifiesto: unknown = await respuesta.json();
    if (typeof manifiesto !== 'object' || manifiesto === null) continue;

    for (const [clave, asset] of Object.entries(manifiesto)) {
      if (cuadrosPorClave.has(clave)) continue; // gana la primera carpeta, igual que en el motor
      const cuadros = leerCuadrosDelAsset(asset, carpeta);
      if (cuadros !== undefined) {
        cuadrosPorClave.set(clave, cuadros);
      }
    }
  }
  return cuadrosPorClave;
}

/** Los cuadros de un asset del manifiesto: una imagen fija trae uno; una animación, todos con su `fps`. */
function leerCuadrosDelAsset(asset: unknown, carpeta: string): CuadrosDeAsset | undefined {
  if (typeof asset !== 'object' || asset === null) return undefined;
  if ('archivo' in asset && typeof asset.archivo === 'string') {
    return { urls: [carpeta + asset.archivo], cuadrosPorSegundo: 0 };
  }
  if (!('cuadros' in asset) || !Array.isArray(asset.cuadros)) return undefined;
  const urls = asset.cuadros.filter((cuadro): cuadro is string => typeof cuadro === 'string').map((cuadro) => carpeta + cuadro);
  let cuadrosPorSegundo = 0;
  if ('fps' in asset && typeof asset.fps === 'number') {
    cuadrosPorSegundo = asset.fps;
  }
  return { urls, cuadrosPorSegundo };
}
