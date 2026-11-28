// Una bolsa de tostadas con volumen: celofán transparente con cuatro tostadas adentro, una etiqueta de cartón rosa
// arriba y un aro para colgarla. Las tostadas van escalonadas (cada una se asoma por arriba de la de enfrente)
// para que se vea cuáles están rotas; las rotas dejan moronas en el fondo, que se ven desde lejos.
//
// El origen de la bolsa es su aro: así, colgada de una pinza o de un gancho, gira desde ahí como un péndulo.

import { CanvasTexture, Group, Mesh, SRGBColorSpace, TorusGeometry, Vector3 } from 'three';
import { animarDurante } from '../comun/animar-durante.ts';
import type { RelojDelJuego } from '../comun/reloj.ts';
import { COLORES, colorPlano, colorSinLuz, contornoDeTinta } from '../comun/escena3d/materiales.ts';
import { formaDeBola, formaDeCaja, formaDeTubo, pieza, piezaTransparente } from '../comun/escena3d/piezas3d.ts';
import { texturaDeFranjas } from '../comun/escena3d/texturas.ts';
import { crearTostada } from '../comun/modelos/tostada.ts';
import type { EstadoDeLaTostada } from '../comun/modelos/tostada.ts';
import { enteroAlAzar, revolver } from '../comun/piezas.ts';

/** La bolsa se arma con medidas cómodas y al final se encoge a este tamaño. */
const ESCALA = 0.8;
/** Con cuatro, cada tostada se asoma lo suficiente para ver si está rota. */
export const TOSTADAS_POR_BOLSA = 4;

// Las medidas de la bolsa ya armada, en unidades del mundo, medidas desde el aro hacia abajo.
/** Del aro al fondo de la bolsa. */
export const ALTO_DE_LA_BOLSA = 2.5 * ESCALA;
export const ANCHO_DE_LA_BOLSA = 1 * ESCALA;
/** Del aro al centro del celofán, donde están las tostadas: ahí se toca la bolsa y ahí choca con otras. */
export const CENTRO_DEL_CUERPO = 1.43 * ESCALA;
export const ALTO_DEL_CUERPO = 2.14 * ESCALA;

// Las medidas antes de encoger, para armarla.
const ARRIBA_DE_LA_ETIQUETA = -0.08;
const ALTO_DE_LA_ETIQUETA = 0.32;
const ARRIBA_DEL_CELOFAN = -0.36;
const FONDO_DEL_CELOFAN = 0.34;
const ALTURA_DE_LA_TOSTADA_DE_ARRIBA = -0.86;
const ESCALON_ENTRE_TOSTADAS = 0.35;
/** Las de abajo van más adelante, para que tapen la parte de abajo de la de atrás y no la de arriba. */
const AVANCE_ENTRE_TOSTADAS = 0.06;
const ALTURA_DE_LAS_MORONAS = -2.36;
const MORONAS_POR_TOSTADA_ROTA = 3;
const COLOR_DEL_CELOFAN = '#f7fcff';
const COLOR_DE_LAS_MORONAS = '#d9a24e';
/** Cada tostada va tantito chueca, como quedan en una bolsa de verdad. */
const GIRO_MAXIMO_DE_UNA_TOSTADA_EN_GRADOS = 12;
const GRADOS_POR_RADIAN = 180 / Math.PI;

/**
 * La etiquetita con el número va al centro de la etiqueta de cartón, adentro del ancho de su bolsa: en la orilla
 * caía entre dos bolsas del huacal y no se sabía de cuál era. Ahí tampoco tapa las tostadas, que es donde se
 * cuentan las rotas. Medidas antes de encoger.
 */
const LADO_DE_LA_ETIQUETITA = 0.4;
const ALTURA_DE_LA_ETIQUETITA = ARRIBA_DE_LA_ETIQUETA - ALTO_DE_LA_ETIQUETA / 2;
/** Enfrente del cartón y de la pinza de las bolsas colgadas, para que ninguno la tape. */
const ADELANTO_DE_LA_ETIQUETITA = 0.2;
/** Tantito chueca, como un papelito pegado a mano (en radianes). */
const GIRO_DE_LA_ETIQUETITA = -0.08;

const DURACION_DEL_BRINCO_AL_CONTAR_EN_MILISEGUNDOS = 420;
const CRECIDA_AL_CONTAR = 0.28;
const AVANCE_AL_CONTAR = 0.35;

