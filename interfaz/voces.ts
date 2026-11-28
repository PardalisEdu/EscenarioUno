// La voz de cada personaje que habla desde la interfaz del sitio (la pantalla de inicio, el cuaderno de palabras
// y la pantalla del final). Son los mismos valores que `meta.personajes.<id>.voz` en el `contenido.json` de cada
// nivel: así Pardi suena igual cuando lo mueve el motor que cuando lo toca la interfaz.
// Si se cambia una voz aquí, se cambia también en los niveles (y al revés).

export interface VozDePersonaje {
  /** De 0.5 (más grave) a 2 (más agudo); 1 es la voz normal del dispositivo. */
  readonly tono: number;
  /** De 0.5 (más lento) a 2 (más rápido); 1 es la velocidad normal. */
  readonly velocidad: number;
}

export const VOCES_DE_LOS_PERSONAJES = {
  pardi: { tono: 1.35, velocidad: 1 },
  // Bobby habla un poco más despacio: quien empieza con el inglés lo oye claro.
  bobby: { tono: 1.25, velocidad: 0.92 },
  mama: { tono: 1.05, velocidad: 0.95 },
} as const satisfies Readonly<Record<string, VozDePersonaje>>;

/** Quién puede hablar desde la interfaz. */
export type QuienHabla = keyof typeof VOCES_DE_LOS_PERSONAJES;
