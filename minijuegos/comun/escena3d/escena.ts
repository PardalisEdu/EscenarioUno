// Una escena en tres dimensiones para un minijuego: un lienzo transparente donde se dibujan figuras con volumen
// (el balero, las verduras, los chiles) encima del fondo de colores del marco.
//
// Usa Three.js, la misma librería con la que el motor dibuja el mercado. Aquí se encarga de lo aburrido:
// crear el lienzo, poner la cámara y las luces, dibujar cada cuadro, seguir el tamaño de la pantalla
// y soltar todo cuando el minijuego se cierra.
//
// Las figuras se arman con las piezas de `piezas3d.ts` y los colores de `materiales.ts`.

import { AmbientLight, DirectionalLight, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import type { Material, Object3D, Texture } from 'three';
import { crear } from '../piezas.ts';
import type { RelojDelJuego } from '../reloj.ts';
import { ajustarContornoALaCamara } from './materiales.ts';

/** Qué parte del mundo se ve y desde dónde. */
export interface Encuadre {
  /** El punto del mundo que queda en el centro del lienzo. */
  readonly mira: Vector3;
  /** Hacia dónde está la cámara, vista desde el punto que mira. Solo importa la dirección, no el largo. */
  readonly desde: Vector3;
  /** El ancho y el alto del mundo que siempre deben caber, alrededor del punto que mira, sea cual sea la pantalla. */
  readonly ancho: number;
  readonly alto: number;
  /**
   * Qué tan abierta es la vista de la cámara, en grados. Con una vista abierta lo cercano se ve mucho más grande
   * que lo lejano (más «profundidad»), pero lo que está en las orillas se deforma; con una cerrada todo se ve más parejo.
   * Si no se dice, se usa `APERTURA_NORMAL_EN_GRADOS`.
   */
  readonly aperturaEnGrados?: number;
}

/**
 * El momento de un cuadro, para las animaciones que nunca terminan (mecerse, girar despacito).
 * Los segundos son del juego: no corren mientras está en pausa.
 */
export interface Momento {
  /** Segundos de juego desde que se creó la escena. */
  readonly segundos: number;
  /** Segundos de juego desde el cuadro anterior. */
  readonly segundosDesdeElCuadroAnterior: number;
}

/** Un punto del lienzo, en píxeles desde su esquina de arriba a la izquierda. */
export interface PuntoDelLienzo {
  readonly x: number;
  readonly y: number;
}

export interface Escena3D {
  /** Aquí se agregan las figuras: `escena3d.mundo.add(figura)`. */
  readonly mundo: Scene;
  readonly lienzo: HTMLCanvasElement;
  /**
   * Llama a `alAvanzar` justo antes de dibujar cada cuadro. Sirve para lo que se mueve todo el tiempo.
   * Devuelve una función que, al llamarla, hace que ya no se le llame más.
   */
  enCadaCuadro(alAvanzar: (momento: Momento) => void): () => void;
  /**
   * Llama a `alCambiar` cada vez que el lienzo cambia de tamaño (y una vez al principio). Sirve para lo que depende
   * de la forma de la pantalla, como escoger otro encuadre. Para poner algo del DOM encima de una figura se usa
   * `alMoverseLaCamara`: el tamaño no es lo único que cambia dónde se ve una figura.
   */
  alCambiarDeTamano(alCambiar: () => void): void;
  /**
   * Llama a `alMoverse` cada vez que cambia dónde se ve el mundo en el lienzo: al cambiar de tamaño el lienzo y al
   * mover la cámara con `encuadrar` (y una vez al principio). Aquí se recoloca lo de HTML que va encima de las
   * figuras, para que siga a su figura también mientras la cámara se acerca o se aleja.
   */
  alMoverseLaCamara(alMoverse: () => void): void;
  /** En qué punto del lienzo se ve un punto del mundo. Sirve para poner un botón del DOM encima de una figura. */
  puntoEnElLienzo(posicionEnElMundo: Vector3): PuntoDelLienzo;
  /** Cuántos píxeles mide en el lienzo algo de ese tamaño que esté en ese punto del mundo. */
  tamanoEnElLienzo(posicionEnElMundo: Vector3, tamanoEnElMundo: number): number;
  /**
   * El camino contrario: qué punto del mundo se ve en un lugar del lienzo. El lugar se da en fracciones
   * (0 es la orilla izquierda o la de arriba; 1, la derecha o la de abajo) y el punto que se entrega está
   * en el «plano de enfrente»: la pared imaginaria, parada de frente a quien juega, que pasa por donde mira la cámara.
   */
  puntoDelMundoEn(fraccionX: number, fraccionY: number): Vector3;
  /**
   * Mueve la cámara a otro encuadre, de golpe (para un movimiento suave, se llama en cada cuadro con un encuadre
   * un poco más cerca del final). La apertura se queda la del principio. Lo de HTML que se puso encima de las
   * figuras con `alMoverseLaCamara` se recoloca en ese momento.
   */
  encuadrar(nuevoEncuadre: Encuadre): void;
}

/** Más píxeles que estos por punto de pantalla ya no se notan y sí cansan a una tablet sencilla. */
const DENSIDAD_MAXIMA_DE_PIXELES = 2;
const APERTURA_NORMAL_EN_GRADOS = 30;
/**
 * Con estas dos luces, una cara que mira a la luz se pinta con su color tal cual y una que le da la espalda,
 * un poco más oscura. Three.js mide la luz de forma que «pi» es «toda la luz»: por eso se multiplica.
 */
const LUZ_DE_TODOS_LADOS = 0.72 * Math.PI;
const LUZ_DEL_SOL = 0.28 * Math.PI;
/** La luz llega de arriba, de la izquierda y de enfrente: así la sombra queda abajo a la derecha, como en los dibujos. */
const DE_DONDE_VIENE_EL_SOL = new Vector3(-0.5, 1, 0.8);
const GRADOS_POR_RADIAN = 180 / Math.PI;

/**
 * Crea la escena dentro de `padre` (el lienzo lo llena por completo) y empieza a dibujarla en cada cuadro del
 * reloj del juego (normalmente, el marco): mientras el juego está en pausa no se mueve nada, y el lienzo se queda
 * con el último cuadro. Cuando la señal del reloj se dispara, deja de dibujar y suelta la memoria de la tarjeta de video.
 */
export function crearEscena3D(padre: HTMLElement, encuadreInicial: Encuadre, reloj: RelojDelJuego): Escena3D {
  const { senal } = reloj;
  let encuadre = encuadreInicial;
  const lienzo = crear('canvas', 'mj-lienzo-3d', padre);
  // `alpha` deja el lienzo transparente donde no hay figuras: se ve el fondo del minijuego.
  const dibujante = new WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true });
  dibujante.setPixelRatio(Math.min(devicePixelRatio, DENSIDAD_MAXIMA_DE_PIXELES));

  const mundo = new Scene();
  const apertura = encuadreInicial.aperturaEnGrados ?? APERTURA_NORMAL_EN_GRADOS;
  const tangenteDeMediaApertura = Math.tan(apertura / 2 / GRADOS_POR_RADIAN);
  const camara = new PerspectiveCamera(apertura);
  ajustarContornoALaCamara(apertura);
  const sol = new DirectionalLight('#ffffff', LUZ_DEL_SOL);
  sol.position.copy(DE_DONDE_VIENE_EL_SOL);
  mundo.add(new AmbientLight('#ffffff', LUZ_DE_TODOS_LADOS), sol);

  const loQueSeMueveSiempre: ((momento: Momento) => void)[] = [];
  const losQueSiguenElTamano: (() => void)[] = [];
  const losQueSiguenALaCamara: (() => void)[] = [];

  /** Vuelve a poner lo de HTML encima de sus figuras, con la cámara como está ahora. */
  function seguirALaCamara(): void {
    for (const alMoverse of losQueSiguenALaCamara) {
      alMoverse();
    }
  }

  function acomodarAlTamano(): void {
    const ancho = padre.clientWidth;
    const alto = padre.clientHeight;
    if (ancho === 0 || alto === 0) return;
    // `false`: el tamaño en pantalla lo decide el CSS; aquí solo se ajusta cuántos píxeles se dibujan.
    dibujante.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    colocarCamara(camara, encuadre, tangenteDeMediaApertura);
    for (const alCambiar of losQueSiguenElTamano) {
      alCambiar();
    }
    // Después de los del tamaño: alguno pudo escoger otro encuadre, y lo de encima debe quedar con la cámara final.
    seguirALaCamara();
    // Se dibuja de una vez: al cambiar de tamaño el lienzo se borra, y sin esto parpadearía.
    dibujante.render(mundo, camara);
  }
  const vigilanteDelTamano = new ResizeObserver(acomodarAlTamano);
  vigilanteDelTamano.observe(padre);
  acomodarAlTamano();

  let segundosDesdeQueSeCreo = 0;
  const dejarDeDibujar = reloj.enCadaCuadro(dibujarCuadro);

  function dibujarCuadro(segundosDesdeElCuadroAnterior: number): void {
    segundosDesdeQueSeCreo += segundosDesdeElCuadroAnterior;
    const momento: Momento = { segundos: segundosDesdeQueSeCreo, segundosDesdeElCuadroAnterior };
    // Se recorre una copia: lo que se mueve puede quitarse a sí mismo de la lista cuando termina.
    for (const alAvanzar of [...loQueSeMueveSiempre]) {
      alAvanzar(momento);
    }
    dibujante.render(mundo, camara);
  }

  senal.addEventListener(
    'abort',
    () => {
      dejarDeDibujar();
      vigilanteDelTamano.disconnect();
      soltarFiguras(mundo);
      dibujante.dispose();
    },
    { once: true },
  );

  return {
    mundo,
    lienzo,
    enCadaCuadro(alAvanzar) {
      loQueSeMueveSiempre.push(alAvanzar);
      return () => {
        const lugar = loQueSeMueveSiempre.indexOf(alAvanzar);
        if (lugar >= 0) {
          loQueSeMueveSiempre.splice(lugar, 1);
        }
      };
    },
    alCambiarDeTamano(alCambiar) {
      losQueSiguenElTamano.push(alCambiar);
      alCambiar();
    },
    alMoverseLaCamara(alMoverse) {
      losQueSiguenALaCamara.push(alMoverse);
      alMoverse();
    },
    puntoEnElLienzo(posicionEnElMundo) {
      // `project` convierte el punto a «de -1 a 1» en cada dirección de la pantalla, con el 1 de «y» hacia arriba.
      const proyectado = posicionEnElMundo.clone().project(camara);
      return {
        x: ((proyectado.x + 1) / 2) * padre.clientWidth,
        y: ((1 - proyectado.y) / 2) * padre.clientHeight,
      };
    },
    tamanoEnElLienzo(posicionEnElMundo, tamanoEnElMundo) {
      const distancia = camara.position.distanceTo(posicionEnElMundo);
      const altoVisibleAEsaDistancia = 2 * distancia * tangenteDeMediaApertura;
      return (tamanoEnElMundo / altoVisibleAEsaDistancia) * padre.clientHeight;
    },
    puntoDelMundoEn(fraccionX, fraccionY) {
      // `unproject` es lo contrario de `project`: de un lugar de la pantalla saca un punto del mundo que se ve ahí.
      // Con ese punto y la cámara se traza una línea recta, y se sigue hasta que toca el plano de enfrente.
      const puntoDeLaLinea = new Vector3(fraccionX * 2 - 1, 1 - fraccionY * 2, 0).unproject(camara);
      const direccion = puntoDeLaLinea.sub(camara.position);
      const pasosHastaElPlano = (encuadre.mira.z - camara.position.z) / direccion.z;
      return camara.position.clone().addScaledVector(direccion, pasosHastaElPlano);
    },
    encuadrar(nuevoEncuadre) {
      encuadre = nuevoEncuadre;
      colocarCamara(camara, encuadre, tangenteDeMediaApertura);
      // Sin esto, los botones invisibles se quedan donde se veían las figuras con la cámara anterior: si la
      // pantalla cambió de tamaño con la cámara de cerca, ya no se podría tocar cada bolsa donde se ve.
      seguirALaCamara();
    },
  };
}

