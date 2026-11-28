// Minijuego «Cartas»: la carpa de Madame Lula, la tecolota vidente. Lee el futuro con sus cartas
// y SIEMPRE dice cosas bonitas: no hay cartas malas.
//
// 1. Se paga la lectura contando monedas, con Madame Lula cobrando.
// 2. Sobre la mesa hay tres cartas boca abajo. Al tocar una, se bambolea con suspenso, se voltea y enseña un
//    símbolo; Madame Lula dice la fortuna con los ojos cerrados y Bobby dice el símbolo en inglés
//    (cartas/carta.ts). Las otras dos también se pueden voltear por curiosidad.
//    Cuando termina la primera fortuna aparece la palomita para seguir; late cuando ya se voltearon las tres.
// Final: la tarjeta de premio con los símbolos que se vieron (sin estrellas: el contador del mercado no suma
//        aquí). Otorga `fortuna: true`.
//
// La mesa se ve con profundidad (todo con CSS, en cartas.css): el mantel está acostado, Madame Lula reparte
// las cartas una por una y la carta elegida se levanta de la mesa, se para de frente y da la vuelta.
//
// Configuración que le pasa el nivel:
//   { "precio": 5 }

import type { Minijuego } from '../motor.ts';
import { acomodarLasDemas, ponerCarta } from './cartas/carta.ts';
import { FORTUNAS } from './cartas/fortunas.ts';
import { cancelarLaInvitacion, programarLaInvitacion, type Mesa } from './cartas/mesa.ts';
import { crearVidente } from './cartas/vidente.ts';
import { cobrar } from './comun/cobro.ts';
import { abrirMarco } from './comun/marco.ts';
import type { Marco } from './comun/marco.ts';
import { crearPersonaje, precargarCuadros } from './comun/personaje.ts';
import { crear, crearBotonConDibujo, leerNumero, revolver } from './comun/piezas.ts';
import { armarPremio, mostrarResultado } from './comun/resultado.ts';

const PRECIO_POR_DEFECTO = 5;
const CARTAS_EN_LA_MESA = 3;
const DIBUJO_DEL_REVERSO = 'carta_reverso';
const INDICACION = 'Toca una carta y te diré tu fortuna.';

/** Lo que se vio en la mesa: los dibujos de los símbolos y sus nombres en inglés, en el mismo orden. */
interface LoQueSeVio {
  readonly simbolos: readonly string[];
  readonly palabras: readonly string[];
}

export const Cartas: Minijuego = (contexto) => {
  const { marco, resultado } = abrirMarco(contexto, 'morado');
  const precio = leerNumero(contexto.config, 'precio', PRECIO_POR_DEFECTO);

  void jugar();
  return resultado;

  async function jugar(): Promise<void> {
    const vendedor = { reposo: 'spr_lula', habla: 'lula_habla' };
    const pago = await cobrar(marco, { precio, compra: DIBUJO_DEL_REVERSO, vendedor });
    if (!pago) return;

    const loQueSeVio = await leerLasCartas(marco);
    if (loQueSeVio === null) return;

    await mostrarResultado(marco, {
      estrellas: 0,
      cosas: loQueSeVio.simbolos,
      palabras: loQueSeVio.palabras,
      frase: '¡Qué futuro tan bonito te espera!',
      claveDeLaFrase: 'vo_lula_futuro_bonito',
    });
    marco.terminar({ exito: true, otorgar: armarPremio({ loPropio: { fortuna: true }, precio, estrellas: 0 }) });
  }
};

/**
 * Pone la mesa y deja voltear cartas hasta que el jugador toca la palomita.
 * Devuelve lo que se vio, o `null` si el minijuego se cerró antes.
 */
function leerLasCartas(marco: Marco): Promise<LoQueSeVio | null> {
  const mesa = ponerLaMesa(marco);
  void mesa.lula.hablarMientras(marco.indicar(INDICACION, [DIBUJO_DEL_REVERSO], { clave: 'vo_lula_toca_una_carta' })).then(() => {
    // Si nadie ha tocado una carta cuando acaba la indicación, una brincará pronto para invitar.
    if (mesa.turnoDeVoz === 0) programarLaInvitacion(mesa);
  });

  return new Promise((terminar) => {
    mesa.seguir.addEventListener(
      'click',
      () => {
        // Se apaga antes de la tarjeta del final: así no queda una segunda palomita detrás del velo. `seTermino`
        // detiene también la carta que se estuviera volteando, para que no hable encima de la tarjeta.
        mesa.seTermino = true;
        mesa.seguir.disabled = true;
        mesa.seguir.classList.remove('mj-latir');
        // La carta que estaba en grande regresa a su lugar: si no, se asomaría por un lado de la tarjeta del final.
        acomodarLasDemas(mesa);
        cancelarLaInvitacion(mesa);
        terminar({ simbolos: mesa.simbolosVistos, palabras: mesa.palabrasVistas });
      },
      { once: true, signal: marco.senal },
    );
    marco.senal.addEventListener(
      'abort',
      () => {
        cancelarLaInvitacion(mesa);
        terminar(null);
      },
      { once: true },
    );
  });
}

/** Madame Lula a la izquierda, el mantel con las cartas en medio, la palomita a la derecha y Bobby abajo. */
function ponerLaMesa(marco: Marco): Mesa {
  marco.area.replaceChildren();
  const escena = crear('div', 'cartas-escena', marco.area);
  // Cada personaje respira en su «lugar»; la imagen de adentro es la que se mece al hablar o al ver.
  const lugarDeLula = crear('div', 'cartas-lula-lugar', escena);
  const lula = crearPersonaje(marco.contexto, { reposo: 'spr_lula', gesto: 'lula_habla' }, 'cartas-lula', lugarDeLula);
  // Su pose de ver el futuro se pone después, en vidente.ts: se pide desde ya para que no parpadee.
  precargarCuadros(marco.contexto, ['lula_ve']);
  const mantel = crear('div', 'cartas-mantel', escena);
  const seguir = crearBotonConDibujo(marco.contexto, 'item_palomita', 'Seguir', escena);
  seguir.classList.add('mj-boton-grande', 'cartas-seguir');
  seguir.disabled = true; // aparece cuando termina la primera fortuna
  const lugarDeBobby = crear('div', 'cartas-bobby-lugar', escena);
  const bobby = crearPersonaje(marco.contexto, { reposo: 'spr_bobby', gesto: 'bobby_habla' }, 'cartas-bobby', lugarDeBobby);

  const mesa: Mesa = {
    marco,
    escena,
    lula,
    vidente: crearVidente(lula),
    bobby,
    seguir,
    cartas: [],
    simbolosVistos: [],
    palabrasVistas: [],
    turnoDeVoz: 0,
    invitacion: undefined,
    volteandoUna: false,
    seTermino: false,
  };
  const fortunasDeLaMesa = revolver(FORTUNAS).slice(0, CARTAS_EN_LA_MESA);
  fortunasDeLaMesa.forEach((fortuna, turno) => ponerCarta(mesa, mantel, fortuna, turno));
  return mesa;
}
