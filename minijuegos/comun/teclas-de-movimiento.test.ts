// Comprueba que W, A, S y D muevan lo mismo que las flechas dentro de los minijuegos, como al caminar en el mercado.

import { describe, expect, test } from 'bun:test';
import { direccionDeLaTecla, evitarQueLaFlechaDesliceLaPagina } from './teclas-de-movimiento.ts';

/** Un evento de teclado de mentira: solo lo que leen las funciones, y si se canceló. */
function teclaDeMentira(code: string): { code: string; cancelada: boolean; preventDefault(): void } {
  return {
    code,
    cancelada: false,
    preventDefault() {
      this.cancelada = true;
    },
  };
}

describe('teclas de movimiento de los minijuegos', () => {
  test('cada letra mueve igual que su flecha', () => {
    expect(direccionDeLaTecla({ code: 'KeyA' })).toEqual(direccionDeLaTecla({ code: 'ArrowLeft' }));
    expect(direccionDeLaTecla({ code: 'KeyD' })).toEqual(direccionDeLaTecla({ code: 'ArrowRight' }));
    expect(direccionDeLaTecla({ code: 'KeyW' })).toEqual(direccionDeLaTecla({ code: 'ArrowUp' }));
    expect(direccionDeLaTecla({ code: 'KeyS' })).toEqual(direccionDeLaTecla({ code: 'ArrowDown' }));
  });

  test('izquierda es x negativa y arriba es y positiva', () => {
    expect(direccionDeLaTecla({ code: 'KeyA' })).toEqual({ x: -1, y: 0 });
    expect(direccionDeLaTecla({ code: 'KeyW' })).toEqual({ x: 0, y: 1 });
  });

  test('las demás teclas no mueven nada', () => {
    expect(direccionDeLaTecla({ code: 'KeyE' })).toBeUndefined();
    expect(direccionDeLaTecla({ code: 'Space' })).toBeUndefined();
    // Una propiedad heredada de los objetos no es una tecla.
    expect(direccionDeLaTecla({ code: 'toString' })).toBeUndefined();
  });

  test('solo las flechas se cancelan para que la página no se deslice', () => {
    const flecha = teclaDeMentira('ArrowLeft');
    const letra = teclaDeMentira('KeyA');
    evitarQueLaFlechaDesliceLaPagina(flecha);
    evitarQueLaFlechaDesliceLaPagina(letra);
    expect(flecha.cancelada).toBe(true);
    expect(letra.cancelada).toBe(false);
  });
});
