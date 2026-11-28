// El puesto de Don Armando, con volumen: la mesa, un palo con tres bolsas de tostadas colgadas de pinzas, un huacal
// con otras tres bolsas apretadas y, enfrente, la bolsa del mandado de Pardi, donde va a parar la bolsa elegida.
//
// Aquí solo se arma y se acomoda todo; escoger la bolsa está en escoger.ts y sacarla, en descolgar.ts y
// sacar-del-huacal.ts. Las bolsas colgadas se mecen solas como péndulos: lo que las empuja (el gancho, un golpe)
// lo deciden esos archivos cambiando su `angulo` y su `velocidadAngular`.
//
// Medidas en unidades del mundo: la mesa está en y = 0, «x» crece a la derecha y «z» hacia quien juega.

import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three';
import type { CuadrosDeAsset } from '../../motor.ts';
import { crearEscena3D } from '../comun/escena3d/escena.ts';
import type { Escena3D } from '../comun/escena3d/escena.ts';
import { ponerEncima } from '../comun/escena3d/encima.ts';
import { COLORES, colorSinLuz } from '../comun/escena3d/materiales.ts';
import { pideMenosMovimiento } from '../comun/escena3d/movimientos.ts';
import { formaDeCaja, formaDeTubo, pieza } from '../comun/escena3d/piezas3d.ts';
import { crearBolsa } from '../comun/modelos/bolsa.ts';
import type { Marco } from '../comun/marco.ts';
import { crear, revolver } from '../comun/piezas.ts';
import { conOtraSenal } from '../comun/reloj.ts';
import { ALTO_DE_LA_BOLSA, ALTO_DEL_CUERPO, ANCHO_DE_LA_BOLSA, CENTRO_DEL_CUERPO, crearBolsaDeTostadas } from './bolsa-de-tostadas.ts';
import type { BolsaDeTostadas } from './bolsa-de-tostadas.ts';
import { cuerpoDeLaBolsa, cuerpoQueSeVe, seEnciman } from './choques.ts';
import type { CuerpoDeBolsa } from './choques.ts';

export type LugarDeLaBolsa = 'colgada' | 'huacal';

/** Cuántas tostadas rotas trae cada bolsa. La de 0 es la buena; las demás se revuelven en los otros lugares. */
const ROTAS_DE_CADA_BOLSA = [0, 1, 2, 2, 3, 4];

const ALTURA_DEL_PALO = 4.45;
const X_DE_LAS_BOLSAS_COLGADAS = [-2.35, -1.1, 0.15];
/** El aro de una bolsa colgada queda tantito abajo del palo, apretado por la pinza. */
export const ALTURA_DE_LOS_AROS_COLGADOS = ALTURA_DEL_PALO - 0.18;
const X_DEL_HUACAL = 4.6;
const ANCHO_DEL_HUACAL = 2.75;
const ALTO_DEL_HUACAL = 0.45;
const FONDO_DEL_HUACAL = 0.55;
/** Las bolsas del huacal van apretadas: entre una y otra apenas cabe un dedo. */
const SEPARACION_EN_EL_HUACAL = ANCHO_DE_LA_BOLSA + 0.04;
const FONDO_DE_LAS_BOLSAS_DEL_HUACAL = 0.06;
export const LUGAR_DE_LA_BOLSA_DEL_MANDADO = new Vector3(1.95, 0, 0.25);
const TAMANO_DE_LA_BOLSA_DEL_MANDADO = 1.1;
/** La boca de la bolsa del mandado: a qué altura está y qué tan ancha es (medidas de comun/modelos/bolsa.ts). */
export const ALTURA_DE_LA_BOCA_DEL_MANDADO = 1.25 * TAMANO_DE_LA_BOLSA_DEL_MANDADO;
export const RADIO_DE_LA_BOCA_DEL_MANDADO = 0.82 * TAMANO_DE_LA_BOLSA_DEL_MANDADO;

