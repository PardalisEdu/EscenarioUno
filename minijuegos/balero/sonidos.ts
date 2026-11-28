// Los sonidos hechos con tonos del balero: la campanita de la luz, la maroma de cuando no se atrapa
// y la fanfarria del último acierto. Son notas cortas que el motor toca al momento (`tocarTono`):
// no hace falta grabar nada y suenan alegres, nunca como un «error».

import type { Marco } from '../comun/marco.ts';
import { esperar } from '../comun/piezas.ts';

/** Una nota: qué tan aguda (en hertz) y cuánto dura (en segundos). */
interface Nota {
  readonly frecuenciaEnHertz: number;
  readonly duracionEnSegundos: number;
}

const MILISEGUNDOS_POR_SEGUNDO = 1000;

/** «Tin»: un la agudo y cortito, suave, cuando el barrilito entra a la luz. */
const CAMPANITA: Nota = { frecuenciaEnHertz: 880, duracionEnSegundos: 0.05 };

/** La maroma: baja y sube, como un resorte que hace «boing». */
const DURACION_DE_UNA_NOTA_DE_LA_MAROMA_EN_SEGUNDOS = 0.08;
const NOTAS_DE_LA_MAROMA: readonly Nota[] = [520, 390, 620].map((frecuenciaEnHertz) => ({
  frecuenciaEnHertz,
  duracionEnSegundos: DURACION_DE_UNA_NOTA_DE_LA_MAROMA_EN_SEGUNDOS,
}));

/** La fanfarria: do, mi, sol y el do de arriba, una escalera que sube de gusto. */
const DURACION_DE_UNA_NOTA_DE_LA_FANFARRIA_EN_SEGUNDOS = 0.12;
const NOTAS_DE_LA_FANFARRIA: readonly Nota[] = [523, 659, 784, 1047].map((frecuenciaEnHertz) => ({
  frecuenciaEnHertz,
  duracionEnSegundos: DURACION_DE_UNA_NOTA_DE_LA_FANFARRIA_EN_SEGUNDOS,
}));

export function sonarCampanita(marco: Marco): void {
  marco.contexto.audio.tocarTono(CAMPANITA.frecuenciaEnHertz, CAMPANITA.duracionEnSegundos);
}

/** Termina cuando suena la última nota (o antes, si el minijuego se cierra). */
export function sonarMaroma(marco: Marco): Promise<void> {
  return tocarNotas(marco, NOTAS_DE_LA_MAROMA);
}

export function sonarFanfarria(marco: Marco): Promise<void> {
  return tocarNotas(marco, NOTAS_DE_LA_FANFARRIA);
}

/** Toca las notas una tras otra: cada una empieza cuando acaba la anterior. */
async function tocarNotas(marco: Marco, notas: readonly Nota[]): Promise<void> {
  for (const nota of notas) {
    if (marco.senal.aborted) return;
    marco.contexto.audio.tocarTono(nota.frecuenciaEnHertz, nota.duracionEnSegundos);
    await esperar(nota.duracionEnSegundos * MILISEGUNDOS_POR_SEGUNDO, marco.senal);
  }
}
