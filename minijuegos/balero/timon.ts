// El «timón» del balero: escucha el dedo (o el ratón) y las flechas del teclado para saber a dónde quiere
// llevar el palito quien juega mientras el barrilito va por el aire.
//
// Con el dedo o el ratón la puntería es directa: el palito va a donde está el dedo, como si se le jalara.
// Así lo entiende quien tiene seis años: «toco la luz y el palito va ahí». Solo cuenta un toque nuevo o un
// movimiento de verdad después de lanzar: el temblor del dedo que lanzó no debe llevarse el palito.
// Con las flechas, el palito se desliza parejo mientras la flecha esté apretada.

const TECLA_A_LA_IZQUIERDA = 'ArrowLeft';
const TECLA_A_LA_DERECHA = 'ArrowRight';
/** Qué tanto se desliza el palito por cada segundo con una flecha apretada, en unidades del mundo. */
const VELOCIDAD_CON_FLECHAS_POR_SEGUNDO = 1.6;
/** Un dedo que se arrastra menos que esto después de lanzar está temblando, no apuntando. */
const MOVIMIENTO_MINIMO_DEL_DEDO_EN_PIXELES = 12;

/** Dónde está el dedo en la pantalla, en píxeles. */
export interface LugarDelDedo {
  readonly x: number;
  readonly y: number;
}

export interface Timon {
  /** Empieza un vuelo: olvida a dónde apuntaba el dedo y lo que se movió con las flechas. */
  empezar(): void;
  /** Aplica las flechas apretadas durante los últimos `segundos`. */
  avanzar(segundos: number): void;
  /** Dónde apunta el dedo desde que empezó el vuelo, o `undefined` si no ha apuntado. */
  dedo(): LugarDelDedo | undefined;
  /** Cuánto se ha movido el palito con las flechas desde `empezar`: positivo a la derecha. */
  desvioConFlechas(): number;
}

/** `zonaDeToque` es donde se escucha el dedo. */
export function crearTimon(zonaDeToque: HTMLElement, senal: AbortSignal): Timon {
  let ultimoLugar: LugarDelDedo | undefined;
  /** Si ya empezó un vuelo: antes de eso el dedo solo lanza, no apunta. */
  let enVuelo = false;
  let lugarAlEmpezar: LugarDelDedo | undefined;
  let apuntando: LugarDelDedo | undefined;
  let desvio = 0;
  /** -1 mientras se aprieta la flecha izquierda, 1 con la derecha, 0 si ninguna. */
  let direccionDelTeclado = 0;

  zonaDeToque.addEventListener(
    'pointerdown',
    (evento) => {
      ultimoLugar = { x: evento.clientX, y: evento.clientY };
      // Un toque nuevo siempre apunta, aunque caiga justo donde estaba el dedo.
      if (enVuelo) apuntando = ultimoLugar;
    },
    { signal: senal },
  );
  zonaDeToque.addEventListener(
    'pointermove',
    (evento) => {
      ultimoLugar = { x: evento.clientX, y: evento.clientY };
      if (!enVuelo) return;
      const yaApuntaba = apuntando !== undefined;
      // Sin lugar de partida (nunca se había tocado la pantalla), cualquier movimiento es de verdad.
      const seMovioDeVerdad =
        lugarAlEmpezar === undefined || Math.abs(evento.clientX - lugarAlEmpezar.x) >= MOVIMIENTO_MINIMO_DEL_DEDO_EN_PIXELES;
      if (yaApuntaba || seMovioDeVerdad) apuntando = ultimoLugar;
    },
    { signal: senal },
  );

  const alCambiarUnaTecla = (evento: KeyboardEvent, apretada: boolean): void => {
    if (evento.key !== TECLA_A_LA_IZQUIERDA && evento.key !== TECLA_A_LA_DERECHA) return;
    // Para que la página no se deslice con las flechas.
    evento.preventDefault();
    // La repetición de una tecla que se deja apretada no cambia nada: el deslizamiento ya va.
    if (evento.repeat) return;
    const direccionDeLaTecla = evento.key === TECLA_A_LA_IZQUIERDA ? -1 : 1;
    if (apretada) {
      direccionDelTeclado = direccionDeLaTecla;
    } else if (direccionDelTeclado === direccionDeLaTecla) {
      direccionDelTeclado = 0;
    }
  };
  document.addEventListener('keydown', (evento) => alCambiarUnaTecla(evento, true), { signal: senal });
  document.addEventListener('keyup', (evento) => alCambiarUnaTecla(evento, false), { signal: senal });

  return {
    empezar() {
      enVuelo = true;
      lugarAlEmpezar = ultimoLugar;
      apuntando = undefined;
      desvio = 0;
    },
    avanzar(segundos) {
      desvio += direccionDelTeclado * VELOCIDAD_CON_FLECHAS_POR_SEGUNDO * segundos;
    },
    dedo: () => apuntando,
    desvioConFlechas: () => desvio,
  };
}
