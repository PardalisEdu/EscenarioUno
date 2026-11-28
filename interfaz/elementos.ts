// Ayudantes para armar los elementos de la interfaz del sitio (la lista, el monedero, el cuaderno, el final).
// Los sonidos y la voz están en `sonido.ts`.

/** Carpeta donde están los dibujos de las cosas del mercado. */
const CARPETA_DE_COSAS = '/niveles/comun/img/cosas/';
const CARPETA_DE_PERSONAJES = '/niveles/comun/img/personajes/';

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

/** Si el sistema pide menos movimiento, las animaciones que dependen del tiempo se acortan. */
export function prefiereMenosMovimiento(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}
