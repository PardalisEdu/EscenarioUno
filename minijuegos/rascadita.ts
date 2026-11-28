// Minijuego «Rascadita»: el puesto de Don Tlacua. Se paga un boleto, se rasca la zona plateada con el dedo
// y debajo SIEMPRE hay un premio de la tabla (aquí todos ganan; el globo desinflado es el premio chistoso).
//
// 1. Se paga el boleto contando monedas, con Don Tlacua cobrando.
// 2. Se rasca arrastrando el dedo o el ratón; con teclado, cada espacio o Enter rasca un pedazo.
//    Una moneda en zigzag enseña cómo, y el tono del rascado sube conforme falta menos.
//    Al destapar más o menos la mitad, la tabla hace un redoble y el boleto se termina de destapar solo.
// 3. Don Tlacua anuncia el premio y Bobby lo nombra en inglés. Si salió el globo, primero hay que inflarlo.
// Final: la tarjeta de premio (sin estrellas: el contador del mercado no suma aquí). Otorga `premio` con el
//        nombre del premio: `globo`, `dulce`, `canica`, `trompo` o `pizarron`.
//
// El boleto se ve con cuerpo (rascadita.css): tiene grosor, se ladea hacia donde está el dedo, suelta virutas
// de plata al rascarlo y el premio sale del boleto hacia quien juega.
//
// Configuración que le pasa el nivel:
//   { "precio": 5 }

import type { Minijuego } from '../motor.ts';
import { cobrar } from './comun/cobro.ts';
import { abrirMarco } from './comun/marco.ts';
import type { Marco } from './comun/marco.ts';
import { animar, esperar, leerNumero } from './comun/piezas.ts';
import { armarPremio, mostrarResultado } from './comun/resultado.ts';
import { lanzarConfeti } from './rascadita/confeti.ts';
import { DIBUJO_DEL_GLOBO_INFLADO, inflarElGlobo } from './rascadita/globo.ts';
import { armarLaPantalla, type PantallaDelBoleto } from './rascadita/pantalla.ts';
import { ponerLaPista } from './rascadita/pista.ts';
import { rascarLaPlata } from './rascadita/plata.ts';
import { esPremioMayor, redobleEnLaTabla, sortearPremio } from './rascadita/premios.ts';
import type { Premio } from './rascadita/premios.ts';
import { crearVirutas } from './rascadita/virutas.ts';
import { decirConBobby } from './rascadita/voces.ts';

const PRECIO_POR_DEFECTO = 5;
/** El premio se queda a la vista al menos este rato, aunque no haya voz que lo anuncie (o dure poquito). */
const TIEMPO_MINIMO_DEL_PREMIO_EN_MILISEGUNDOS = 2500;
/** Con esta parte rascada el boleto tiembla de emoción: ya casi. */
const PARTE_RASCADA_PARA_EL_CASI = 0.35;
/** El premio mayor suelta dos lluvias de confeti, una tras otra, y más tupidas. */
const PAPELITOS_DEL_PREMIO_MAYOR = 70;
const PAUSA_ENTRE_LLUVIAS_DEL_PREMIO_MAYOR_EN_MILISEGUNDOS = 400;
const INDICACION = '¡Rasca tu boleto con el dedo!';
const FRASE_DEL_GLOBO_INFLADO = '¡Qué globote!';

export const Rascadita: Minijuego = (contexto) => {
  const { marco, resultado } = abrirMarco(contexto, 'amarillo');
  const precio = leerNumero(contexto.config, 'precio', PRECIO_POR_DEFECTO);

  void jugar();
  return resultado;

  async function jugar(): Promise<void> {
    const vendedor = { reposo: 'spr_tlacua', habla: 'tlacua_habla' };
    const pago = await cobrar(marco, { precio, compra: 'item_boleto', vendedor });
    if (!pago) return;

    const premio = sortearPremio(contexto.azar);
    const pantalla = armarLaPantalla(marco, premio);
    void pantalla.tlacua.hablarMientras(marco.indicar(INDICACION, ['item_boleto'], { clave: 'vo_tlacua_rasca_tu_boleto' }));
    const destapado = await rascar(marco, pantalla);
    if (!destapado) return;

    await redobleEnLaTabla(marco, pantalla.tabla, premio, pantalla.plata);
    if (marco.senal.aborted) return;
    const dibujoFinal = await revelarElPremio(marco, pantalla, premio);
    if (marco.senal.aborted) return;
    await mostrarResultado(marco, {
      estrellas: 0,
      cosas: [dibujoFinal],
      // Sin `palabras`: Bobby acaba de nombrar el premio en inglés (decirElPremio) y repetirlo en la tarjeta
      // sonaba a que el juego se trabó.
      frase: '¡Felicidades! ¡Es todo tuyo!',
      claveDeLaFrase: 'vo_tlacua_es_todo_tuyo',
    });
    const otorgar = armarPremio({ loPropio: { premio: premio.nombre }, precio, estrellas: 0 });
    marco.terminar({ exito: true, otorgar });
  }
};

