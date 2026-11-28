// Ayudantes para armar los elementos de la interfaz del sitio (la lista, el monedero, el cuaderno, el final),
// tocar sus sonidos y decir palabras con la voz del navegador.

/** Carpeta donde están los dibujos de las cosas del mercado. */
const CARPETA_DE_COSAS = '/niveles/comun/img/cosas/';
const CARPETA_DE_PERSONAJES = '/niveles/comun/img/personajes/';
const CARPETA_DE_SONIDOS = '/niveles/comun/sonido/';
/** El volumen de los sonidos de la interfaz: un poco más bajo que el del juego, para acompañar sin tapar las voces. */
const VOLUMEN_DE_LOS_SONIDOS = 0.7;

export function crear<Etiqueta extends keyof HTMLElementTagNameMap>(
  etiqueta: Etiqueta,
  clase: string,
  padre?: HTMLElement,
): HTMLElementTagNameMap[Etiqueta] {
  const elemento = document.createElement(etiqueta);
  elemento.className = clase;
  if (padre !== undefined) {
    padre.append(elemento);
  }
  return elemento;
}

/** Un botón sin texto: solo dibujo. `etiqueta` es lo que dice el lector de pantalla. */
export function crearBoton(clase: string, etiqueta: string, padre?: HTMLElement): HTMLButtonElement {
  const boton = crear('button', clase, padre);
  boton.type = 'button';
  boton.setAttribute('aria-label', etiqueta);
  return boton;
}

/** El dibujo de una cosa del mercado, por su clave (`item_lechuga`). */
export function crearDibujoDeCosa(clave: string, clase: string, padre?: HTMLElement): HTMLImageElement {
  return crearDibujo(`${CARPETA_DE_COSAS}${clave}.svg`, clase, padre);
}

/** El dibujo de un personaje, por el nombre de su archivo (`pardi_feliz_1`). */
export function crearDibujoDePersonaje(archivo: string, clase: string, padre?: HTMLElement): HTMLImageElement {
  return crearDibujo(direccionDePersonaje(archivo), clase, padre);
}

export function direccionDePersonaje(archivo: string): string {
  return `${CARPETA_DE_PERSONAJES}${archivo}.svg`;
}

/** Un dibujo por su dirección completa (por ejemplo, uno de `/niveles/mercado/img/`). */
export function crearDibujo(direccion: string, clase: string, padre?: HTMLElement): HTMLImageElement {
  const imagen = crear('img', clase, padre);
  imagen.src = direccion;
  imagen.alt = '';
  imagen.draggable = false;
  return imagen;
}

/**
 * Vuelve a empezar una animación de CSS que se pone con una clase (un brinco, un meneo).
 * Quitar la clase y leer el ancho hace que el navegador note el cambio; luego se pone otra vez.
 */
export function reiniciarAnimacion(elemento: HTMLElement, clase: string): void {
  elemento.classList.remove(clase);
  void elemento.offsetWidth;
  elemento.classList.add(clase);
}

/** Toca un sonido de `niveles/comun/sonido/` (`sfx_pop`). Si el navegador no deja, no pasa nada. */
export function tocarSonido(clave: string, volumen = VOLUMEN_DE_LOS_SONIDOS): HTMLAudioElement {
  const sonido = new Audio(`${CARPETA_DE_SONIDOS}${clave}.wav`);
  sonido.volume = volumen;
  // Sin un toque previo, o en una pestaña sin sonido, el navegador rechaza: el juego sigue igual.
  sonido.play().catch(() => {});
  return sonido;
}

function hayVoz(): boolean {
  return 'speechSynthesis' in window;
}

/** Dice una frase con la voz del navegador, si el dispositivo tiene. Se forma detrás de lo que ya se esté diciendo. */
export function decirConVoz(texto: string, idioma: 'es' | 'en'): SpeechSynthesisUtterance | undefined {
  if (!hayVoz()) return undefined;
  const frase = new SpeechSynthesisUtterance(texto);
  frase.lang = idioma === 'en' ? 'en-US' : 'es-MX';
  speechSynthesis.speak(frase);
  return frase;
}

/** Calla lo que la voz del navegador esté diciendo o tenga en fila. */
export function callarVoz(): void {
  if (!hayVoz()) return;
  speechSynthesis.cancel();
}

/**
 * Dice una palabra en inglés y luego en español. Primero calla lo anterior: si se tocan muchas fichas
 * seguidas, se oye la última y no una fila larga de palabras viejas.
 */
export function decirPalabra(en: string, es: string): void {
  callarVoz();
  decirConVoz(en, 'en');
  decirConVoz(es, 'es');
}

/** Si el sistema pide menos movimiento, las animaciones que dependen del tiempo se acortan. */
export function prefiereMenosMovimiento(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}
