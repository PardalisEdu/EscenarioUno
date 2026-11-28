// Una carta de Madame Lula: un botón con dos caras (el reverso y el símbolo) que se levanta del mantel y da
// la vuelta. Al tocarla:
//   1. Suspenso: la carta se bambolea con un brillo dorado y Madame Lula cierra los ojos («Mmm... veo, veo...»).
//   2. Se voltea, se acerca en grande y suelta destellos.
//   3. Madame Lula dice la fortuna, todavía viendo, y luego Bobby dice el símbolo en inglés, brincando.
// Tocar otra vez una carta volteada repite su fortuna. Si se toca otra carta a media fortuna, la nueva toma la
// palabra y la anterior se acomoda en su lugar.

import { crear, crearImagen, esperar } from '../comun/piezas.ts';
import { lanzarDestellos } from './destellos.ts';
import type { Fortuna } from './fortunas.ts';
import { cancelarLaInvitacion, estaVolteada, marcarComoVolteada, programarLaInvitacion, actualizarElLatido, habilitarLaPalomita, type Mesa } from './mesa.ts';

const DIBUJO_DEL_REVERSO = 'carta_reverso';
/** El bamboleo de suspenso dura por lo menos esto (más, si la voz del «veo, veo» tarda más). */
const SUSPENSO_MINIMO_EN_MILISEGUNDOS = 600;
const FRASE_DE_SUSPENSO = 'Mmm... veo, veo...';
const CLAVE_DE_LA_FRASE_DE_SUSPENSO = 'vo_lula_veo_veo';
/** La fortuna se queda a la vista (y Madame Lula viendo) al menos este rato, aunque no haya voz. */
const TIEMPO_MINIMO_DE_LA_FORTUNA_EN_MILISEGUNDOS = 1400;
const CLASE_DEL_LUGAR_EN_SUSPENSO = 'cartas-carta-por-voltear';
const CLASE_DE_LA_CARTA_QUE_HABLA = 'cartas-carta-hablando';
const CLASE_DE_BOBBY_QUE_BRINCA = 'cartas-bobby-brinca';

/**
 * Pone una carta boca abajo en el mantel. `turno` es en qué lugar la reparte Madame Lula (0 = la primera):
 * las cartas llegan una tras otra.
 */
export function ponerCarta(mesa: Mesa, mantel: HTMLElement, fortuna: Fortuna, turno: number): void {
  const { marco } = mesa;
  // El «lugar» se queda pegado al mantel y lleva la sombra y el brillo; la carta, adentro, es la que se levanta.
  const lugar = crear('div', 'cartas-lugar', mantel);
  lugar.style.setProperty('--cartas-turno', String(turno));
  const carta = crear('button', 'cartas-carta', lugar);
  carta.type = 'button';
  carta.setAttribute('aria-label', 'Carta boca abajo');
  const giro = crear('div', 'cartas-giro', carta);
  crearImagen(marco.contexto, DIBUJO_DEL_REVERSO, 'cartas-cara cartas-reverso', giro);
  const frente = crear('div', 'cartas-cara cartas-frente', giro);
  crearImagen(marco.contexto, fortuna.dibujo, 'cartas-simbolo', frente);
  mesa.cartas.push(carta);
  carta.addEventListener(
    'animationend',
    (evento) => {
      // Una animación de una sola vez se quita al acabar: si se quedara, volvería a empezar cuando otra
      // (el bamboleo, por ejemplo) se le pusiera y se le quitara.
      if (evento.animationName === 'cartas-repartir') carta.classList.add('cartas-carta-repartida');
      if (evento.animationName === 'cartas-invita') carta.classList.remove('cartas-carta-invita');
    },
    { signal: marco.senal },
  );

  carta.addEventListener(
    'click',
    () => {
      cancelarLaInvitacion(mesa);
      if (lugar.classList.contains(CLASE_DEL_LUGAR_EN_SUSPENSO)) return; // ya se está volteando
      if (estaVolteada(carta)) {
        void decirLaFortuna(mesa, carta, fortuna);
        return;
      }
      void voltearConSuspenso(mesa, lugar, carta, fortuna);
    },
    { signal: marco.senal },
  );
}

async function voltearConSuspenso(mesa: Mesa, lugar: HTMLElement, carta: HTMLButtonElement, fortuna: Fortuna): Promise<void> {
  const { marco } = mesa;
  mesa.turnoDeVoz += 1;
  const miTurno = mesa.turnoDeVoz;
  acomodarLasDemas(mesa);
  lugar.classList.add(CLASE_DEL_LUGAR_EN_SUSPENSO);
  await mesa.vidente.verMientras(
    Promise.all([
      marco.decir(FRASE_DE_SUSPENSO, 'es', CLAVE_DE_LA_FRASE_DE_SUSPENSO),
      esperar(SUSPENSO_MINIMO_EN_MILISEGUNDOS, marco.senal),
    ]),
  );
  lugar.classList.remove(CLASE_DEL_LUGAR_EN_SUSPENSO);
  if (marco.senal.aborted) return;

  // Se voltea aunque otra carta haya tomado la palabra: ya la habían tocado. Solo su fortuna se calla.
  marcarComoVolteada(carta);
  lugar.classList.add('cartas-lugar-con-carta-levantada');
  carta.setAttribute('aria-label', fortuna.enIngles);
  mesa.simbolosVistos.push(fortuna.dibujo);
  mesa.palabrasVistas.push(fortuna.enIngles);
  marco.sonarVariado('sfx_carta');
  lanzarDestellos(marco, mesa.escena, lugar);
  if (miTurno !== mesa.turnoDeVoz) {
    actualizarElLatido(mesa);
    return;
  }
  await decirLaFortuna(mesa, carta, fortuna);
}

/** Madame Lula dice la fortuna sin dejar de ver; luego Bobby dice el símbolo en inglés. */
async function decirLaFortuna(mesa: Mesa, carta: HTMLButtonElement, fortuna: Fortuna): Promise<void> {
  const { marco } = mesa;
  mesa.turnoDeVoz += 1;
  const miTurno = mesa.turnoDeVoz;
  acomodarLasDemas(mesa);
  carta.classList.add(CLASE_DE_LA_CARTA_QUE_HABLA);

  await mesa.vidente.verMientras(
    Promise.all([
      marco.decir(fortuna.frase, 'es', fortuna.clave),
      esperar(TIEMPO_MINIMO_DE_LA_FORTUNA_EN_MILISEGUNDOS, marco.senal),
    ]),
  );
  habilitarLaPalomita(mesa);
  if (miTurno !== mesa.turnoDeVoz || marco.senal.aborted) return;

  mesa.bobby.elemento.classList.add(CLASE_DE_BOBBY_QUE_BRINCA);
  await mesa.bobby.hablarMientras(marco.decir(fortuna.enIngles, 'en', fortuna.claveEnIngles));
  mesa.bobby.elemento.classList.remove(CLASE_DE_BOBBY_QUE_BRINCA);
  if (miTurno !== mesa.turnoDeVoz || marco.senal.aborted) return;

  carta.classList.remove(CLASE_DE_LA_CARTA_QUE_HABLA);
  programarLaInvitacion(mesa);
}

/** Solo una carta en grande a la vez: la que hablaba antes se acomoda en su lugar. */
function acomodarLasDemas(mesa: Mesa): void {
  for (const otra of mesa.cartas) otra.classList.remove(CLASE_DE_LA_CARTA_QUE_HABLA);
}
