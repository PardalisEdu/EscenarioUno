// Minijuego «Cobro»: pagar algo sencillo (una botana) contando monedas.
// Es el minijuego más corto y sirve de ejemplo de cómo se arma uno con las piezas de `comun/`.
//
// Configuración que le pasa el nivel (solo `precio` y `compra` son necesarios):
//   {
//     "precio": 10, "compra": "item_helado", "otorgar": { "botana": "helado" },
//     "vendedor": "spr_axo",          quien cobra; su dibujo de hablar se llama igual con `_habla` (`axo_habla`)
//     "monedas": [5, 5, 2, 2, 2, 1, 1], las del monedero; si con ellas no se junta el precio, se usan otras
//     "palabra": "ice cream"          el nombre en inglés de la compra, que el primo dice en la tarjeta
//   }
//
// Pagar una botana no da estrellas (el contador del mercado es para el mandado): la tarjeta del final es de premio.

import type { Minijuego, ValorDeEstado } from '../motor.ts';
import { claveDeVoz, cobrar, leerMonedas, type VendedorQueCobra } from './comun/cobro.ts';
import { abrirMarco } from './comun/marco.ts';
import { leerNumero } from './comun/piezas.ts';
import { armarPremio, mostrarResultado } from './comun/resultado.ts';

const PRECIO_POR_DEFECTO = 10;
const COMPRA_POR_DEFECTO = 'item_bolsa';
/** El dibujo de un personaje empieza así; su dibujo de hablar cambia ese principio por el final `_habla`. */
const PRINCIPIO_DEL_DIBUJO_DE_UN_PERSONAJE = 'spr_';

export const Cobro: Minijuego = (contexto) => {
  const { marco, resultado } = abrirMarco(contexto, 'turquesa');
  // Se paga con monedas enteras: un precio con centavos se redondea para que se pueda juntar justo.
  const precio = Math.round(leerNumero(contexto.config, 'precio', PRECIO_POR_DEFECTO));
  const compra = leerTexto(contexto.config, 'compra') ?? COMPRA_POR_DEFECTO;
  const vendedor = leerVendedor(contexto.config);
  const monedas = leerMonedas(leerCampo(contexto.config, 'monedas'), precio);
  const palabra = leerTexto(contexto.config, 'palabra');

  void jugar();
  return resultado;

  async function jugar(): Promise<void> {
    const pago = await cobrar(marco, { precio, compra, vendedor, monedas });
    if (!pago) return;
    await mostrarResultado(marco, {
      estrellas: 0,
      cosas: [compra],
      frase: '¡Pagaste justo! ¡Provecho!',
      claveDeLaFrase: claveDeVoz(vendedor, 'provecho'),
      palabras: palabra === undefined ? [] : [palabra],
    });
    marco.terminar({ exito: true, otorgar: armarPremio({ loPropio: leerLoQueOtorga(contexto.config), precio, estrellas: 0 }) });
  }
};

/** Un campo de la configuración, sin revisar todavía. `config` viene del nivel y puede traer cualquier cosa. */
function leerCampo(config: unknown, nombre: string): unknown {
  if (typeof config !== 'object' || config === null || !Object.hasOwn(config, nombre)) return undefined;
  return (config as Record<string, unknown>)[nombre]; // se acaba de comprobar que es un objeto con ese campo
}

/** Un texto de la configuración que no esté vacío; si no lo es, no hay. */
function leerTexto(config: unknown, nombre: string): string | undefined {
  const valor = leerCampo(config, nombre);
  if (typeof valor !== 'string' || valor.trim() === '') return undefined;
  return valor;
}

/** Quien cobra: el nivel da su dibujo (`spr_axo`) y de ahí sale el de hablar (`axo_habla`). */
function leerVendedor(config: unknown): VendedorQueCobra | undefined {
  const reposo = leerTexto(config, 'vendedor');
  if (reposo === undefined || !reposo.startsWith(PRINCIPIO_DEL_DIBUJO_DE_UN_PERSONAJE)) return undefined;
  const quien = reposo.slice(PRINCIPIO_DEL_DIBUJO_DE_UN_PERSONAJE.length);
  if (quien === '') return undefined;
  return { reposo, habla: `${quien}_habla` };
}

/** Las variables que el nivel pide conceder al pagar. `config` viene del nivel: se revisa antes de usarla. */
function leerLoQueOtorga(config: unknown): Record<string, ValorDeEstado> {
  const otorgar: Record<string, ValorDeEstado> = {};
  const pedido = leerCampo(config, 'otorgar');
  if (typeof pedido !== 'object' || pedido === null) return otorgar;

  for (const [nombre, valor] of Object.entries(pedido)) {
    if (typeof valor === 'boolean' || typeof valor === 'number' || typeof valor === 'string') {
      otorgar[nombre] = valor;
    }
  }
  return otorgar;
}
