// Las teclas que mueven algo dentro de un minijuego (la canasta, el palito del balero, el gancho): las mismas con
// que Pardi camina en el mercado. Así lo que una niña o un niño acaba de aprender sigue sirviendo: W, A, S y D
// hacen lo mismo que las flechas.
//
// Se comparan por `code` (el lugar de la tecla en el teclado) y no por `key` (la letra que escribe), igual que en
// el motor: así W, A, S y D quedan bajo los mismos dedos también en teclados con otra distribución, y valen
// aunque esté puesto el bloqueo de mayúsculas.
//
// Las funciones piden solo lo que leen del evento: así se prueban sin navegador (`teclas-de-movimiento.test.ts`).

/** Hacia dónde mueve una tecla: `x` positivo es a la derecha y `y` positivo es hacia arriba. */
export interface DireccionDeUnaTecla {
  readonly x: number;
  readonly y: number;
}

const A_LA_IZQUIERDA: DireccionDeUnaTecla = { x: -1, y: 0 };
const A_LA_DERECHA: DireccionDeUnaTecla = { x: 1, y: 0 };
const HACIA_ARRIBA: DireccionDeUnaTecla = { x: 0, y: 1 };
const HACIA_ABAJO: DireccionDeUnaTecla = { x: 0, y: -1 };

/**
 * Qué dirección da cada tecla, por su `code`. Son las mismas teclas con que camina Pardi en el motor, pero aquí
 * `y` positivo es hacia arriba, como en el mundo 3D de los minijuegos (en el motor es hacia abajo, como la pantalla).
 */
const DIRECCION_DE_CADA_TECLA: Readonly<Record<string, DireccionDeUnaTecla>> = {
  KeyA: A_LA_IZQUIERDA,
  ArrowLeft: A_LA_IZQUIERDA,
  KeyD: A_LA_DERECHA,
  ArrowRight: A_LA_DERECHA,
  KeyW: HACIA_ARRIBA,
  ArrowUp: HACIA_ARRIBA,
  KeyS: HACIA_ABAJO,
  ArrowDown: HACIA_ABAJO,
};

/** Las flechas, por su `code`: son las únicas teclas de movimiento que, además, deslizan la página. */
const FLECHAS: readonly string[] = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

/** Hacia dónde mueve la tecla de este evento, o `undefined` si no es una tecla de movimiento. */
export function direccionDeLaTecla(evento: Pick<KeyboardEvent, 'code'>): DireccionDeUnaTecla | undefined {
  if (!Object.hasOwn(DIRECCION_DE_CADA_TECLA, evento.code)) return undefined;
  return DIRECCION_DE_CADA_TECLA[evento.code];
}

/**
 * Evita que una flecha, además de mover lo del minijuego, deslice la página. Las letras no se cancelan: no
 * deslizan nada, y así no se le quita la tecla a quien la necesite para otra cosa.
 */
export function evitarQueLaFlechaDesliceLaPagina(evento: Pick<KeyboardEvent, 'code' | 'preventDefault'>): void {
  if (FLECHAS.includes(evento.code)) evento.preventDefault();
}
