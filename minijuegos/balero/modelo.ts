// Las figuras del balero, con volumen: el palito con su mango, el barrilito, la mano de Pardi que lo sostiene,
// la tarima de madera y las luces que guían a quien juega. Aquí solo se les da forma y color;
// dónde se pone cada una y cómo se mueve está en juguete.ts.
//
// Las medidas están en unidades del mundo. El origen (el punto 0, 0, 0) es el nudo del cordón en el palito:
// «y» crece hacia arriba, «x» hacia la derecha y «z» hacia quien juega.

import { BackSide, CylinderGeometry, Group, Mesh, TorusGeometry } from 'three';
import { COLORES, colorPlano, colorSinLuz } from '../comun/escena3d/materiales.ts';
import { formaDeBola, formaDeTorno, pieza, sombraDePiso } from '../comun/escena3d/piezas3d.ts';
import { texturaDeFranjas } from '../comun/escena3d/texturas.ts';

/** Qué tan abajo del nudo está el piso de la tarima. */
export const ALTURA_DEL_PISO = -2.45;
/** Del centro del barrilito a su nudo, que está en la parte de arriba. */
export const ALTURA_DEL_NUDO_DEL_BARRILITO = 0.46;

const COLOR_DEL_BARRILITO_OSCURO = '#8a1a12';
const COLOR_DEL_PALITO = '#e9b45a';
const LADOS_DE_LO_REDONDO = 32;
const CUARTO_DE_VUELTA = Math.PI / 2;

/** El palito: la vara de madera, la copa amarilla donde se amarra el cordón y el mango turquesa con sus dos rayas. */
export function crearPalito(): Group {
  const palito = new Group();
  const vara = pieza(formaDeTorno([[0, -0.3], [0.075, -0.3], [0.075, 0.95], [0.05, 1.01], [0, 1.03]], false), COLOR_DEL_PALITO);
  const copa = pieza(formaDeTorno([[0, -0.26], [0.18, -0.26], [0.26, 0], [0.1, 0.03], [0, 0.03]], false), COLORES.amarillo);
  const mango = pieza(formaDeTorno([[0, -1.2], [0.13, -1.18], [0.185, -1.06], [0.185, -0.36], [0.13, -0.24], [0, -0.24]]), COLORES.turquesa);
  palito.add(vara, copa, mango);

  for (const alturaDeLaRaya of [-0.52, -0.92]) {
    const GROSOR_DE_LA_RAYA = 0.016;
    const raya = new Mesh(new TorusGeometry(0.187, GROSOR_DE_LA_RAYA, 6, LADOS_DE_LO_REDONDO), colorSinLuz(COLORES.tinta));
    raya.rotation.x = CUARTO_DE_VUELTA;
    raya.position.y = alturaDeLaRaya;
    palito.add(raya);
  }
  return palito;
}

/**
 * El barrilito, con su centro en el origen del grupo: rojo con una franja turquesa y otra amarilla,
 * una bolita arriba (donde se amarra el cordón) y el hoyo abajo (por donde entra el palito).
 */
export function crearBarrilito(): Group {
  const barrilito = new Group();
  const franjas = texturaDeFranjas([
    [COLOR_DEL_BARRILITO_OSCURO, 5],
    [COLORES.rojo, 3],
    [COLORES.turquesa, 2],
    [COLORES.rojo, 1.2],
    [COLORES.amarillo, 2],
    [COLORES.rojo, 9],
  ]);
  const perfil = formaDeTorno([[0, -0.44], [0.3, -0.44], [0.385, -0.35], [0.415, -0.1], [0.4, 0.13], [0.33, 0.32], [0.18, 0.43], [0, 0.46]]);
  // El color es blanco porque el color de verdad lo ponen las franjas.
  const cuerpo = pieza(perfil, colorPlano('#ffffff', franjas));

  const bolita = pieza(formaDeBola(0.07), COLORES.amarillo);
  bolita.position.y = ALTURA_DEL_NUDO_DEL_BARRILITO;

  // El hoyo es una mancha de tinta pegada por debajo: solo se ve cuando el barrilito da una maroma.
  const hoyo = sombraDePiso(0.16);
  hoyo.material = colorSinLuz(COLORES.tinta);
  hoyo.rotation.x = CUARTO_DE_VUELTA;
  hoyo.position.y = -0.445;

  barrilito.add(cuerpo, bolita, hoyo);
  return barrilito;
}

/**
 * La mano de Pardi agarrando el mango: un puño con tres deditos. No lleva brazo, como las manos de las
 * caricaturas: un brazo taparía la luz y el barrilito, que cuelgan justo debajo.
 */
export function crearMano(): Group {
  const ALTURA_DE_LA_MANO = -0.72;
  const mano = new Group();
  const puno = pieza(formaDeBola(0.29), COLORES.amarillo);
  puno.scale.set(1.05, 0.9, 1.05);
  puno.position.set(0, ALTURA_DE_LA_MANO, 0.02);
  mano.add(puno);

  // Tres deditos que abrazan el mango por enfrente.
  for (const ladoDelDedo of [-1, 0, 1]) {
    const dedo = pieza(formaDeBola(0.105), COLORES.amarilloClaro);
    dedo.scale.set(1, 1.25, 1);
    dedo.position.set(ladoDelDedo * 0.17, ALTURA_DE_LA_MANO + 0.02, 0.27 - Math.abs(ladoDelDedo) * 0.05);
    mano.add(dedo);
  }
  return mano;
}

