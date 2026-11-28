// Pruebas del escenario: los tres niveles deben pasar el validador del motor sin errores,
// y los minijuegos que piden deben ser justo los que el sitio registra. También que cada palabra en inglés
// tenga el dibujo de su ficha en el cuaderno.

import { expect, test } from 'bun:test';
import { validarNivel } from '@pardalis/escenario-engine/validar';
import { NIVELES, NOMBRES_DE_MINIJUEGOS } from './herramientas/niveles.ts';
import { MINIJUEGOS } from './minijuegos/todos.ts';
import { dibujoDeLaPalabra } from './interfaz/dibujos-de-las-palabras.ts';

for (const nivel of NIVELES) {
  test(`el nivel "${nivel}" pasa la validación del motor sin errores`, async () => {
    const resultado = await validarNivel(`${import.meta.dir}/niveles/${nivel}/nivel.json`, {
      minijuegos: NOMBRES_DE_MINIJUEGOS,
    });

    expect(resultado.errores).toEqual([]);
  });
}

test('la lista de minijuegos de las herramientas es la misma que registra el sitio', () => {
  const registrados = Object.keys(MINIJUEGOS).sort();

  expect(registrados).toEqual([...NOMBRES_DE_MINIJUEGOS].sort());
});

test('todos los sonidos y la música que nombran los niveles existen', async () => {
  for (const nivel of NIVELES) {
    const resultado = await validarNivel(`${import.meta.dir}/niveles/${nivel}/nivel.json`, {
      minijuegos: NOMBRES_DE_MINIJUEGOS,
    });
    const avisosDeSonido = resultado.advertencias.filter((advertencia) => advertencia.includes('no sonará'));

    // Los sonidos y la música sí están grabados: si falta uno, es un nombre mal escrito.
    expect(avisosDeSonido).toEqual([]);
  }
});

test('cada palabra en inglés de los niveles tiene su dibujo en el cuaderno, y el dibujo existe', async () => {
  const sinDibujo: string[] = [];
  const dibujosQueNoExisten: string[] = [];
  for (const nivel of NIVELES) {
    const contenido: unknown = await Bun.file(`${import.meta.dir}/niveles/${nivel}/contenido.json`).json();
    for (const palabra of palabrasEnIngles(contenido)) {
      const dibujo = dibujoDeLaPalabra(palabra);
      if (dibujo === undefined) {
        sinDibujo.push(`${nivel}: ${palabra}`);
        continue;
      }
      if (!(await Bun.file(`${import.meta.dir}${dibujo}`).exists())) dibujosQueNoExisten.push(dibujo);
    }
  }

  // Quien todavía no lee reconoce la palabra por su dibujo: ninguna ficha debe salir sin él.
  expect(sinDibujo).toEqual([]);
  expect(dibujosQueNoExisten).toEqual([]);
});

/** Las palabras de las tarjetas de vocabulario: cada línea con `en` y `es` (así las avisa el motor al cuaderno). */
function palabrasEnIngles(valor: unknown): string[] {
  if (Array.isArray(valor)) return valor.flatMap(palabrasEnIngles);
  if (typeof valor !== 'object' || valor === null) return [];
  const propias: string[] = [];
  if ('en' in valor && 'es' in valor && typeof valor.en === 'string') propias.push(valor.en);
  return [...propias, ...Object.values(valor).flatMap(palabrasEnIngles)];
}

test('el dinero alcanza para todo, y el billete de la verdulería sigue en la cartera en cualquier orden', async () => {
  const contenido: unknown = await Bun.file(`${import.meta.dir}/niveles/mercado/contenido.json`).json();
  const dineroInicial = numeroEn(contenido, ['estado', 'dinero']);
  const verduleria = minijuegosDe(contenido).find((minijuego) => minijuego.juego === 'Verduleria');
  const pagaCon = numeroEn(verduleria?.config, ['pagaCon']);
  const precioDeLasVerduras = numeroEn(verduleria?.config, ['precio']);

  // Cada puesto cobra una sola vez; de los que dan a escoger (las aguas) cuenta lo más caro.
  const lomasCaroDeCadaPuesto = Object.entries(objetoEn(contenido, ['npcs'])).map(([puesto, dialogo]) => {
    const precios = minijuegosDe(dialogo).map((minijuego) => numeroEn(minijuego.config, ['precio'], 0));
    return { puesto, precio: Math.max(0, ...precios) };
  });
  const todoMenosLasVerduras = lomasCaroDeCadaPuesto
    .filter((cobro) => cobro.puesto !== 'tepo')
    .reduce((suma, cobro) => suma + cobro.precio, 0);

  // Principio 4: aun comprando todo, el dinero no se acaba.
  expect(dineroInicial - todoMenosLasVerduras - precioDeLasVerduras).toBeGreaterThanOrEqual(0);
  // Si las verduras se compran al último, todavía hay con qué pagar con el billete que enseña el minijuego.
  expect(dineroInicial - todoMenosLasVerduras).toBeGreaterThanOrEqual(pagaCon);
});

interface PasoDeMinijuego {
  readonly juego: string;
  readonly config: unknown;
}

/** Todos los pasos `{ "juego": … }` que hay dentro de un valor del contenido, a cualquier profundidad. */
function minijuegosDe(valor: unknown): PasoDeMinijuego[] {
  if (Array.isArray(valor)) return valor.flatMap(minijuegosDe);
  if (typeof valor !== 'object' || valor === null) return [];
  const propios: PasoDeMinijuego[] = [];
  if ('juego' in valor && typeof valor.juego === 'string') {
    propios.push({ juego: valor.juego, config: 'config' in valor ? valor.config : undefined });
  }
  return [...propios, ...Object.values(valor).flatMap(minijuegosDe)];
}

function objetoEn(valor: unknown, camino: readonly string[]): Record<string, unknown> {
  let actual: unknown = valor;
  for (const clave of camino) {
    if (typeof actual !== 'object' || actual === null || !(clave in actual)) return {};
    actual = (actual as Record<string, unknown>)[clave]; // se acaba de comprobar que es un objeto con esa clave
  }
  if (typeof actual !== 'object' || actual === null) return {};
  return actual as Record<string, unknown>; // se acaba de comprobar que es un objeto
}

function numeroEn(valor: unknown, camino: readonly string[], siNoHay = Number.NaN): number {
  const ultima = camino.at(-1);
  if (ultima === undefined) return siNoHay;
  const dondeEsta = objetoEn(valor, camino.slice(0, -1));
  const numero = dondeEsta[ultima];
  return typeof numero === 'number' ? numero : siNoHay;
}
