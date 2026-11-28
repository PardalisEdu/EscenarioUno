// La pantalla de inicio: lo primero que se ve. Una calle del mercado con papel picado, el logo de Pardalis
// brincando, Pardi y Bobby saludando y un botón redondo de «jugar». Si hay una partida guardada, el botón grande
// sigue la partida (lleva la listita del mandado) y uno más chico empieza de nuevo (lleva la casita).
// Los dos botones se distinguen solo por sus dibujos: nada requiere leer.
//
// Empezar de nuevo borra la partida y el cuaderno, y no tiene vuelta: por eso pide un segundo toque. El primero
// solo hace que la casita crezca y se menee, y Pardi pregunta con su voz si empiezan otra vez. Si nadie vuelve a
// tocarla, al rato se calma sola y no pasa nada.
//
// El toque en el botón es también el primer toque que desbloquea el audio: por eso el juego se crea con
// `iniciarCon: 'host'` después de esta pantalla. Pardi y Bobby se pueden tocar: saludan con su voz.

import { crear, crearBoton, crearDibujo, direccionDePersonaje, reiniciarAnimacion } from './elementos.ts';
import { ICONO_CASA, ICONO_JUGAR, ICONO_LISTA, ICONO_OTRA_VEZ } from './iconos.ts';
import { decir, tocarSonido } from './sonido.ts';

export type EleccionDeInicio = 'continuar' | 'nueva';

export interface OpcionesDeInicio {
  /** Si hay una partida guardada: entonces se ofrece seguirla o empezar de nuevo. */
  readonly hayPartida: boolean;
  /** Se cancela cuando la pantalla ya no se ve: detiene los cuadros de los personajes. */
  readonly senal: AbortSignal;
}

/** Un cuadro de una animación de personaje: qué dibujo y cuánto dura. */
interface Cuadro {
  readonly dibujo: string;
  readonly duracionEnMilisegundos: number;
}

const CARPETA_DEL_MERCADO = '/niveles/mercado/img/lugar/';
/** Cuántas nubes cruzan el cielo (cada una tiene su lugar y su ritmo en `estilos.css`). */
const NUMERO_DE_NUBES = 3;

/** Pardi brinca de gusto con sus dos cuadros de feliz y de vez en cuando parpadea. */
const CUADROS_DE_PARDI: readonly Cuadro[] = [
  { dibujo: 'pardi_feliz_1', duracionEnMilisegundos: 520 },
  { dibujo: 'pardi_feliz_2', duracionEnMilisegundos: 520 },
  { dibujo: 'pardi_feliz_1', duracionEnMilisegundos: 520 },
  { dibujo: 'pardi_feliz_2', duracionEnMilisegundos: 520 },
  { dibujo: 'spr_pardi_1', duracionEnMilisegundos: 1600 },
  { dibujo: 'spr_pardi_4', duracionEnMilisegundos: 140 },
  { dibujo: 'spr_pardi_1', duracionEnMilisegundos: 900 },
];
/** Bobby agita la mano unas veces, descansa y parpadea. */
const CUADROS_DE_BOBBY: readonly Cuadro[] = [
  { dibujo: 'bobby_saluda_1', duracionEnMilisegundos: 300 },
  { dibujo: 'bobby_saluda_2', duracionEnMilisegundos: 300 },
  { dibujo: 'bobby_saluda_1', duracionEnMilisegundos: 300 },
  { dibujo: 'bobby_saluda_2', duracionEnMilisegundos: 300 },
  { dibujo: 'bobby_saluda_1', duracionEnMilisegundos: 300 },
  { dibujo: 'bobby_saluda_2', duracionEnMilisegundos: 300 },
  { dibujo: 'spr_bobby_1', duracionEnMilisegundos: 1300 },
  { dibujo: 'spr_bobby_4', duracionEnMilisegundos: 140 },
  { dibujo: 'spr_bobby_1', duracionEnMilisegundos: 1200 },
];

/** Lo que dura el brinquito del botón tocado antes de quitar la pantalla: así se alcanza a ver. */
const PAUSA_TRAS_ELEGIR_EN_MILISEGUNDOS = 260;
/** Cuánto espera el botón de empezar de nuevo el segundo toque. Alcanza para oír la pregunta de Pardi y decidir. */
const ESPERA_PARA_CONFIRMAR_EN_MILISEGUNDOS = 8000;
/**
 * El segundo toque cuenta solo después de este tiempo. Un doble toque rápido, un Enter oprimido dos veces o
 * una tecla que se queda oprimida no deben borrar la partida sin que se alcance a oír la pregunta de Pardi.
 */