/** Una bolsa colgada, quieta, se mece tantito: tantos radianes hacia cada lado, a este ritmo. */
const VAIVEN_EN_REPOSO = 0.035;
const RAPIDEZ_DEL_VAIVEN_EN_REPOSO = 1.3;
/** Cómo se mece una bolsa colgada al empujarla: qué tan fuerte la regresa al centro y qué tan pronto se calma. */
export const GRAVEDAD = 9.8;
const AMORTIGUAMIENTO_POR_SEGUNDO = 1.6;
/**
 * Lo más que se mece una bolsa colgada por un empujón, en radianes (unos 17°). Al llegar a la orilla rebota
 * suavecito. Las tres cuelgan a la misma profundidad: si una topa con su vecina, también rebota (choques.ts).
 */
const COLUMPIO_MAXIMO_DE_LAS_COLGADAS = 0.3;
/** Qué parte de su rapidez conserva una bolsa al rebotar en la orilla de su columpio (y se regresa). */
const REBOTE_EN_LA_ORILLA_DEL_COLUMPIO = 0.3;

/** Lo que dura la boca de Don Armando moviéndose si no se pide otra cosa: más o menos una frase corta. */
const DURACION_DE_UNA_FRASE_EN_MILISEGUNDOS = 1500;
const MILISEGUNDOS_POR_SEGUNDO = 1000;
/** Cuánto sube Don Armando al mecerse mientras habla (en unidades del mundo) y qué tan rápido. */
const VAIVEN_AL_HABLAR = 0.05;
const RAPIDEZ_DEL_VAIVEN_AL_HABLAR = 9;

/** Lo que se ve del puesto completo. Al revisar una bolsa, la cámara se acerca y luego regresa a este encuadre. */
export const ENCUADRE_DEL_PUESTO = { mira: new Vector3(1.1, 2.0, 0), desde: new Vector3(0, 0.18, 1), ancho: 10, alto: 5.3 };

export interface BolsaEnElPuesto {
  readonly bolsa: BolsaDeTostadas;
  readonly lugar: LugarDeLaBolsa;
  /** Dónde está su aro cuando la bolsa está en su lugar. */
  readonly aro: Vector3;
  /** El botón invisible que la cubre: con él se toca, se enfoca con el teclado y la nombra un lector de pantalla. */
  readonly boton: HTMLButtonElement;
  /**
   * Cómo la nombra un lector de pantalla («Bolsa colgada 2», «Bolsa del huacal 1»): cada una distinta, para saber
   * cuál se revisó. Nunca se escribe en pantalla.
   */
  readonly nombre: string;
  /** Qué tan chueca cuelga (en radianes; positivo, el fondo hacia la derecha) y qué tan rápido cambia. */
  angulo: number;
  velocidadAngular: number;
  /** Mientras la tiene el gancho o la mano, el puesto ya no la mece ni la acomoda. */
  tomada: boolean;
}

export interface Puesto {
  readonly escena3d: Escena3D;
  /** La capa de HTML encima de la escena, del mismo tamaño: ahí van los botones. */
  readonly capa: HTMLElement;
  readonly bolsas: readonly BolsaEnElPuesto[];
  readonly bolsaDelMandado: Group;
  /** Don Armando mueve la boca y se mece un momento, mientras dice algo. */
  hablarConDonArmando(milisegundos?: number): void;
}

/** `senal` apaga la escena: se dispara al terminar esta parte (para pasar a pagar) o al cerrar el minijuego. */
export function armarPuesto(marco: Marco, senal: AbortSignal): Puesto {
  marco.area.replaceChildren();
  const pantalla = crear('div', 'tostadas-pantalla', marco.area);
  const lugarDeLaEscena = crear('div', 'tostadas-escena', pantalla);
  // La escena va con el reloj del juego, pero se apaga con la señal del puesto.
  const escena3d = crearEscena3D(lugarDeLaEscena, ENCUADRE_DEL_PUESTO, conOtraSenal(marco, senal));
  const capa = crear('div', 'tostadas-capa', lugarDeLaEscena);

  const donArmando = crearDonArmando(
    escena3d,
    { reposo: marco.contexto.assets.cuadros('spr_armando'), habla: marco.contexto.assets.cuadros('armando_habla') },
    senal,
  );
  escena3d.mundo.add(crearMesa(), crearPalo(), crearHuacal(), donArmando.figura);
  const bolsaDelMandado = crearBolsa();
  bolsaDelMandado.scale.setScalar(TAMANO_DE_LA_BOLSA_DEL_MANDADO);
  bolsaDelMandado.position.copy(LUGAR_DE_LA_BOLSA_DEL_MANDADO);
  escena3d.mundo.add(bolsaDelMandado);

  const lugares = lugaresDeLasBolsas();
  const bolsas = revolver(ROTAS_DE_CADA_BOLSA).map((rotas, indice) => {
    const { lugar, aro, nombre } = lugares[indice]!; // hay tantos lugares como bolsas
    return ponerBolsa(escena3d, capa, { rotas, lugar, aro, nombre });
  });
  mecerLasColgadas(escena3d, bolsas);
  return { escena3d, capa, bolsas, bolsaDelMandado, hablarConDonArmando: donArmando.hablar };
}