export interface BolsaDeTostadas {
  /** La bolsa entera. Su origen es el aro. */
  readonly figura: Group;
  /** Cuántas tostadas rotas trae ahorita. */
  rotas(): number;
  /** Hace brincar, una por una, las tostadas rotas mientras se cuentan: llama a `alContar` con cada número. */
  contarRotas(alContar: (cuantas: number) => Promise<void>, reloj: RelojDelJuego): Promise<void>;
  /** Una tostada entera se cuartea (por un golpe o un jalón). Devuelve si había alguna entera que romper. */
  romperUna(): boolean;
  /** Le cuelga una etiqueta con un número (cuántas rotas trae), para que se pueda comparar con las demás. */
  ponerEtiqueta(numero: number): void;
}

/** Una tostada dentro de la bolsa: su figura (que se cambia si se rompe) y cómo está. */
interface TostadaEnLaBolsa {
  figura: Mesh;
  estado: EstadoDeLaTostada;
}

/** Una bolsa con `rotas` tostadas rotas (de 0 a 4), revueltas entre las enteras. */
export function crearBolsaDeTostadas(rotas: number): BolsaDeTostadas {
  const armada = new Group();
  armada.add(crearAro(), crearEtiquetaDeCarton(), crearCelofan(), crearBrillo());
  const tostadas = acomodarTostadas(armada, rotas);
  const moronas = new Group();
  armada.add(moronas);
  for (let i = 0; i < rotas; i++) agregarMoronas(moronas);

  armada.scale.setScalar(ESCALA);
  const figura = new Group();
  figura.add(armada);
  let etiqueta: Mesh | undefined;

  return {
    figura,
    rotas: () => tostadas.filter((tostada) => tostada.estado !== 'entera').length,
    async contarRotas(alContar, reloj) {
      let cuantas = 0;
      for (const tostada of tostadas) {
        if (tostada.estado === 'entera') continue;
        cuantas += 1;
        void brincarAlContar(tostada.figura, reloj);
        await alContar(cuantas);
        if (reloj.senal.aborted) return;
      }
    },
    romperUna() {
      const enteras = tostadas.filter((tostada) => tostada.estado === 'entera');
      if (enteras.length === 0) return false;
      const laQueSeRompe = enteras[enteroAlAzar(0, enteras.length - 1)]!; // el índice está dentro de la lista
      cambiarTostada(armada, laQueSeRompe, 'cuarteada');
      agregarMoronas(moronas);
      return true;
    },
    ponerEtiqueta(numero) {
      etiqueta?.removeFromParent();
      etiqueta = crearEtiquetaConNumero(numero);
      armada.add(etiqueta);
    },
  };
}

/** Las cinco tostadas, escalonadas de arriba (atrás) hacia abajo (adelante). Las rotas quedan en lugares al azar. */
function acomodarTostadas(armada: Group, rotas: number): TostadaEnLaBolsa[] {
  const estados: EstadoDeLaTostada[] = [];
  for (let i = 0; i < TOSTADAS_POR_BOLSA; i++) {
    if (i >= rotas) {
      estados.push('entera');
    } else {
      // Mitad cuarteadas y mitad mordidas, para que no todas las rotas se vean igual.
      estados.push(i % 2 === 0 ? 'mordida' : 'cuarteada');
    }
  }
  return revolver(estados).map((estado, lugar) => {
    const tostada: TostadaEnLaBolsa = { figura: crearTostada(estado), estado };
    colocarTostada(tostada.figura, lugar);
    armada.add(tostada.figura);
    return tostada;
  });
}

function colocarTostada(figura: Mesh, lugar: number): void {
  figura.position.set(0, ALTURA_DE_LA_TOSTADA_DE_ARRIBA - lugar * ESCALON_ENTRE_TOSTADAS, -0.1 + lugar * AVANCE_ENTRE_TOSTADAS);
  // El giro es poquito y nunca esconde la parte de arriba, que es donde se ven la grieta y la mordida.
  figura.rotation.z = enteroAlAzar(-GIRO_MAXIMO_DE_UNA_TOSTADA_EN_GRADOS, GIRO_MAXIMO_DE_UNA_TOSTADA_EN_GRADOS) / GRADOS_POR_RADIAN;
}

/** Cambia la figura de una tostada por la de otro estado, en el mismo lugar. */
function cambiarTostada(armada: Group, tostada: TostadaEnLaBolsa, estado: EstadoDeLaTostada): void {
  const nueva = crearTostada(estado);
  nueva.position.copy(tostada.figura.position);
  nueva.rotation.copy(tostada.figura.rotation);
  armada.remove(tostada.figura);
  armada.add(nueva);
  tostada.figura = nueva;
  tostada.estado = estado;
}