const ESPERA_MINIMA_PARA_CONFIRMAR_EN_MILISEGUNDOS = 1200;
const VOLUMEN_DEL_TOQUE = 0.8;

/** Pone la pantalla de inicio dentro de `pantalla` (el `#cargando` de la página) y espera la elección. */
export function mostrarPantallaDeInicio(pantalla: HTMLElement, opciones: OpcionesDeInicio): Promise<EleccionDeInicio> {
  pantalla.classList.add('titulo');
  pantalla.setAttribute('aria-label', 'Pardalis: el mandado');
  pantalla.removeAttribute('role');
  ponerElDecorado(pantalla);

  const escena = crear('div', 'titulo-escena', pantalla);
  const pardi = crearPersonajeQueSaluda(escena, 'titulo-pardi', 'Pardi', CUADROS_DE_PARDI, opciones.senal);
  const botones = crear('div', 'titulo-botones', escena);
  const bobby = crearPersonajeQueSaluda(escena, 'titulo-bobby', 'Bobby', CUADROS_DE_BOBBY, opciones.senal);
  // Cada toque corta el saludo anterior: muchos toques seguidos no dejan una fila larga de saludos.
  // Todavía no hay juego: `decir` usa la voz del navegador con el tono de cada uno.
  const saludarPardi = (): void => {
    void decir({ quien: 'pardi', texto: '¡Hola! Vamos al mercado.', idioma: 'es', clave: 'vo_pardi_hola_inicio' });
  };
  const saludarBobby = (): void => {
    void decir({ quien: 'bobby', texto: 'Hello!', idioma: 'en', clave: 'vo_bobby_hello_inicio' });
  };
  pardi.addEventListener('click', saludarPardi, { signal: opciones.senal });
  bobby.addEventListener('click', saludarBobby, { signal: opciones.senal });

  // La barra de carga va al final, debajo de los botones; se ve hasta que ya se eligió.
  const barra = pantalla.querySelector('.cargando-barra');
  if (barra !== null) pantalla.append(barra);

  return new Promise((resolver) => {
    const elegir = (eleccion: EleccionDeInicio, boton: HTMLButtonElement): void => {
      if (pantalla.classList.contains('titulo-eligio')) return;
      tocarSonido('sfx_pop', VOLUMEN_DEL_TOQUE);
      boton.classList.add('titulo-tocado');
      pantalla.classList.add('titulo-eligio');
      setTimeout(() => resolver(eleccion), PAUSA_TRAS_ELEGIR_EN_MILISEGUNDOS);
    };

    const jugar = crearBoton('titulo-jugar', opciones.hayPartida ? 'Seguir jugando' : 'Jugar', botones);
    jugar.innerHTML = ICONO_JUGAR;
    jugar.addEventListener('click', () => elegir('continuar', jugar), { signal: opciones.senal });
    if (opciones.hayPartida) {
      ponerInsignia(jugar, ICONO_LISTA);
      const nueva = crearBoton('titulo-nueva', 'Empezar de nuevo', botones);
      nueva.innerHTML = ICONO_OTRA_VEZ;
      ponerInsignia(nueva, ICONO_CASA);
      pedirConfirmacion(nueva, pardi, () => elegir('nueva', nueva), opciones.senal);
    }
    // Con teclado, Enter o la barra espaciadora también juegan (sin poner el foco: el anillo se vería raro).
    document.addEventListener(
      'keydown',
      (evento) => {
        const nadaEnfocado = document.activeElement === null || document.activeElement === document.body;
        if (nadaEnfocado && (evento.key === 'Enter' || evento.key === ' ')) jugar.click();
      },
      { signal: opciones.senal },
    );
  });
}

/**
 * El botón de empezar de nuevo pide dos toques. Con el primero se pone «preguntando» (crece y se menea) y Pardi
 * pregunta; con el segundo, mientras sigue preguntando, llama a `confirmar`. Si pasa el tiempo, se calma.
 * Un segundo toque que llega demasiado pronto (antes de `ESPERA_MINIMA_PARA_CONFIRMAR_EN_MILISEGUNDOS`) no
 * cuenta: el botón sigue preguntando y espera otro.
 */