/** Coloca una bolsa en la escena, en su lugar, con su botón encima. */
function ponerBolsa(
  escena3d: Escena3D,
  capa: HTMLElement,
  datos: { rotas: number; lugar: LugarDeLaBolsa; aro: Vector3; nombre: string },
): BolsaEnElPuesto {
  const bolsa = crearBolsaDeTostadas(datos.rotas);
  bolsa.figura.position.copy(datos.aro);
  escena3d.mundo.add(bolsa.figura);
  if (datos.lugar === 'colgada') {
    escena3d.mundo.add(crearPinza(datos.aro));
  }
  const boton = crear('button', 'tostadas-bolsa', capa);
  boton.type = 'button';
  boton.setAttribute('aria-label', datos.nombre);
  const centro = datos.aro.clone();
  centro.y -= CENTRO_DEL_CUERPO;
  ponerEncima(escena3d, boton, { centro, ancho: ANCHO_DE_LA_BOLSA, alto: ALTO_DEL_CUERPO });
  return { bolsa, lugar: datos.lugar, aro: datos.aro, boton, nombre: datos.nombre, angulo: 0, velocidadAngular: 0, tomada: false };
}

/** Los seis lugares, de izquierda a derecha en cada parte del puesto, con el nombre que oye un lector de pantalla. */
function lugaresDeLasBolsas(): { lugar: LugarDeLaBolsa; aro: Vector3; nombre: string }[] {
  const colgadas = X_DE_LAS_BOLSAS_COLGADAS.map((x, indice) => ({
    lugar: 'colgada' as const,
    aro: new Vector3(x, ALTURA_DE_LOS_AROS_COLGADOS, 0),
    nombre: `Bolsa colgada ${indice + 1}`,
  }));
  const enElHuacal = [-1, 0, 1].map((lado, indice) => ({
    lugar: 'huacal' as const,
    aro: new Vector3(X_DEL_HUACAL + lado * SEPARACION_EN_EL_HUACAL, FONDO_DE_LAS_BOLSAS_DEL_HUACAL + ALTO_DE_LA_BOLSA, 0),
    nombre: `Bolsa del huacal ${indice + 1}`,
  }));
  return [...colgadas, ...enElHuacal];
}

/**
 * Cada cuadro, las bolsas colgadas que nadie tiene se mecen como péndulos: si algo las empujó, van y vienen
 * hasta calmarse. Encima, un vaivén chiquito que nunca se acaba, como si corriera aire en el mercado.
 */
