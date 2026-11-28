// Cómo reaccionan el balero, Don Guajo y Bobby a cada lanzamiento: el festejo de un acierto, el más grande
// del último, y la maroma amable de cuando no se atrapa. Lo que se dice aquí nunca regaña: anima o enseña.

import type { Marco } from '../comun/marco.ts';
import { conMayusculaInicial } from '../comun/mayuscula-inicial.ts';
import { numeroEnEspanol, numeroEnIngles } from '../comun/numeros.ts';
import type { Personaje } from '../comun/personaje.ts';
import { esperar } from '../comun/piezas.ts';
import { tonoDeLaRacha } from '../comun/sonidos.ts';
import type { Contador } from './contador.ts';
import type { Juguete } from './juguete.ts';
import { caerAlPalito, caerDeLado, regresarAlCentro } from './saltos.ts';
import { sonarFanfarria, sonarMaroma } from './sonidos.ts';

const PAUSA_CON_EL_BALERO_ENSARTADO_EN_MILISEGUNDOS = 800;
/** El festejo del último acierto: tantos puñados de confeti, uno tras otro. */
const PUNADOS_DE_CONFETI_DEL_FINAL = 3;
const PAUSA_ENTRE_PUNADOS_EN_MILISEGUNDOS = 150;
/** Cuánto dura la cara de Bobby cuando se le escapa el barrilito. */
const DURACION_DE_LA_DUDA_DE_BOBBY_EN_MILISEGUNDOS = 1400;
const VOLUMEN_DEL_TOC_AL_FALLAR = 0.6;

const ANIMOS_DE_DON_GUAJO = ['¡Casi! ¡Otra vez!', '¡Glu, glu! ¡Tú puedes!', '¡Uy, por poquito!'];
const CLAVES_DE_LOS_ANIMOS = ['vo_guajo_casi', 'vo_guajo_tu_puedes', 'vo_guajo_por_poquito'];
/** Bobby solo dice una palabra en inglés cuando el barrilito se escapa: así se aprende sin que pese. */
const PALABRAS_DE_BOBBY_AL_FALLAR = ['Oops!', 'Again!'];
const CLAVES_DE_BOBBY_AL_FALLAR = ['vo_bobby_oops', 'vo_bobby_again'];

/** Las piezas de la pantalla que reaccionan. */
export interface Puesto {
  readonly marco: Marco;
  readonly juguete: Juguete;
  readonly contador: Contador;
  readonly guajo: Personaje;
  readonly bobby: Personaje;
}

/** Quién dice algo cuando el barrilito no cae en el palito. */
export type QuienAnima = 'guajo' | 'guajo-ayuda' | 'bobby' | 'nadie';

/** El barrilito cae en el palito: suena, brinca de gusto con confeti y Bobby cuenta en inglés. */
export async function acertar(puesto: Puesto, xDondeCayo: number, aciertos: number): Promise<void> {
  const { marco, juguete, bobby } = puesto;
  await caerAlPalito(juguete, xDondeCayo, marco.senal);
  if (marco.senal.aborted) return;
  marco.sonarVariado('sfx_toc');
  // Cada acierto suena una nota más arriba, igual que la cuenta de Bobby: se oye que ya falta menos.
  // Sube con los aciertos que lleva (no con los seguidos), así que un fallo nunca le quita lo que subió.
  marco.sonar('sfx_bien', { tono: tonoDeLaRacha(aciertos - 1) });
  juguete.festejar();
  void bobby.hablarMientras(marco.decir(`${conMayusculaInicial(numeroEnIngles(aciertos))}!`, 'en', `vo_bobby_${numeroEnIngles(aciertos)}`));
  await regresarAlCentro(juguete, marco.senal);
  await esperar(PAUSA_CON_EL_BALERO_ENSARTADO_EN_MILISEGUNDOS, marco.senal);
}

/**
 * El último acierto se festeja en grande: tres puñados de confeti, una fanfarria que sube, las marcas del
 * contador hacen la ola y Don Guajo lo nombra campeón (Bobby lo repite en inglés).
 */
