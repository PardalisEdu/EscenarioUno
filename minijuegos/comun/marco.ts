// El marco que comparten todos los minijuegos: el fondo, el botón de salir, la franja de arriba donde
// se muestra qué hay que hacer (con dibujos) y la voz que lo dice.
//
// Reglas de Pardalis que el marco cuida por todos:
// - Nada requiere leer: cada indicación se dice en voz alta y se acompaña con dibujos. Tocar la franja de los
//   dibujos la repite, para quien no la oyó o se distrajo.
// - Nunca castigar: salir con la X no es perder; el nivel responde con un diálogo amable.
//
// También da el reloj del juego (`enCadaCuadro`, `esperar`, `milisegundosDeJuego`): todo lo que se mueve o cuenta
// el tiempo solo pasa por aquí, para que se quede quieto mientras el juego está en pausa.

import type { ContextoDeMinijuego, ResultadoDeMinijuego } from '../../motor.ts';
import { animar, crear, crearImagen } from './piezas.ts';
import { esperarEnElJuego } from './reloj.ts';
import { type OpcionesDeSonido, tonoAlAzar } from './sonidos.ts';

/** Los colores de fondo disponibles; cada puesto usa el suyo. */
export type Tema = 'verde' | 'naranja' | 'rojo' | 'guinda' | 'amarillo' | 'morado' | 'turquesa';

/** Lo que se puede pedir además al decir una frase en dos idiomas. */
export interface OpcionesDeDosIdiomas {
  /** Se llama justo antes de que empiece el inglés (por ejemplo, para que el primo ponga cara de hablar). */
  readonly alDecirIngles?: () => void;
  /** Clave del audio grabado de la frase en español (`vo_…`); sin ella se usa voz sintetizada. */
  readonly claveEs?: string;
  /** Clave del audio grabado de la frase en inglés. */
  readonly claveEn?: string;
}

export interface Marco {
  readonly contexto: ContextoDeMinijuego;
  /** Donde el minijuego dibuja lo suyo. Ocupa toda la pantalla menos la franja de arriba. */
  readonly area: HTMLElement;
  /** Se dispara cuando el minijuego debe detenerse: lo cerró el motor o ya terminó. */
  readonly senal: AbortSignal;
  /**
   * Dice una frase en voz alta (en español, salvo que se pida inglés). La promesa termina cuando acaba de
   * hablar. Solo suena una voz a la vez: una frase nueva corta a la anterior. `clave` es la del audio grabado
   * (`vo_…`); si no existe, el motor usa la voz sintetizada.
   */
  decir(texto: string, idioma?: 'es' | 'en', clave?: string): Promise<void>;
  /**
   * Dice la frase en español y, cuando termina, el primo la repite en inglés. Si mientras tanto se dijo
   * otra cosa, el inglés ya no se dice: cortaría la frase nueva a la mitad.
   */
  decirEnDosIdiomas(enEspanol: string, enIngles: string, opciones?: OpcionesDeDosIdiomas): Promise<void>;
  /**
   * Muestra en la franja de arriba qué hay que hacer: unos dibujos (claves de assets) y lo dice en voz alta.
   * El texto no se escribe en pantalla: solo se oye. Tocar la franja lo vuelve a decir. La promesa termina
   * cuando acaba de decirlo (sirve, por ejemplo, para que un personaje hable mientras tanto).
   * Con `{ enVozAlta: false }` solo cambia la franja: es para quien dice la indicación a su manera (por ejemplo,
   * en partes, enseñando un botón con cada parte). Tocar la franja la dice completa.
   * `clave` es la del audio grabado (`vo_<quien>_…`): dice quién da la indicación, para que se oiga con su voz
   * también al repetirla. Sin ella la dice el narrador.
   */
  indicar(frase: string, dibujos?: readonly string[], opciones?: { readonly enVozAlta?: boolean; readonly clave?: string }): Promise<void>;
  /** Toca un sonido corto de los assets del nivel; `opciones` lo hace más agudo o más bajito. */
  sonar(clave: string, opciones?: OpcionesDeSonido): void;
  /**
   * Toca un sonido que se repite mucho (un toque, un rascado) con el tono un poquito distinto cada vez,
   * para que no suene a máquina.
   */
  sonarVariado(clave: string, opciones?: OpcionesDeSonido): void;
  /** Termina el minijuego con un resultado. Solo cuenta la primera vez que se llama. */
  terminar(resultado: ResultadoDeMinijuego): void;
  /**
   * `true` mientras el juego está en pausa (el teléfono de pie, la página oculta). Lo que se mueve con
   * `enCadaCuadro` o espera con `esperar` ya se queda quieto; esto es para lo demás, como un toque que no debe contar.
   */
  readonly pausado: boolean;
  /** Llama a `funcion` cada vez que el juego se pausa (`true`) o se reanuda (`false`), hasta `senal` o el cierre. */
  alPausarOReanudar(funcion: (pausado: boolean) => void, senal?: AbortSignal): () => void;
  /**
   * Llama a `funcion` en cada cuadro con los segundos de juego desde el anterior: no avanza en pausa.
   * Es lo que se usa en vez de `requestAnimationFrame` para todo lo que se mueve solo. Deja de llamarla al llamar
   * a la función que devuelve, al dispararse `senal` o al cerrarse el minijuego.
   */
  enCadaCuadro(funcion: (segundos: number) => void, senal?: AbortSignal): () => void;
  /** Una pausa en tiempo de juego: los ratos en pausa no cuentan. Termina antes si se dispara `senal` o se cierra el minijuego. */
  esperar(milisegundos: number, senal?: AbortSignal): Promise<void>;
  /** Cuántos milisegundos de juego han pasado desde que se abrió el minijuego. Es el `performance.now()` del juego. */
  milisegundosDeJuego(): number;
}