/** Deja rascar la plata, con la moneda de pista y el boleto que tiembla cuando ya casi. */
async function rascar(marco: Marco, pantalla: PantallaDelBoleto): Promise<boolean> {
  const pista = ponerLaPista(marco, pantalla.ventana, pantalla.tlacua);
  const virutas = crearVirutas(marco, pantalla.escena);
  let yaTemblo = false;
  const destapado = await rascarLaPlata(marco, pantalla.plata, {
    alRascarEn: (x, y) => virutas.soltar(x, y),
    alRascar: (parteDestapada) => {
      pista.alRascar();
      if (yaTemblo || parteDestapada < PARTE_RASCADA_PARA_EL_CASI) return;
      yaTemblo = true;
      animar(pantalla.boleto, 'rascadita-boleto-casi');
    },
  });
  pista.quitar();
  return destapado;
}

/**
 * Termina de destapar el boleto, celebra y anuncia el premio en español y en inglés.
 * Devuelve el dibujo con que se queda el premio (el globo, ya inflado).
 */
async function revelarElPremio(marco: Marco, pantalla: PantallaDelBoleto, premio: Premio): Promise<string> {
  pantalla.plata.classList.add('rascadita-plata-destapada');
  pantalla.ventana.classList.add('rascadita-ventana-premiada');
  pantalla.filaDelPremio.classList.add('rascadita-fila-ganada');
  marco.sonar('sfx_bien');
  if (esPremioMayor(premio)) {
    void celebrarElPremioMayor(marco, pantalla);
  } else {
    animar(pantalla.tlacua.elemento, 'rascadita-tlacua-festeja');
  }

  if (premio.nombre === 'globo') {
    // El confeti se guarda para cuando el globo ya esté inflado: ese es el momento de festejar.
    await inflarElGlobo(marco, pantalla, premio);
    if (marco.senal.aborted) return premio.dibujo;
    animar(pantalla.tlacua.elemento, 'rascadita-tlacua-festeja');
    lanzarConfeti(marco, pantalla.escena);
    await decirElPremio(marco, pantalla, { ...premio, anuncio: FRASE_DEL_GLOBO_INFLADO, claveDelAnuncio: 'vo_tlacua_globote' });
    return DIBUJO_DEL_GLOBO_INFLADO;
  }
  if (!esPremioMayor(premio)) lanzarConfeti(marco, pantalla.escena);
  await decirElPremio(marco, pantalla, premio);
  return premio.dibujo;
}

/** Don Tlacua anuncia y Bobby nombra en inglés; el premio se queda a la vista por lo menos un rato. */
async function decirElPremio(marco: Marco, pantalla: PantallaDelBoleto, premio: Premio): Promise<void> {
  const frase = {
    enEspanol: premio.anuncio,
    enIngles: premio.enIngles,
    claveEs: premio.claveDelAnuncio,
    claveEn: premio.claveEnIngles,
  };
  await Promise.all([
    decirConBobby(marco, pantalla.tlacua, pantalla.bobby, frase),
    esperar(TIEMPO_MINIMO_DEL_PREMIO_EN_MILISEGUNDOS, marco.senal),
  ]);
}

/** El pizarrón se festeja el doble: más confeti, estrellas que giran en la tabla y Don Tlacua brincando. */
async function celebrarElPremioMayor(marco: Marco, pantalla: PantallaDelBoleto): Promise<void> {
  marco.sonar('sfx_estrella');
  pantalla.filaDelPremio.classList.add('rascadita-fila-mayor-festeja');
  animar(pantalla.tlacua.elemento, 'rascadita-tlacua-festeja-mucho');
  lanzarConfeti(marco, pantalla.escena, PAPELITOS_DEL_PREMIO_MAYOR);
  await esperar(PAUSA_ENTRE_LLUVIAS_DEL_PREMIO_MAYOR_EN_MILISEGUNDOS, marco.senal);
  if (marco.senal.aborted) return;
  lanzarConfeti(marco, pantalla.escena, PAPELITOS_DEL_PREMIO_MAYOR);
}