function mecerLasColgadas(escena3d: Escena3D, bolsas: readonly BolsaEnElPuesto[]): void {
  const conVaiven = !pideMenosMovimiento();
  const largoDelPendulo = CENTRO_DEL_CUERPO;
  escena3d.enCadaCuadro((momento) => {
    const paso = Math.min(momento.segundosDesdeElCuadroAnterior, 0.05);
    // Todas las colgadas estorban, también la que trae el gancho; solo las que nadie tiene se mecen aquí.
    const colgadas = bolsas.filter((enElPuesto) => enElPuesto.lugar === 'colgada');
    bolsas.forEach((enElPuesto, indice) => {
      if (enElPuesto.lugar !== 'colgada' || enElPuesto.tomada) return;
      const anguloAntes = enElPuesto.angulo;
      const yaSeEncimaba = seEncimaConOtra(escena3d, enElPuesto, colgadas);
      // La fórmula del péndulo: la gravedad lo regresa al centro y el aire lo va frenando.
      const aceleracion = -(GRAVEDAD / largoDelPendulo) * Math.sin(enElPuesto.angulo) - AMORTIGUAMIENTO_POR_SEGUNDO * enElPuesto.velocidadAngular;
      enElPuesto.velocidadAngular += aceleracion * paso;
      enElPuesto.angulo += enElPuesto.velocidadAngular * paso;
      detenerEnLaOrilla(enElPuesto, COLUMPIO_MAXIMO_DE_LAS_COLGADAS);
      // Una colgada empujada contra su vecina (o contra la enganchada) se topa con ella y rebota, en vez de atravesarla. (Si ya se
      // encimaban, se deja mover: regresarla la dejaría atorada ahí.)
      if (!yaSeEncimaba && seEncimaConOtra(escena3d, enElPuesto, colgadas)) {
        enElPuesto.angulo = anguloAntes;
        enElPuesto.velocidadAngular = -enElPuesto.velocidadAngular * REBOTE_EN_LA_ORILLA_DEL_COLUMPIO;
      }
      const vaiven = conVaiven ? VAIVEN_EN_REPOSO * Math.sin(momento.segundos * RAPIDEZ_DEL_VAIVEN_EN_REPOSO + indice * 2) : 0;
      enElPuesto.bolsa.figura.rotation.z = enElPuesto.angulo + vaiven;
    });
  });
}

/** Verdadero si `bolsa` se encima con alguna de las `otras`. */
function seEncimaConOtra(escena3d: Escena3D, bolsa: BolsaEnElPuesto, otras: readonly BolsaEnElPuesto[]): boolean {
  const cuerpo = dondeSeVe(escena3d, bolsa);
  return otras.some((otra) => otra !== bolsa && seEnciman(cuerpo, dondeSeVe(escena3d, otra)));
}

/**
 * Dónde se ve una colgada ahora: en su pinza o, si la tiene el gancho, donde la dibujó el gancho (adelantada hacia
 * la cámara, choques.ts).
 */
function dondeSeVe(escena3d: Escena3D, bolsa: BolsaEnElPuesto): CuerpoDeBolsa {
  if (bolsa.tomada) return cuerpoQueSeVe(escena3d, bolsa.bolsa.figura.position, bolsa.bolsa.figura.rotation.z);
  return cuerpoDeLaBolsa(bolsa.aro, bolsa.angulo);
}

/**
 * Si una bolsa se columpió más allá de `maximo` (en radianes), se queda en la orilla y rebota suavecito hacia
 * el otro lado, como si topara con la mano de Don Armando.
 */
export function detenerEnLaOrilla(bolsa: BolsaEnElPuesto, maximo: number): void {
  if (Math.abs(bolsa.angulo) <= maximo) return;
  bolsa.angulo = Math.sign(bolsa.angulo) * maximo;
  bolsa.velocidadAngular = -bolsa.velocidadAngular * REBOTE_EN_LA_ORILLA_DEL_COLUMPIO;
}

/** Don Armando dentro de la escena: su figura y cómo hacerlo hablar. */
interface DonArmandoDePapel {
  readonly figura: Mesh;
  /** Mueve la boca durante `milisegundos` (si no se dice, lo que dura una frase corta). */
  hablar(milisegundos?: number): void;
}

/** Las dos animaciones de Don Armando, con sus cuadros y su ritmo (de `assets.cuadros`). */
interface AnimacionesDeDonArmando {
  readonly reposo: CuadrosDeAsset;
  readonly habla: CuadrosDeAsset;
}

/**
 * Don Armando, de papel como todos los personajes del juego: su dibujo puesto en un rectángulo, parado detrás
 * de la mesa a la izquierda. Está en la escena (y no encima, en HTML) para que las bolsas pasen por delante de él.
 *
 * Está vivo como en el mercado: cada cuadro de la escena se pone el dibujo que toca de su animación, con el
 * ritmo de `assets.config.json`. En reposo respira y parpadea (`spr_armando`); al hablar mueve la boca y la mano
 * (`armando_habla`) y se mece tantito (sin mecerse con «menos movimiento»).
 * `senal` suelta los dibujos de la tarjeta de video cuando el puesto se apaga.
 */