const MILISEGUNDOS_POR_SEGUNDO = 1000;
/** La clase que lleva el minijuego mientras el juego está en pausa (minijuegos.css). */
const CLASE_EN_PAUSA = 'mj-en-pausa';

/** Las claves de las voces grabadas se escriben `vo_<quien>_<algo>`: de ahí se sabe quién habla. */
const PATRON_DE_LA_CLAVE_DE_VOZ = /^vo_([a-z]+)_/;

/**
 * Quién dice la frase, para que el motor use la voz de ese personaje (`meta.personajes.<id>.voz` del nivel).
 * Sale de la clave del audio; sin clave, el inglés lo dice Bobby (es el único que habla inglés) y el español se
 * queda con la voz del narrador.
 */
function quienDice(idioma: 'es' | 'en', clave: string | undefined): string | undefined {
  const encontrado = clave === undefined ? null : PATRON_DE_LA_CLAVE_DE_VOZ.exec(clave);
  if (encontrado !== null) return encontrado[1];
  if (idioma === 'en') return 'bobby';
  return undefined;
}

/**
 * Prepara el marco dentro del elemento que entrega el motor y devuelve, junto con él,
 * la promesa que el minijuego debe devolverle al motor.
 */
export function abrirMarco(contexto: ContextoDeMinijuego, tema: Tema): { marco: Marco; resultado: Promise<ResultadoDeMinijuego> } {
  const { elemento } = contexto;
  elemento.classList.add('mj', `mj-tema-${tema}`);

  const franja = crear('div', 'mj-franja', elemento);
  // La franja es un botón: quien no oyó la indicación la toca y se repite. La bocina del final lo sugiere sin texto.
  const dibujosDeLaFranja = crear('button', 'mj-franja-dibujos', franja);
  dibujosDeLaFranja.type = 'button';
  dibujosDeLaFranja.setAttribute('aria-label', 'Repetir la indicación');
  let ultimaIndicacion = '';
  let claveDeLaUltimaIndicacion: string | undefined;
  const area = crear('div', 'mj-area', elemento);

  let avisarAlMotor: (resultado: ResultadoDeMinijuego) => void = () => {};
  const resultado = new Promise<ResultadoDeMinijuego>((resolver) => {
    avisarAlMotor = resolver;
  });
  let yaTermino = false;
  const terminar = (resultadoFinal: ResultadoDeMinijuego): void => {
    if (yaTermino) return;
    yaTermino = true;
    avisarAlMotor(resultadoFinal);
  };

  // Salir sin terminar: una X, que no necesita texto.
  const salir = crear('button', 'mj-salir', elemento);
  salir.type = 'button';
  // La equis se dibuja con CSS (dos rayas gruesas de tinta): el carácter ✕ sale delgado o chiquito según la
  // fuente de cada dispositivo, y este botón se tiene que ver igual de claro en todos.
  salir.setAttribute('aria-label', 'Salir');
  salir.addEventListener('click', () => terminar({ exito: false }), { signal: contexto.senal });

  // Enter y Espacio sobre un botón del minijuego son para ese botón. Sin esto, los controles del motor (que
  // escuchan en `window` para hablar con quien está cerca) le quitan la tecla con `preventDefault` y el botón
  // nunca se activa: con teclado no se podría pagar ni tocar la palomita.
  // Se detiene en `document` y no en el minijuego: así la tecla todavía llega a los minijuegos que la escuchan
  // en `document` con un botón enfocado (subir la bolsa del huacal con Espacio), y solo deja de llegar a
  // `window`, que está después. Quien la escuche en `document` y le ponga `preventDefault` debe ignorarla cuando
  // el foco está en un botón (como el balero): si no, le quita la tecla a ese botón.
  document.addEventListener(
    'keydown',
    (evento) => {
      const esTeclaDeActivar = evento.key === 'Enter' || evento.key === ' ';
      const esBotonDelMinijuego = evento.target instanceof HTMLButtonElement && elemento.contains(evento.target);
      if (esTeclaDeActivar && esBotonDelMinijuego) evento.stopPropagation();
    },
    { signal: contexto.senal },
  );

  // Si el motor cierra el minijuego (por ejemplo, al destruir el juego), se termina sin premio.
  contexto.senal.addEventListener('abort', () => terminar({ exito: false }), { once: true });

  // En pausa también se detienen las animaciones de CSS (minijuegos.css): así lo que brinca, cae o se mece con CSS
  // espera igual que lo que se mueve con el reloj del juego.
  const marcarLaPausa = (pausado: boolean): void => {
    elemento.classList.toggle(CLASE_EN_PAUSA, pausado);
  };
  marcarLaPausa(contexto.pausado);
  contexto.alPausarOReanudar(marcarLaPausa);

  // Cada frase toma un turno: sirve para saber si alguien más habló mientras se esperaba el final de una voz.
  let turnoDeVoz = 0;
  const decir = async (texto: string, idioma: 'es' | 'en' = 'es', clave?: string): Promise<void> => {
    // Después de que el motor cerró el minijuego ya no se dice nada.
    if (contexto.senal.aborted) return;
    turnoDeVoz += 1;
    try {
      await contexto.audio.decir(texto, idioma, clave, quienDice(idioma, clave));
    } catch (error) {
      // Una voz que falla no debe detener el minijuego: nada depende de que se haya oído.
      console.warn('[escenario-uno] no se pudo decir una frase:', error);
    }
  };

  dibujosDeLaFranja.addEventListener(
    'click',
    () => {
      if (ultimaIndicacion === '') return;
      animar(dibujosDeLaFranja, 'mj-brinco');
      void decir(ultimaIndicacion, 'es', claveDeLaUltimaIndicacion);
    },
    { signal: contexto.senal },
  );

  // El reloj propio del marco se pide antes que cualquier otro cuadro: así, en cada cuadro, quien pregunta la hora
  // ya ve la de ese cuadro.
  let milisegundosDeJuego = 0;
  contexto.enCadaCuadro((segundos) => {
    milisegundosDeJuego += segundos * MILISEGUNDOS_POR_SEGUNDO;
  });

  const marco: Marco = {
    contexto,
    area,
    senal: contexto.senal,
    decir,
    async decirEnDosIdiomas(enEspanol, enIngles, opciones = {}) {
      const vozEnEspanol = decir(enEspanol, 'es', opciones.claveEs);
      const miTurno = turnoDeVoz;
      await vozEnEspanol;
      const yaHabloAlguienMas = miTurno !== turnoDeVoz;
      if (contexto.senal.aborted || yaHabloAlguienMas) return;
      opciones.alDecirIngles?.();
      await decir(enIngles, 'en', opciones.claveEn);
    },
    indicar(frase, dibujos = [], opciones = {}) {
      ultimaIndicacion = frase;
      claveDeLaUltimaIndicacion = opciones.clave;
      dibujosDeLaFranja.replaceChildren();
      for (const clave of dibujos) {
        crearImagen(contexto, clave, 'mj-franja-dibujo', dibujosDeLaFranja);
      }
      crearImagen(contexto, 'item_bocina', 'mj-franja-bocina', dibujosDeLaFranja);
      franja.classList.toggle('mj-franja-vacia', dibujos.length === 0);
      if (opciones.enVozAlta === false) return Promise.resolve();
      return decir(frase, 'es', opciones.clave);
    },
    sonar(clave, opciones) {
      contexto.audio.tocar(clave, opciones);
    },
    sonarVariado(clave, opciones = {}) {
      const tono = (opciones.tono ?? 1) * tonoAlAzar(contexto.azar);
      contexto.audio.tocar(clave, { ...opciones, tono });
    },
    terminar,
    get pausado() {
      return contexto.pausado;
    },
    alPausarOReanudar: (funcion, senal) => contexto.alPausarOReanudar(funcion, senal),
    enCadaCuadro: (funcion, senal) => contexto.enCadaCuadro(funcion, senal),
    esperar: (milisegundos, senal) => esperarEnElJuego(contexto, milisegundos, senal),
    milisegundosDeJuego: () => milisegundosDeJuego,
  };
  return { marco, resultado };
}