/** La tarima redonda de madera sobre la que se juega. Su piso queda a la altura `ALTURA_DEL_PISO`. */
export function crearTarima(): Mesh {
  const tarima = pieza(formaDeTorno([[0, -0.28], [1.75, -0.28], [1.75, -0.06], [1.68, 0], [0, 0]], false), COLORES.maderaClara);
  tarima.position.y = ALTURA_DEL_PISO;
  return tarima;
}

/** Una luz que se puede prender y apagar: un rayo que baja hasta el piso y el círculo que deja en la tarima. */
export interface Luz {
  /** Las dos partes juntas, para agregarlas a la escena y moverlas. */
  readonly figura: Group;
  /** Prende o apaga la luz. Apagada se ve tenue; prendida, brillante. */
  encender(encendida: boolean): void;
  /** El círculo del piso late despacito, para que la mirada lo encuentre. Se llama en cada cuadro. */
  latir(segundos: number): void;
}

/**
 * El rayo es del amarillo fuerte de la paleta, que sí resalta sobre el fondo rojo del puesto.
 * Apagado se sigue viendo, para que quien juega sepa siempre dónde está la luz.
 */
const OPACIDAD_DEL_RAYO_APAGADO = 0.35;
const OPACIDAD_DEL_RAYO_ENCENDIDO = 0.85;
const OPACIDAD_DEL_CIRCULO_APAGADO = 0.55;
const OPACIDAD_DEL_CIRCULO_ENCENDIDO = 1;
/** El latido del círculo: cuántas veces por segundo y cuánto crece de más. Prendido late más fuerte. */
const LATIDOS_POR_SEGUNDO = 1.4;
const CRECIDA_DEL_LATIDO_APAGADO = 0.05;
const CRECIDA_DEL_LATIDO_ENCENDIDO = 0.14;
/** A qué distancia abajo del nudo empieza la luz del vaivén: debajo de la mano, para no taparla. */
const INICIO_DE_LA_LUZ_DEL_VAIVEN = 1.25;
/** Hasta qué altura sube la columna de luz que marca dónde va a caer el barrilito. */
const ALTURA_DE_LA_COLUMNA_DE_LUZ = 2.4;
const GRADOS_POR_RADIAN = 180 / Math.PI;

/**
 * La luz del vaivén: un rayo que baja desde abajo del mango, abriéndose hasta el piso. `anguloEnGrados` es qué
 * tanto se abre hacia cada lado: lo mismo que la tolerancia del juego, así el barrilito está «en la luz» justo
 * cuando lanzarlo lo deja caer sobre el palito.
 */
export function crearLuzDelVaiven(anguloEnGrados: number): Luz {
  const pendiente = Math.tan(anguloEnGrados / GRADOS_POR_RADIAN);
  return crearLuz(INICIO_DE_LA_LUZ_DEL_VAIVEN * pendiente, -ALTURA_DEL_PISO * pendiente, -INICIO_DE_LA_LUZ_DEL_VAIVEN);
}

/** La luz que marca dónde va a caer el barrilito lanzado: una columna derecha, del ancho en el que se le atrapa. */
export function crearLuzDeDondeCae(radio: number): Luz {
  return crearLuz(radio, radio, ALTURA_DE_LA_COLUMNA_DE_LUZ);
}

/** Un rayo de luz redondo que baja desde `alturaDeArriba` hasta el piso, con un radio arriba y otro abajo. */
function crearLuz(radioArriba: number, radioAbajo: number, alturaDeArriba: number): Luz {
  const altoDelRayo = alturaDeArriba - ALTURA_DEL_PISO;
  // Un cilindro sin tapas (`true`): solo se ve su pared, como un rayo de luz.
  const colorDelRayo = colorSinLuz(COLORES.amarillo, OPACIDAD_DEL_RAYO_APAGADO);
  // Solo se pinta la pared de atrás del rayo: la de enfrente pasaría por encima de la mano y del palito
  // y los dejaría deslavados. Tampoco aparta a nadie de la vista (`depthWrite`): es luz, no una pared.
  colorDelRayo.side = BackSide;
  colorDelRayo.depthWrite = false;
  const rayo = new Mesh(new CylinderGeometry(radioArriba, radioAbajo, altoDelRayo, LADOS_DE_LO_REDONDO, 1, true), colorDelRayo);
  rayo.position.y = alturaDeArriba - altoDelRayo / 2;

  const circulo = sombraDePiso(radioAbajo);
  const colorDelCirculo = colorSinLuz(COLORES.amarilloClaro, OPACIDAD_DEL_CIRCULO_APAGADO);
  colorDelCirculo.depthWrite = false;
  circulo.material = colorDelCirculo;
  let estaEncendida = false;
  // Tantito arriba del piso, para que la tarima no lo tape.
  circulo.position.y = ALTURA_DEL_PISO + 0.01;

  const figura = new Group();
  figura.add(rayo, circulo);
  return {
    figura,
    encender(encendida) {
      estaEncendida = encendida;
      colorDelRayo.opacity = encendida ? OPACIDAD_DEL_RAYO_ENCENDIDO : OPACIDAD_DEL_RAYO_APAGADO;
      colorDelCirculo.opacity = encendida ? OPACIDAD_DEL_CIRCULO_ENCENDIDO : OPACIDAD_DEL_CIRCULO_APAGADO;
    },
    latir(segundos) {
      const crecida = estaEncendida ? CRECIDA_DEL_LATIDO_ENCENDIDO : CRECIDA_DEL_LATIDO_APAGADO;
      // El seno va y viene entre -1 y 1; pasado a «de 0 a 1», el círculo nunca se hace más chico que la luz.
      const latido = (1 + Math.sin(segundos * LATIDOS_POR_SEGUNDO * 2 * Math.PI)) / 2;
      circulo.scale.setScalar(1 + crecida * latido);
    },
  };
}