function crearDonArmando(escena3d: Escena3D, animaciones: AnimacionesDeDonArmando, senal: AbortSignal): DonArmandoDePapel {
  const ALTO_DE_DON_ARMANDO = 2.5;
  // `alphaTest` recorta lo transparente del dibujo: sin él se vería un rectángulo alrededor.
  const material = new MeshBasicMaterial({ transparent: true, alphaTest: 0.1 });
  const donArmando = new Mesh(new PlaneGeometry(1, 1), material);
  donArmando.scale.set(ALTO_DE_DON_ARMANDO, ALTO_DE_DON_ARMANDO, 1);
  donArmando.position.set(-3.05, ALTO_DE_DON_ARMANDO / 2 - 0.35, -1.0);

  // Cada dibujo distinto se carga una sola vez, aunque la secuencia lo repita.
  const dibujos = new Map<string, CanvasTexture>();
  const primerDibujo = animaciones.reposo.urls[0];
  const todas = new Set([...animaciones.reposo.urls, ...animaciones.habla.urls]);
  for (const direccion of todas) {
    // Un dibujo que termina de cargar cuando el puesto ya se apagó no se sube a la tarjeta de video: nadie lo soltaría.
    cargarDibujo(direccion, (imagen) => {
      if (senal.aborted) return;
      dibujos.set(direccion, dibujoNitido(imagen));
      // El rectángulo toma la forma del dibujo, para que no se vea estirado.
      if (direccion === primerDibujo) donArmando.scale.x = ALTO_DE_DON_ARMANDO * (imagen.naturalWidth / imagen.naturalHeight);
    });
  }
  senal.addEventListener(
    'abort',
    () => {
      for (const dibujo of dibujos.values()) dibujo.dispose();
    },
    { once: true },
  );

  function ponerDibujo(direccion: string | undefined): void {
    const dibujo = direccion === undefined ? undefined : dibujos.get(direccion);
    // Mientras un cuadro no ha cargado se queda el que ya estaba: mejor eso que un instante vacío.
    if (dibujo === undefined || material.map === dibujo) return;
    material.map = dibujo;
    material.needsUpdate = true;
  }

  const alturaNormal = donArmando.position.y;
  const conVaiven = !pideMenosMovimiento();
  /** Hasta qué segundo de la escena (tiempo de juego) mueve la boca. */
  let hablaHasta = 0;
  let segundosDeLaEscena = 0;
  // Cada animación empieza desde su primer cuadro: se guarda cuándo empezó la que está puesta.
  let estabaHablando = false;
  let inicioDeLaAnimacion = 0;
  escena3d.enCadaCuadro((momento) => {
    segundosDeLaEscena = momento.segundos;
    const estaHablando = segundosDeLaEscena < hablaHasta;
    if (estaHablando !== estabaHablando) {
      estabaHablando = estaHablando;
      inicioDeLaAnimacion = momento.segundos;
    }
    const animacion = estaHablando ? animaciones.habla : animaciones.reposo;
    ponerDibujo(cuadroQueToca(animacion, momento.segundos - inicioDeLaAnimacion));
    const vaiven = estaHablando && conVaiven ? VAIVEN_AL_HABLAR * Math.abs(Math.sin(momento.segundos * RAPIDEZ_DEL_VAIVEN_AL_HABLAR)) : 0;
    donArmando.position.y = alturaNormal + vaiven;
  });

  return {
    figura: donArmando,
    hablar(milisegundos = DURACION_DE_UNA_FRASE_EN_MILISEGUNDOS) {
      hablaHasta = Math.max(hablaHasta, segundosDeLaEscena + milisegundos / MILISEGUNDOS_POR_SEGUNDO);
    },
  };
}