/** Aleja la cámara lo justo para que quepa todo el encuadre, a lo ancho y a lo alto. */
function colocarCamara(camara: PerspectiveCamera, encuadre: Encuadre, tangenteDeMediaApertura: number): void {
  const distanciaParaElAlto = encuadre.alto / 2 / tangenteDeMediaApertura;
  const distanciaParaElAncho = encuadre.ancho / 2 / (tangenteDeMediaApertura * camara.aspect);
  const distancia = Math.max(distanciaParaElAlto, distanciaParaElAncho);
  const direccion = encuadre.desde.clone().normalize();
  camara.position.copy(encuadre.mira).addScaledVector(direccion, distancia);
  camara.lookAt(encuadre.mira);
  camara.updateProjectionMatrix();
  // Lo que pregunta dónde cae un punto en pantalla necesita la cámara ya acomodada, no la del cuadro anterior.
  camara.updateMatrixWorld();
}

/** Suelta la memoria de video de todas las figuras: sus formas, sus colores y sus texturas. */
function soltarFiguras(mundo: Scene): void {
  mundo.traverse((figura) => {
    if (!tieneFormaYMaterial(figura)) return;
    figura.geometry.dispose();
    const materiales = Array.isArray(figura.material) ? figura.material : [figura.material];
    for (const material of materiales) {
      soltarMaterial(material);
    }
  });
}

interface FiguraConFormaYMaterial extends Object3D {
  readonly geometry: { dispose(): void };
  readonly material: Material | Material[];
}

function tieneFormaYMaterial(figura: Object3D): figura is FiguraConFormaYMaterial {
  return 'geometry' in figura && 'material' in figura;
}

function soltarMaterial(material: Material): void {
  for (const nombre of ['map', 'gradientMap'] as const) {
    if (!(nombre in material)) continue;
    const textura = (material as Material & Partial<Record<typeof nombre, Texture | null>>)[nombre]; // se acaba de comprobar que tiene ese campo
    textura?.dispose();
  }
  material.dispose();
}