export async function acertarElUltimo(puesto: Puesto, xDondeCayo: number, meta: number): Promise<void> {
  const { marco, juguete, contador, bobby } = puesto;
  await caerAlPalito(juguete, xDondeCayo, marco.senal);
  if (marco.senal.aborted) return;
  marco.sonarVariado('sfx_toc');
  marco.sonar('sfx_bien', { tono: tonoDeLaRacha(meta - 1) });
  void sonarFanfarria(marco);
  contador.hacerLaOla();
  void bobby.gesticular();
  for (let punado = 0; punado < PUNADOS_DE_CONFETI_DEL_FINAL; punado++) {
    juguete.festejar();
    await esperar(PAUSA_ENTRE_PUNADOS_EN_MILISEGUNDOS, marco.senal);
  }
  await regresarAlCentro(juguete, marco.senal);

  const enEspanol = `¡${conMayusculaInicial(numeroEnEspanol(meta))}! ¡Eres campeón del balero!`;
  const enIngles = `${conMayusculaInicial(numeroEnIngles(meta))}! Champion!`;
  // Al terminar, Don Guajo vuelve a su reposo: su único gesto es el de hablar, y mover el pico sin voz
  // parecería que dice algo que no se oye.
  await hablarEnDosIdiomas(puesto, enEspanol, enIngles, { claveEs: 'vo_guajo_campeon', claveEn: 'vo_bobby_champion' });
}

/**
 * El barrilito no cayó en el palito: suena un «toc» de madera y un «boing», sigue de largo con una maroma
 * y alguien anima (o nadie, si se acaba de decir otra cosa). Devuelve de qué lado quedó colgando
 * (1 = derecha, -1 = izquierda), para mecerlo otra vez desde ahí.
 */
export async function fallar(puesto: Puesto, xDondeCayo: number, quienAnima: QuienAnima, fallos: number): Promise<number> {
  const { marco, juguete } = puesto;
  // El «toc» de cuando no se atrapa va bajito: la maroma que sigue es lo que se oye, y suena a juego.
  marco.sonarVariado('sfx_toc', { volumen: VOLUMEN_DEL_TOC_AL_FALLAR });
  void sonarMaroma(marco);
  juguete.sacudirPalito();
  animar(puesto, quienAnima, fallos);
  return caerDeLado(juguete, xDondeCayo, marco.senal);
}

function animar(puesto: Puesto, quienAnima: QuienAnima, fallos: number): void {
  const { marco, guajo, bobby } = puesto;
  if (quienAnima === 'guajo-ayuda') {
    void guajo.hablarMientras(marco.decir('¡Te la pongo más fácil, glu glu!', 'es', 'vo_guajo_mas_facil'));
    return;
  }
  if (quienAnima === 'guajo') {
    // Los ánimos se van turnando; el resto de la división da la vuelta a la lista.
    const cual = (fallos - 1) % ANIMOS_DE_DON_GUAJO.length;
    void guajo.hablarMientras(marco.decir(ANIMOS_DE_DON_GUAJO[cual]!, 'es', CLAVES_DE_LOS_ANIMOS[cual])); // el resto siempre cae dentro de la lista
    return;
  }
  if (quienAnima === 'bobby') {
    const cual = Math.floor(fallos / 2) % PALABRAS_DE_BOBBY_AL_FALLAR.length;
    void bobby.gesticular('bobby_duda', DURACION_DE_LA_DUDA_DE_BOBBY_EN_MILISEGUNDOS);
    void marco.decir(PALABRAS_DE_BOBBY_AL_FALLAR[cual]!, 'en', CLAVES_DE_BOBBY_AL_FALLAR[cual]); // el resto siempre cae dentro de la lista
  }
}

/**
 * Don Guajo dice la frase moviendo el pico y, cuando Bobby la repite en inglés, el que pone cara es Bobby.
 * Termina cuando acaban los dos.
 */
async function hablarEnDosIdiomas(
  puesto: Puesto,
  enEspanol: string,
  enIngles: string,
  claves: { readonly claveEs: string; readonly claveEn: string },
): Promise<void> {
  const { marco, guajo, bobby } = puesto;
  let avisarQueEmpiezaElIngles: () => void = () => {};
  const empiezaElIngles = new Promise<void>((avisar) => {
    avisarQueEmpiezaElIngles = avisar;
  });
  const frase = marco.decirEnDosIdiomas(enEspanol, enIngles, {
    ...claves,
    alDecirIngles: () => {
      avisarQueEmpiezaElIngles();
      void bobby.gesticular('bobby_feliz');
    },
  });
  // Don Guajo habla hasta que empieza el inglés, o hasta el final si el inglés no llega a decirse.
  void guajo.hablarMientras(Promise.race([empiezaElIngles, frase]));
  await frase;
}