/** La tostada se adelanta y crece un momento, para que se vea cuál se está contando. */
function brincarAlContar(figura: Mesh, reloj: RelojDelJuego): Promise<void> {
  const z = figura.position.z;
  return animarDurante(reloj, DURACION_DEL_BRINCO_AL_CONTAR_EN_MILISEGUNDOS, (avance) => {
    const cuanto = Math.sin(avance * Math.PI);
    figura.scale.setScalar(1 + CRECIDA_AL_CONTAR * cuanto);
    figura.position.z = z + AVANCE_AL_CONTAR * cuanto;
  });
}

function crearAro(): Mesh {
  const forma = new TorusGeometry(0.09, 0.025, 8, 20);
  const aro = new Mesh(forma, colorPlano(COLORES.maderaOscura));
  aro.add(new Mesh(forma, contornoDeTinta()));
  return aro;
}

/** La etiqueta de cartón doblada sobre la boca de la bolsa, rosa con una franja amarilla. */
function crearEtiquetaDeCarton(): Mesh {
  const franjas = texturaDeFranjas([[COLORES.rosaMexicano, 2], [COLORES.amarillo, 1], [COLORES.rosaMexicano, 2]]);
  const etiqueta = pieza(formaDeCaja(1.04, ALTO_DE_LA_ETIQUETA, 0.08, 0.03), colorPlano('#ffffff', franjas));
  etiqueta.position.y = ARRIBA_DE_LA_ETIQUETA - ALTO_DE_LA_ETIQUETA / 2;
  return etiqueta;
}

function crearCelofan(): Group {
  const alto = ALTO_DE_LA_BOLSA / ESCALA + ARRIBA_DEL_CELOFAN;
  const celofan = piezaTransparente(formaDeCaja(1, alto, FONDO_DEL_CELOFAN, 0.12), COLOR_DEL_CELOFAN);
  celofan.position.y = ARRIBA_DEL_CELOFAN - alto / 2;
  return celofan;
}

/** Un brillo blanco en el celofán, del lado de donde viene la luz: es lo que hace que se vea plástico. */
function crearBrillo(): Mesh {
  const puntos = [new Vector3(-0.36, -0.6, 0.18), new Vector3(-0.39, -1.1, 0.18), new Vector3(-0.38, -1.6, 0.18)];
  return new Mesh(formaDeTubo(puntos, 0.025), colorSinLuz(COLORES.crema));
}

/** Unas moronas en el fondo de la bolsa, adelante de las tostadas: la pista de que algo se rompió. */
function agregarMoronas(moronas: Group): void {
  for (let i = 0; i < MORONAS_POR_TOSTADA_ROTA; i++) {
    const morona = pieza(formaDeBola(0.05), COLOR_DE_LAS_MORONAS);
    morona.scale.set(1.3, 0.7, 1);
    const x = enteroAlAzar(-36, 36) / 100;
    morona.position.set(x, ALTURA_DE_LAS_MORONAS + enteroAlAzar(0, 6) / 100, 0.12);
    moronas.add(morona);
  }
}

/** Una etiquetita de papel con un número, pegada al centro de la etiqueta de cartón. */
function crearEtiquetaConNumero(numero: number): Mesh {
  const forma = formaDeCaja(LADO_DE_LA_ETIQUETITA, LADO_DE_LA_ETIQUETITA, 0.03, 0.04);
  const etiqueta = pieza(forma, colorPlano('#ffffff', texturaDelNumero(numero)));
  etiqueta.position.set(0, ALTURA_DE_LA_ETIQUETITA, ADELANTO_DE_LA_ETIQUETITA);
  etiqueta.rotation.z = GIRO_DE_LA_ETIQUETITA;
  return etiqueta;
}

/** Un papelito crema con el número grande en café. Los números sí van escritos: se leen sin saber leer. */
function texturaDelNumero(numero: number): CanvasTexture {
  const LADO_EN_PIXELES = 128;
  const lienzo = document.createElement('canvas');
  lienzo.width = LADO_EN_PIXELES;
  lienzo.height = LADO_EN_PIXELES;
  const pincel = lienzo.getContext('2d');
  if (pincel === null) throw new Error('[tostadas] el navegador no dejó pintar la etiqueta');
  pincel.fillStyle = COLORES.crema;
  pincel.fillRect(0, 0, LADO_EN_PIXELES, LADO_EN_PIXELES);
  pincel.fillStyle = COLORES.tinta;
  pincel.font = `900 ${LADO_EN_PIXELES * 0.72}px ui-rounded, "Trebuchet MS", system-ui, sans-serif`;
  pincel.textAlign = 'center';
  pincel.textBaseline = 'middle';
  pincel.fillText(String(numero), LADO_EN_PIXELES / 2, LADO_EN_PIXELES * 0.55);
  const textura = new CanvasTexture(lienzo);
  textura.colorSpace = SRGBColorSpace;
  return textura;
}
