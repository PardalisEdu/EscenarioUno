// La pantalla de carga: el logo de Pardalis brincando y una barra que avanza con cada dibujo que llega.
// El motor avisa del avance con la opción `alCargar`; dibujar la barra es cosa del sitio.
// Es la misma pantalla que la de inicio (`pantalla-de-inicio.ts`): primero se elige y luego se ve la barra.

export interface PantallaDeCarga {
  /** Lo que se le pasa al motor como `alCargar`. */
  avanzar(progreso: { cargados: number; total: number }): void;
  /** Se llama cuando el juego ya se puede jugar (o cuando falló): la pantalla se desvanece. */
  quitar(): void;
  /** Se cancela cuando la pantalla ya terminó de desvanecerse: lo que se anime en ella debe detenerse. */
  readonly senal: AbortSignal;
}

const PORCENTAJE_COMPLETO = 100;
/** Lo mismo que dura la transición de `.cargando-lista` en `estilos.css`, más un margen por si no llega el aviso. */
const ESPERA_MAXIMA_DEL_DESVANECIDO_EN_MILISEGUNDOS = 900;

export function crearPantallaDeCarga(pantalla: HTMLElement, barra: HTMLElement): PantallaDeCarga {
  const desvanecida = new AbortController();
  const esconder = (): void => {
    if (desvanecida.signal.aborted) return;
    // Escondida del todo deja de animarse: los brincos y los cuadros ya no gastan nada.
    pantalla.hidden = true;
    desvanecida.abort();
  };

  return {
    senal: desvanecida.signal,
    avanzar(progreso) {
      if (progreso.total <= 0) return;
      // Al cambiar de nivel la pantalla no vuelve a salir: el motor ya cierra y abre a negro por su cuenta.
      barra.style.width = `${(progreso.cargados / progreso.total) * PORCENTAJE_COMPLETO}%`;
    },
    quitar() {
      if (pantalla.classList.contains('cargando-lista')) return;
      pantalla.classList.add('cargando-lista');
      // Los botones de adentro también tienen transiciones: solo cuenta la de la pantalla.
      pantalla.addEventListener(
        'transitionend',
        (evento) => {
          if (evento.target === pantalla) esconder();
        },
        { signal: desvanecida.signal },
      );
      setTimeout(esconder, ESPERA_MAXIMA_DEL_DESVANECIDO_EN_MILISEGUNDOS);
    },
  };
}
