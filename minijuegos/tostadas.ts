// Minijuego «Tostadas»: el puesto de Don Armando, el armadillo. Sus bolsas de tostadas están en un puesto con
// volumen (tostadas/puesto.ts): tres colgadas de un palo y tres apretadas en un huacal.
//
// Tiene tres partes:
//   1. Escoger la bolsa que trae menos tostadas rotas: se revisa cada una y la voz cuenta sus rotas
//      (tostadas/escoger.ts). Se practica contar y comparar.
//   2. Sacarla sin romperla. La buena siempre está en un lugar difícil:
//        - colgada: se baja con el gancho, sin que se columpie ni choque (tostadas/descolgar.ts);
//        - en el huacal: se jala para arriba despacito, de entre las otras (tostadas/sacar-del-huacal.ts).
//   3. Pagar contando monedas (comun/cobro.ts).
//
// Nunca castiga: escoger otra bolsa o que truene una tostada solo resta estrellas, y siempre se puede terminar.
//
// Configuración que le pasa el nivel:
//   { "precio": 15 }

import type { Minijuego } from '../motor.ts';
import { cobrar } from './comun/cobro.ts';
import { abrirMarco } from './comun/marco.ts';
import { esperar, leerNumero } from './comun/piezas.ts';
import { armarPremio, mostrarResultado } from './comun/resultado.ts';
import { descolgar } from './tostadas/descolgar.ts';
import { escogerLaBolsa } from './tostadas/escoger.ts';
import { armarPuesto } from './tostadas/puesto.ts';
import { sacarDelHuacal } from './tostadas/sacar-del-huacal.ts';

const PRECIO_POR_DEFECTO = 15;
/** Con tan pocos tropiezos (bolsas equivocadas más tostadas que tronaron) se ganan las tres estrellas, o las dos. */
const TROPIEZOS_PARA_TRES_ESTRELLAS = 1;
const TROPIEZOS_PARA_DOS_ESTRELLAS = 3;
/** Un momento para ver la bolsa ya guardada antes de pasar a pagar. */
const PAUSA_ANTES_DE_PAGAR_EN_MILISEGUNDOS = 1400;
/** Don Armando también cobra: se ve junto a la charola y habla al decir el precio. */
const VENDEDOR = { reposo: 'spr_armando', habla: 'armando_habla' };

export const Tostadas: Minijuego = (contexto) => {
  const { marco, resultado } = abrirMarco(contexto, 'naranja');
  const precio = leerNumero(contexto.config, 'precio', PRECIO_POR_DEFECTO);

  void jugar();
  return resultado;

  async function jugar(): Promise<void> {
    // El puesto se apaga al pasar a pagar: así su escena deja de dibujarse aunque el minijuego siga abierto.
    const finDelPuesto = new AbortController();
    const puesto = armarPuesto(marco, AbortSignal.any([marco.senal, finDelPuesto.signal]));
    const { elegida, tropiezos } = await escogerLaBolsa(marco, puesto);
    if (marco.senal.aborted) return;
    const sacar = elegida.lugar === 'colgada' ? descolgar : sacarDelHuacal;
    const tronadas = await sacar(marco, puesto, elegida);
    if (marco.senal.aborted) return;
    await esperar(PAUSA_ANTES_DE_PAGAR_EN_MILISEGUNDOS, marco.senal);
    finDelPuesto.abort();

    const pago = await cobrar(marco, { precio, compra: 'item_tostadas', vendedor: VENDEDOR });
    if (!pago) return;
    const estrellas = contarEstrellas(tropiezos + tronadas);
    const salieronEnteritas = tronadas === 0;
    const frase = salieronEnteritas ? '¡Una bolsa de tostadas enteritas!' : '¡Ya tenemos las tostadas!';
    const claveDeLaFrase = salieronEnteritas ? 'vo_pardi_tostadas_enteritas' : 'vo_pardi_ya_tenemos_las_tostadas';
    await mostrarResultado(marco, { estrellas, cosas: ['item_tostadas'], frase, claveDeLaFrase, palabras: ['crunchy'] });
    marco.terminar({ exito: true, otorgar: armarPremio({ loPropio: { tostadas: true }, precio, estrellas }) });
  }
};

/** De 1 a 3 estrellas según cuántos tropiezos hubo. Una estrella también es una felicitación. */
function contarEstrellas(tropiezos: number): number {
  if (tropiezos <= TROPIEZOS_PARA_TRES_ESTRELLAS) return 3;
  if (tropiezos <= TROPIEZOS_PARA_DOS_ESTRELLAS) return 2;
  return 1;
}
