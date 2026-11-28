// Una verdura con volumen puesta en la mesa, con el botón invisible que la hace tocable.
//
// La figura es solo un dibujo; lo que se toca es un botón de HTML colocado justo encima. Así se puede elegir
// con el teclado y un lector de pantalla dice su nombre, igual que cuando las verduras eran imágenes.
//
// Mientras nadie la toca, la verdura se mece tantito para que se note que tiene volumen; al pasarle el ratón
// o enfocarla con el teclado, se levanta.

import { Box3, Group, Vector3 } from 'three';
import type { Object3D } from 'three';
import type { Momento } from '../comun/escena3d/escena.ts';
import { pideMenosMovimiento } from '../comun/escena3d/movimientos.ts';
import { ponerEncima } from '../comun/escena3d/encima.ts';
import { sombraDePiso } from '../comun/escena3d/piezas3d.ts';
import { crearVerdura } from '../comun/modelos/verduras.ts';
import { crear } from '../comun/piezas.ts';
import type { Puesto, SobreLaMesa } from './puesto.ts';

/** Cuánto gira hacia cada lado al mecerse (en radianes) y qué tan rápido. */
const GIRO_AL_MECERSE = 0.24;
const RAPIDEZ_AL_MECERSE = 1.4;
const ALTURA_AL_LEVANTARSE = 0.28;
/** Qué parte de lo que le falta para llegar a su altura avanza la verdura cada segundo: así sube y baja con suavidad. */
const RAPIDEZ_AL_LEVANTARSE = 10;
/** Cada verdura se mece a su propio ritmo; esto reparte los ritmos según dónde está en la mesa. */
const DESFASE_POR_UNIDAD_DE_MESA = 1.7;

/** La sombra es un poco más chica que la verdura: así se asoma apenas por debajo, como en los dibujos. */
const PARTE_DE_LA_VERDURA_QUE_CUBRE_LA_SOMBRA = 0.8;

/** Dónde va la verdura y cómo se ve. */
export interface LugarDeLaVerdura {
  /** Clave del dibujo de la verdura (`item_…`): dice qué figura hacer. */
  readonly clave: string;
  /** Lo que lee un lector de pantalla. */
  readonly nombre: string;
  /** El punto de la mesa donde se apoya. */
  readonly posicion: Vector3;
  /** Cuánto más grande que su tamaño normal (1 es su tamaño normal, más o menos 1 unidad de ancho). */
  readonly tamano: number;
  /** Clase de CSS del botón. */
  readonly claseDelBoton: string;
  /** Cuánto mide el botón, en unidades del mundo. */
  readonly anchoDelBoton: number;
  readonly altoDelBoton: number;
}

export interface VerduraEnLaMesa {
  /** La figura. Su `position` es el punto de la mesa donde se apoya. */
  readonly figura: Group;
  /** La verdura dentro de la figura (la que se mece y se levanta). */
  readonly verdura: Object3D;
  /** Su sombra sobre la mesa. */
  readonly sombra: Object3D;
  readonly boton: HTMLButtonElement;
  /** Deja de mecerse y de levantarse (para cuando la verdura sale volando o ya fue elegida). */
  soltar(): void;
}

/** `senal` se dispara cuando el minijuego se cierra: con ella se quitan los oyentes del botón. */
export function ponerVerduraEnLaMesa(puesto: Puesto, sobreLaMesa: SobreLaMesa, lugar: LugarDeLaVerdura, senal: AbortSignal): VerduraEnLaMesa {
  // La verdura va dentro de un grupo: el grupo se queda en su lugar de la mesa y la verdura se mece dentro de él.
  const figura = new Group();
  figura.position.copy(lugar.posicion);
  const verdura = crearVerdura(lugar.clave);
  verdura.scale.multiplyScalar(lugar.tamano);
  const sombra = sombraDePiso(radioDeLaSombra(verdura));
  sombra.position.y = 0.01;
  figura.add(sombra, verdura);
  sobreLaMesa.figuras.add(figura);

  const boton = crear('button', lugar.claseDelBoton, sobreLaMesa.elemento);
  boton.type = 'button';
  boton.setAttribute('aria-label', lugar.nombre);
  const centroDelBoton = lugar.posicion.clone();
  centroDelBoton.y += lugar.altoDelBoton / 4;
  ponerEncima(puesto.mesa3d, boton, { centro: centroDelBoton, ancho: lugar.anchoDelBoton, alto: lugar.altoDelBoton });

  let senalada = false;
  for (const evento of ['pointerenter', 'focus']) {
    boton.addEventListener(evento, () => (senalada = true), { signal: senal });
  }
  for (const evento of ['pointerleave', 'blur']) {
    boton.addEventListener(evento, () => (senalada = false), { signal: senal });
  }

  const sinMecerse = pideMenosMovimiento();
  const giroDeReposo = verdura.rotation.y;
  const desfase = (lugar.posicion.x + lugar.posicion.z) * DESFASE_POR_UNIDAD_DE_MESA;
  const dejarDeMecer = puesto.mesa3d.enCadaCuadro((momento: Momento) => {
    if (!sinMecerse) {
      verdura.rotation.y = giroDeReposo + GIRO_AL_MECERSE * Math.sin(momento.segundos * RAPIDEZ_AL_MECERSE + desfase);
    }
    const alturaDeseada = senalada && !boton.disabled ? ALTURA_AL_LEVANTARSE : 0;
    const avance = Math.min(1, RAPIDEZ_AL_LEVANTARSE * momento.segundosDesdeElCuadroAnterior);
    verdura.position.y += (alturaDeseada - verdura.position.y) * avance;
  });

  return { figura, verdura, sombra, boton, soltar: dejarDeMecer };
}

/** El radio de la sombra de una figura: se mide cuánto ocupa la figura sobre la mesa, a lo ancho y a lo hondo. */
function radioDeLaSombra(figura: Group): number {
  const tamano = new Box3().setFromObject(figura).getSize(new Vector3());
  return (Math.max(tamano.x, tamano.z) / 2) * PARTE_DE_LA_VERDURA_QUE_CUBRE_LA_SOMBRA;
}