function pedirConfirmacion(boton: HTMLButtonElement, pardi: HTMLButtonElement, confirmar: () => void, senal: AbortSignal): void {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  /** Cuándo empezó a preguntar (con `performance.now()`), para saber si el segundo toque llegó muy pronto. */
  let preguntoEn = 0;
  const calmar = (): void => {
    clearTimeout(temporizador);
    boton.classList.remove('titulo-nueva-pregunta');
    boton.setAttribute('aria-label', 'Empezar de nuevo');
  };
  boton.addEventListener(
    'click',
    () => {
      if (boton.classList.contains('titulo-nueva-pregunta')) {
        const llegoMuyPronto = performance.now() - preguntoEn < ESPERA_MINIMA_PARA_CONFIRMAR_EN_MILISEGUNDOS;
        if (llegoMuyPronto) return;
        calmar();
        confirmar();
        return;
      }
      tocarSonido('sfx_pop', VOLUMEN_DEL_TOQUE);
      preguntoEn = performance.now();
      boton.classList.add('titulo-nueva-pregunta');
      boton.setAttribute('aria-label', 'Empezar de nuevo: toca otra vez para borrar la partida');
      reiniciarAnimacion(pardi, 'titulo-personaje-brinca');
      void decir({
        quien: 'pardi',
        texto: '¿Empezamos otra vez desde la casa? Toca otra vez la casita.',
        idioma: 'es',
        clave: 'vo_pardi_otra_vez_inicio',
      });
      temporizador = setTimeout(calmar, ESPERA_PARA_CONFIRMAR_EN_MILISEGUNDOS);
    },
    { signal: senal },
  );
  // Una tecla que se queda oprimida repite su Enter, y cada repetición sería otro toque: esas no cuentan.
  boton.addEventListener(
    'keydown',
    (evento) => {
      if (evento.repeat) evento.preventDefault();
    },
    { signal: senal },
  );
  senal.addEventListener('abort', () => clearTimeout(temporizador), { once: true });
}

/** El cielo con nubes, el papel picado arriba y las fachadas de la calle abajo. Todo es decorado. */
function ponerElDecorado(pantalla: HTMLElement): void {
  const decorado = crear('div', 'titulo-decorado', pantalla);
  decorado.setAttribute('aria-hidden', 'true');
  for (let numero = 1; numero <= NUMERO_DE_NUBES; numero++) {
    crear('div', `titulo-nube titulo-nube-${numero}`, decorado);
  }
  const fachadas = crear('div', 'titulo-fachadas', decorado);
  for (const telon of ['telon_fachadas_b', 'telon_fachadas_a', 'telon_fachadas_b', 'telon_fachadas_a']) {
    crearDibujo(`${CARPETA_DEL_MERCADO}${telon}.svg`, 'titulo-fachada', fachadas);
  }
  crear('div', 'titulo-banqueta', decorado);
  const banderitas = crear('div', 'titulo-banderitas', decorado);
  for (const papel of ['papel_picado_a', 'papel_picado_b', 'papel_picado_a']) {
    crearDibujo(`${CARPETA_DEL_MERCADO}${papel}.svg`, 'titulo-papel', banderitas);
  }
}

/** Un personaje que se puede tocar y que pasa sus cuadros en bucle hasta que se cancela `senal`. */
function crearPersonajeQueSaluda(
  padre: HTMLElement,
  clase: string,
  nombre: string,
  cuadros: readonly Cuadro[],
  senal: AbortSignal,
): HTMLButtonElement {
  const boton = crearBoton(`titulo-personaje ${clase}`, nombre, padre);
  const primero = cuadros[0];
  if (primero === undefined) return boton;
  const dibujo = crearDibujo(direccionDePersonaje(primero.dibujo), 'titulo-personaje-dibujo', boton);
  // Se piden todos los cuadros desde ya, para que al cambiar no parpadee mientras carga uno nuevo.
  for (const cuadro of cuadros) {
    new Image().src = direccionDePersonaje(cuadro.dibujo);
  }

  let indice = 0;
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const siguiente = (): void => {
    const cuadro = cuadros[indice % cuadros.length];
    if (cuadro === undefined) return;
    dibujo.src = direccionDePersonaje(cuadro.dibujo);
    indice++;
    temporizador = setTimeout(siguiente, cuadro.duracionEnMilisegundos);
  };
  siguiente();
  senal.addEventListener('abort', () => clearTimeout(temporizador), { once: true });

  // Al tocarlo da un brinco (la voz la pone quien lo creó).
  boton.addEventListener('click', () => reiniciarAnimacion(boton, 'titulo-personaje-brinca'), { signal: senal });
  return boton;
}

/** Un dibujito pegado en la esquina de un botón (la listita o la casita). */
function ponerInsignia(boton: HTMLElement, icono: string): void {
  const insignia = crear('span', 'titulo-insignia', boton);
  insignia.innerHTML = icono;
}