/** La dirección del cuadro de una animación que toca ver cuando lleva `segundos` andando. */
function cuadroQueToca(animacion: CuadrosDeAsset, segundos: number): string | undefined {
  const { urls, cuadrosPorSegundo } = animacion;
  if (urls.length === 0) return undefined;
  if (cuadrosPorSegundo <= 0) return urls[0];
  return urls[Math.floor(segundos * cuadrosPorSegundo) % urls.length];
}

/** Carga un dibujo y avisa cuando ya se puede pintar. */
function cargarDibujo(direccion: string, alCargar: (imagen: HTMLImageElement) => void): void {
  const imagen = new Image();
  imagen.addEventListener('load', () => alCargar(imagen), { once: true });
  imagen.src = direccion;
}

/**
 * Un SVG se carga al tamaño que dice su archivo (unos 200 píxeles), y estirado se vería borroso. Por eso se
 * vuelve a pintar varias veces más grande en un lienzo: un SVG se pinta nítido a cualquier tamaño.
 */
function dibujoNitido(imagen: HTMLImageElement): CanvasTexture {
  const VECES_MAS_GRANDE = 4;
  const lienzo = document.createElement('canvas');
  lienzo.width = imagen.naturalWidth * VECES_MAS_GRANDE;
  lienzo.height = imagen.naturalHeight * VECES_MAS_GRANDE;
  lienzo.getContext('2d')?.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  const textura = new CanvasTexture(lienzo);
  textura.colorSpace = SRGBColorSpace;
  return textura;
}

/** La mesa de madera de Don Armando, larga, de lado a lado. */
function crearMesa(): Mesh {
  const ALTO_DE_LA_MESA = 1;
  const mesa = pieza(formaDeCaja(11, ALTO_DE_LA_MESA, 1.7, 0.08), COLORES.maderaClara);
  mesa.position.set(1.4, -ALTO_DE_LA_MESA / 2, 0);
  return mesa;
}

/** El palo de donde cuelgan las bolsas, amarrado al techo del puesto con dos mecates. */
function crearPalo(): Group {
  const IZQUIERDA = -3.05;
  const DERECHA = 0.85;
  const ALTURA_DEL_TECHO = 7.5;
  const COLOR_DEL_MECATE = '#e9d3a4';
  const palo = new Group();
  palo.add(pieza(formaDeTubo([new Vector3(IZQUIERDA, ALTURA_DEL_PALO, 0), new Vector3(DERECHA, ALTURA_DEL_PALO, 0)], 0.07), COLORES.maderaOscura));
  for (const x of [IZQUIERDA + 0.2, DERECHA - 0.2]) {
    palo.add(pieza(formaDeTubo([new Vector3(x, ALTURA_DEL_PALO, 0), new Vector3(x, ALTURA_DEL_TECHO, 0)], 0.025), COLOR_DEL_MECATE));
  }
  return palo;
}

/** Una pinza de madera que aprieta el aro de una bolsa contra el palo. */
function crearPinza(aro: Vector3): Mesh {
  const pinza = pieza(formaDeCaja(0.12, 0.34, 0.1, 0.03), COLORES.maderaClara);
  pinza.position.set(aro.x, ALTURA_DEL_PALO - 0.1, 0.07);
  return pinza;
}

/** El huacal de madera donde van apretadas las otras tres bolsas. */
function crearHuacal(): Group {
  const huacal = new Group();
  const caja = pieza(formaDeCaja(ANCHO_DEL_HUACAL, ALTO_DEL_HUACAL, FONDO_DEL_HUACAL, 0.05), COLORES.madera);
  caja.position.set(X_DEL_HUACAL, ALTO_DEL_HUACAL / 2, 0);
  // El hueco de arriba es un rectángulo oscuro: así la caja se ve abierta y las bolsas, metidas adentro.
  const hueco = new Mesh(new PlaneGeometry(ANCHO_DEL_HUACAL - 0.16, FONDO_DEL_HUACAL - 0.14), colorSinLuz(COLORES.maderaOscura));
  hueco.rotation.x = -Math.PI / 2;
  hueco.position.set(X_DEL_HUACAL, ALTO_DEL_HUACAL + 0.005, 0);
  huacal.add(caja, hueco);
  return huacal;
}
