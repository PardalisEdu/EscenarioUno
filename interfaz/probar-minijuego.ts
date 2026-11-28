// Mesa de pruebas: abre un minijuego solo, sin recorrer el nivel.
//   http://localhost:3000/?minijuego=Balero
//   http://localhost:3000/?minijuego=Cobro&config={"precio":15,"compra":"item_tostadas"}
//
// Le arma al minijuego lo mismo que le daría el motor (imágenes, voz, sonidos y estado), pero de mentiras:
// el estado empieza con 100 pesos y, al terminar, el resultado se muestra en la pantalla
// (las sumas y restas de `otorgar` se ven tal cual: aquí no hay motor que haga la cuenta).

import type { AnimacionDeImagen, ContextoDeMinijuego, CuadrosDeAsset, ImagenAnimable, Minijuego, ValorDeEstado } from '../motor.ts';

/** Las carpetas de assets que usa el mercado, en el orden de su `nivel.json`. */
const CARPETAS_DE_ASSETS = ['/niveles/mercado/', '/niveles/comun/'];
const DINERO_DE_PRUEBA = 100;
const MILISEGUNDOS_POR_SEGUNDO = 1000;

/** Los cuadros de cada asset de la mesa de pruebas: un asset fijo tiene uno solo y 0 cuadros por segundo. */
type CuadrosPorClave = Map<string, CuadrosDeAsset>;

export async function probarMinijuego(elemento: HTMLElement, minijuego: Minijuego, config: unknown): Promise<void> {
  const cuadrosPorClave = await leerLosCuadrosDeLosAssets();
  const direcciones = new Map([...cuadrosPorClave].map(([clave, cuadros]) => [clave, cuadros.urls[0] ?? '']));
  const estado: Record<string, ValorDeEstado> = { dinero: DINERO_DE_PRUEBA };
  const cierre = new AbortController();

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
      decir(texto, idioma, _clave, quien) {
        // La mesa de pruebas no tiene los personajes del nivel: solo anota quién hablaría.
        console.log(`[prueba] voz (${idioma}${quien === undefined ? '' : `, ${quien}`}): ${texto}`);
        return decirConLaVozDelNavegador(texto, idioma);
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
        return animarEnLaMesa(imagen, clave, { cuadrosPorClave, senales: [cierre.signal, senal] });
      },
    },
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

/**
 * Anima una imagen como lo hace el motor, pero con un reloj del navegador: pasa sus cuadros al ritmo de su `fps`
 * hasta que se cierra el minijuego, se dispara la señal propia o se llama a `detener()`.
 */
function animarEnLaMesa(
  imagen: ImagenAnimable,
  clave: string,
  opciones: { readonly cuadrosPorClave: CuadrosPorClave; readonly senales: readonly (AbortSignal | undefined)[] },
): AnimacionDeImagen {
  let reloj: ReturnType<typeof setInterval> | undefined;
  let estaDetenida = false;

  const empezar = (claveNueva: string): void => {
    const cuadros = opciones.cuadrosPorClave.get(claveNueva);
    if (cuadros === undefined || cuadros.urls.length === 0) {
      console.warn(`[prueba] no existe la imagen "${claveNueva}"`);
      return;
    }
    clearInterval(reloj);
    let cuadroActual = 0;
    imagen.src = cuadros.urls[0] ?? '';
    if (cuadros.cuadrosPorSegundo <= 0 || cuadros.urls.length < 2) return;
    reloj = setInterval(() => {
      cuadroActual = (cuadroActual + 1) % cuadros.urls.length;
      imagen.src = cuadros.urls[cuadroActual] ?? '';
    }, MILISEGUNDOS_POR_SEGUNDO / cuadros.cuadrosPorSegundo);
  };
  const detener = (): void => {
    estaDetenida = true;
    clearInterval(reloj);
  };

  for (const senal of opciones.senales) {
    senal?.addEventListener('abort', detener, { once: true });
  }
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
