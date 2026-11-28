// Las fortunas de Madame Lula. Todas son buenas noticias: es la regla del puesto.
// De estas se eligen tres al azar, una por carta. Cada una empieza con el «Uuuh... veo» de las videntes:
// así se oye que Madame Lula está mirando el futuro y no platicando.

export interface Fortuna {
  /** Clave del dibujo del símbolo que aparece al voltear la carta. */
  readonly dibujo: string;
  /** Lo que dice Madame Lula. */
  readonly frase: string;
  /** El símbolo en inglés, para Bobby. */
  readonly enIngles: string;
  /** Las claves de los audios grabados: la fortuna de Madame Lula y la palabra de Bobby. */
  readonly clave: string;
  readonly claveEnIngles: string;
}

export const FORTUNAS: readonly Fortuna[] = [
  {
    dibujo: 'carta_sol',
    frase: 'Uuuh... veo un sol enorme: ¡hoy va a ser un día brillante!',
    enIngles: 'sun!',
    clave: 'vo_lula_fortuna_sol',
    claveEnIngles: 'vo_bobby_sun',
  },
  {
    dibujo: 'item_estrella',
    frase: 'Uuuh... veo que hoy vas a brillar como una estrellita.',
    enIngles: 'star!',
    clave: 'vo_lula_fortuna_estrella',
    claveEnIngles: 'vo_bobby_star',
  },
  {
    dibujo: 'carta_corazon',
    frase: 'Uuuh... veo un abrazo gigante de tu mamá.',
    enIngles: 'heart!',
    clave: 'vo_lula_fortuna_corazon',
    claveEnIngles: 'vo_bobby_heart',
  },
  {
    dibujo: 'carta_trebol',
    frase: 'Uuuh... ¡un trébol de cuatro hojas! Qué buena suerte.',
    enIngles: 'clover!',
    clave: 'vo_lula_fortuna_trebol',
    claveEnIngles: 'vo_bobby_clover',
  },
  {
    dibujo: 'carta_arcoiris',
    frase: 'Uuuh... veo muchos colores: algo muy bonito te espera.',
    enIngles: 'rainbow!',
    clave: 'vo_lula_fortuna_arcoiris',
    claveEnIngles: 'vo_bobby_rainbow',
  },
  {
    dibujo: 'item_pozole',
    frase: 'Uuuh... veo una olla humeante: ¡hoy hay pozole!',
    enIngles: 'soup!',
    clave: 'vo_lula_fortuna_pozole',
    claveEnIngles: 'vo_bobby_soup',
  },
];
