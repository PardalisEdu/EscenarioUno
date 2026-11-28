// Segunda parte de «Tostadas», si la bolsa elegida está colgada: bajarla con el gancho de Don Armando.
//
// El gancho sigue al dedo (o al ratón, o a las flechas). Al llegar al aro de la bolsa, la engancha solo; desde ahí
// la bolsa cuelga del gancho y se columpia como un péndulo: si el gancho se mueve rápido, se columpia más. Hay que
// llevarla hasta la bolsa del mandado sin que choque con las otras bolsas colgadas. Si está en medio, conviene
// bajarla primero y luego llevarla de lado.
// Las bolsas son sólidas (topar.ts): la enganchada se topa con las colgadas y nunca pasa a través de ellas.
//
// Un choque cuartea una tostada (crujidos.ts), pero la bolsa sigue: siempre se puede terminar.

import { Group, Mesh, TorusGeometry, Vector3 } from 'three';
import { animarDurante } from '../comun/animar-durante.ts';
import { COLORES, colorPlano, contornoDeTinta } from '../comun/escena3d/materiales.ts';
import { aparecer, brinquito, irse } from '../comun/escena3d/movimientos.ts';
import { formaDeTubo, pieza } from '../comun/escena3d/piezas3d.ts';
import type { Marco } from '../comun/marco.ts';
import { ALTO_DE_LA_BOLSA, ALTO_DEL_CUERPO, CENTRO_DEL_CUERPO } from './bolsa-de-tostadas.ts';
import { crearCrujidos } from './crujidos.ts';
import {
  ALTURA_DE_LA_BOCA_DEL_MANDADO,
  ALTURA_DE_LOS_AROS_COLGADOS,
  detenerEnLaOrilla,
  GRAVEDAD,
  LUGAR_DE_LA_BOLSA_DEL_MANDADO,
  RADIO_DE_LA_BOCA_DEL_MANDADO,
} from './puesto.ts';
import type { BolsaEnElPuesto, Puesto } from './puesto.ts';
import { cuerpoQueSeVe } from './choques.ts';
import { apartarLaPunta, toparConLasVecinas } from './topar.ts';
import type { Antes, ComoSeVe } from './topar.ts';

/** Dónde espera el gancho al principio: en el aire, entre el palo y el huacal. */
const LUGAR_INICIAL_DEL_GANCHO = new Vector3(1.4, 3.4, 0);
/** Qué tan cerca del aro tiene que llegar el gancho para engancharlo. Generoso: son dedos chiquitos. */
const DISTANCIA_PARA_ENGANCHAR = 0.45;
/** Qué tan rápido alcanza el gancho al dedo: mientras más alto, más pegado lo sigue (y más se columpia la bolsa). */
const RAPIDEZ_PARA_ALCANZAR_AL_DEDO = 9;
const PASO_DE_UNA_FLECHA = 0.3;
const AMORTIGUAMIENTO_POR_SEGUNDO = 1.4;
/** Una bolsa que se columpia más que esto ya va peligrosa: se avisa «despacito». */
const COLUMPIO_PARA_AVISAR = 0.35;
/** Columpiándose más que esto, se azota sola: cronch. */
const COLUMPIO_QUE_SE_AZOTA = 1.05;
/**
 * Lo más que se columpia la bolsa enganchada, en radianes (unos 66°): tantito más que COLUMPIO_QUE_SE_AZOTA,
 * para que el cronch sí llegue, pero la bolsa nunca queda acostada ni da la vuelta sobre el gancho.
 */
const COLUMPIO_MAXIMO = 1.15;
/**
 * Enganchada, la bolsa (y el gancho) se adelantan tanto hacia quien juega, en unidades del mundo: así pasa
 * siempre por delante del palo y las pinzas, y nunca parece que los atraviesa. Con las otras bolsas, se topa
 * (topar.ts).
 */
const ADELANTO_DE_LA_BOLSA_ENGANCHADA = 0.35;
/** Qué tan rápido se adelanta al engancharla (como RAPIDEZ_PARA_ALCANZAR_AL_DEDO): en un ratito, sin brincar. */
const RAPIDEZ_DEL_ADELANTO = 6;
/** Entrando a la bolsa del mandado más chueca que esto, también se azota. */
const COLUMPIO_MAXIMO_AL_ENTRAR = 0.5;
/** La bolsa nunca baja más que esto sobre la mesa. */
const ESPACIO_SOBRE_LA_MESA = 0.08;
const DURACION_AL_GUARDARLA_EN_MILISEGUNDOS = 650;
const PASO_MAXIMO_EN_SEGUNDOS = 0.05;

/** Devuelve cuántas tostadas se cuartearon en el camino. */
export function descolgar(marco: Marco, puesto: Puesto, elegida: BolsaEnElPuesto): Promise<number> {
  const crujidos = crearCrujidos(marco, elegida.bolsa, puesto.hablarConDonArmando);
  const gancho = crearGancho();
  gancho.position.copy(LUGAR_INICIAL_DEL_GANCHO);
  puesto.escena3d.mundo.add(gancho);
  void aparecer(gancho, marco.senal);
  const senalDelAro = crearSenalDelAro(elegida.aro);
  puesto.escena3d.mundo.add(senalDelAro);
  marco.indicar('Toma el gancho: engancha la bolsa y bájala despacito hasta tu bolsa del mandado.', ['item_bolsa'], { clave: 'vo_armando_toma_el_gancho' });

  // Esta señal apaga lo que solo sirve mientras se usa el gancho (el dedo, las flechas, cada cuadro).
  const fin = new AbortController();
  const senal = AbortSignal.any([marco.senal, fin.signal]);
  const objetivo = LUGAR_INICIAL_DEL_GANCHO.clone();
  seguirAlDedo(puesto, objetivo, senal);

  const punta = LUGAR_INICIAL_DEL_GANCHO.clone();
  const velocidadDeLaPunta = new Vector3();
  let enganchada = false;
  let entregando = false;
  /** Cuánto va adelantada la bolsa enganchada (de 0 a ADELANTO_DE_LA_BOLSA_ENGANCHADA). */
  let adelanto = 0;
  const vecinas = puesto.bolsas.filter((otra) => otra !== elegida && otra.lugar === 'colgada');
  // La enganchada se compara con las vecinas donde se ve, adelantada hacia la cámara (choques.ts).
  const comoSeVe: ComoSeVe = (puntaDelGancho, angulo) =>
    cuerpoQueSeVe(puesto.escena3d, new Vector3(puntaDelGancho.x, puntaDelGancho.y, puntaDelGancho.z + adelanto), angulo);

  return new Promise((terminar) => {
    marco.senal.addEventListener('abort', () => terminar(crujidos.cuantos()), { once: true });
    const dejarDeMover = puesto.escena3d.enCadaCuadro((momento) => {
      if (senal.aborted || entregando) return;
      const paso = Math.min(momento.segundosDesdeElCuadroAnterior, PASO_MAXIMO_EN_SEGUNDOS);
      // Dónde iba antes de este cuadro: si al moverse se encima con una vecina, se regresa hacia ese lado.
      const antes: Antes = { punta: punta.clone(), angulo: elegida.angulo };
      const noEncimarse = (puntaNueva: Vector3): void => {
        if (enganchada) apartarLaPunta(elegida, vecinas, { punta: puntaNueva, antes, comoSeVe }, crujidos);
      };
      const aceleracion = moverLaPunta(punta, velocidadDeLaPunta, { objetivo, paso, enganchada, noEncimarse });
      if (enganchada) adelanto += (ADELANTO_DE_LA_BOLSA_ENGANCHADA - adelanto) * (1 - Math.exp(-RAPIDEZ_DEL_ADELANTO * paso));
      gancho.position.copy(punta);
      gancho.position.z += adelanto;
      senalDelAro.scale.setScalar(1 + 0.25 * Math.sin(momento.segundos * 6));

      if (!enganchada) {
        if (punta.distanceTo(elegida.aro) > DISTANCIA_PARA_ENGANCHAR) return;
        enganchada = true;
        elegida.tomada = true;
        senalDelAro.removeFromParent();
        marco.sonar('sfx_pop');
        void marco.decir('¡La tienes! Ahora bájala despacito.', 'es', 'vo_armando_la_tienes');
        return;
      }

      columpiar(elegida, aceleracion, paso);
      toparConLasVecinas(elegida, vecinas, { punta, velocidadDeLaPunta, antes, comoSeVe }, crujidos);
      gancho.position.copy(punta);
      gancho.position.z += adelanto;
      elegida.bolsa.figura.position.copy(gancho.position);
      elegida.bolsa.figura.rotation.z = elegida.angulo;
      if (Math.abs(elegida.angulo) > COLUMPIO_QUE_SE_AZOTA) crujidos.crujir();
      if (Math.abs(elegida.angulo) > COLUMPIO_PARA_AVISAR) crujidos.avisar();
      if (!estaSobreLaBolsaDelMandado(elegida, punta)) return;

      entregando = true;
      if (Math.abs(elegida.angulo) > COLUMPIO_MAXIMO_AL_ENTRAR) crujidos.crujir();
      dejarDeMover();
      fin.abort();
      void guardarEnLaBolsaDelMandado(marco, puesto, elegida, gancho).then(() => terminar(crujidos.cuantos()));
    });
  });
}

/** A dónde va la punta del gancho en este cuadro. */
interface MovimientoDeLaPunta {
  /** El lugar del dedo. */
  readonly objetivo: Vector3;
  readonly paso: number;
  readonly enganchada: boolean;
  /** Regresa la punta si metió la bolsa en una vecina (topar.ts), antes de medir cuánto se movió. */
  readonly noEncimarse: (punta: Vector3) => void;
}

/**
 * Acerca la punta del gancho al lugar del dedo, con suavidad, y devuelve su aceleración: es lo que empuja el péndulo.
 * Ya enganchada, la punta no baja tanto que la bolsa atraviese la mesa, ni sube más que los aros de las colgadas:
 * más arriba, la bolsa se dibujaría encima del palo.
 */
function moverLaPunta(punta: Vector3, velocidad: Vector3, movimiento: MovimientoDeLaPunta): Vector3 {
  const { objetivo, paso, enganchada } = movimiento;
  const destino = objetivo.clone();
  if (enganchada) destino.y = Math.min(ALTURA_DE_LOS_AROS_COLGADOS, Math.max(destino.y, ALTO_DE_LA_BOLSA + ESPACIO_SOBRE_LA_MESA));
  // Cada cuadro avanza una parte de lo que le falta: rápido cuando está lejos y despacio al llegar.
  const parteQueAvanza = 1 - Math.exp(-RAPIDEZ_PARA_ALCANZAR_AL_DEDO * paso);
  const antes = punta.clone();
  punta.lerp(destino, parteQueAvanza);
  movimiento.noEncimarse(punta);
  if (paso <= 0) return new Vector3();
  const velocidadNueva = punta.clone().sub(antes).divideScalar(paso);
  const aceleracion = velocidadNueva.clone().sub(velocidad).divideScalar(paso);
  velocidad.copy(velocidadNueva);
  return aceleracion;
}

/**
 * El péndulo con la punta moviéndose: si la punta acelera hacia un lado, la bolsa se queda atrás y se columpia;
 * si sube de golpe, pesa más (y si baja, menos). La gravedad la regresa al centro y el aire la va frenando.
 * Nunca pasa de COLUMPIO_MAXIMO: ahí rebota suavecito.
 */
function columpiar(bolsa: BolsaEnElPuesto, aceleracionDeLaPunta: Vector3, paso: number): void {
  const largo = CENTRO_DEL_CUERPO;
  // Bajando de golpe la bolsa casi no pesa; nunca se deja en menos de un cuarto, para que no flote.
  const gravedad = Math.max(GRAVEDAD * 0.25, GRAVEDAD + aceleracionDeLaPunta.y);
  const empujeDeLaGravedad = -(gravedad / largo) * Math.sin(bolsa.angulo);
  const empujeDeLaPunta = -(aceleracionDeLaPunta.x / largo) * Math.cos(bolsa.angulo);
  const aceleracion = empujeDeLaGravedad + empujeDeLaPunta - AMORTIGUAMIENTO_POR_SEGUNDO * bolsa.velocidadAngular;
  bolsa.velocidadAngular += aceleracion * paso;
  bolsa.angulo += bolsa.velocidadAngular * paso;
  detenerEnLaOrilla(bolsa, COLUMPIO_MAXIMO);
}

/** Dónde queda el centro del celofán de una bolsa que cuelga de `aro` con ese ángulo. */
function centroDelCuerpo(aro: Vector3, angulo: number): Vector3 {
  return new Vector3(aro.x + CENTRO_DEL_CUERPO * Math.sin(angulo), aro.y - CENTRO_DEL_CUERPO * Math.cos(angulo), aro.z);
}

function estaSobreLaBolsaDelMandado(elegida: BolsaEnElPuesto, punta: Vector3): boolean {
  const centro = centroDelCuerpo(punta, elegida.angulo);
  const fondo = centro.y - ALTO_DEL_CUERPO / 2;
  const estaEncimaDeLaBoca = Math.abs(centro.x - LUGAR_DE_LA_BOLSA_DEL_MANDADO.x) < RADIO_DE_LA_BOCA_DEL_MANDADO * 0.75;
  return estaEncimaDeLaBoca && fondo < ALTURA_DE_LA_BOCA_DEL_MANDADO + 0.3;
}

/** La bolsa se endereza y se mete en la bolsa del mandado; el gancho se va. */
async function guardarEnLaBolsaDelMandado(marco: Marco, puesto: Puesto, elegida: BolsaEnElPuesto, gancho: Group): Promise<void> {
  void irse(gancho, marco.senal);
  const figura = elegida.bolsa.figura;
  const desde = figura.position.clone();
  const giro = figura.rotation.z;
  const hasta = LUGAR_DE_LA_BOLSA_DEL_MANDADO.clone();
  hasta.y += ESPACIO_SOBRE_LA_MESA + ALTO_DE_LA_BOLSA;
  marco.sonar('sfx_pop');
  await animarDurante(DURACION_AL_GUARDARLA_EN_MILISEGUNDOS, marco.senal, (avance) => {
    figura.position.lerpVectors(desde, hasta, avance);
    figura.rotation.z = giro * (1 - avance);
  });
  void brinquito(puesto.bolsaDelMandado, marco.senal);
  marco.sonar('sfx_bien');
}

/** El dedo (o el ratón) mueve el lugar a donde va el gancho; las flechas, también. */
function seguirAlDedo(puesto: Puesto, objetivo: Vector3, senal: AbortSignal): void {
  const alMoverElDedo = (evento: PointerEvent): void => {
    const orillas = puesto.capa.getBoundingClientRect();
    const fraccionX = (evento.clientX - orillas.left) / orillas.width;
    const fraccionY = (evento.clientY - orillas.top) / orillas.height;
    objetivo.copy(puesto.escena3d.puntoDelMundoEn(fraccionX, fraccionY));
  };
  puesto.capa.addEventListener('pointermove', alMoverElDedo, { signal: senal });
  puesto.capa.addEventListener('pointerdown', alMoverElDedo, { signal: senal });
  const MOVIMIENTO_DE_CADA_FLECHA: Readonly<Record<string, readonly [number, number]>> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, 1],
    ArrowDown: [0, -1],
  };
  document.addEventListener(
    'keydown',
    (evento) => {
      if (!Object.hasOwn(MOVIMIENTO_DE_CADA_FLECHA, evento.key)) return;
      evento.preventDefault(); // para que la página no se deslice con las flechas
      const [x, y] = MOVIMIENTO_DE_CADA_FLECHA[evento.key]!; // `hasOwn` acaba de comprobar que existe
      objetivo.x += x * PASO_DE_UNA_FLECHA;
      objetivo.y += y * PASO_DE_UNA_FLECHA;
    },
    { signal: senal },
  );
}

/**
 * El gancho de Don Armando: un palo largo de madera con un garfio de fierro en la punta. Su origen es el lugar
 * donde descansa el aro al engancharlo. El palo se va hacia abajo y se aleja de quien juega, por detrás de la
 * bolsa enganchada: si viniera hacia la cámara, se dibujaría encima de la bolsa y la taparía.
 */
function crearGancho(): Group {
  const gancho = new Group();
  const garfio = [new Vector3(0.18, -0.35, 0), new Vector3(0.18, 0.05, 0), new Vector3(0.1, 0.17, 0), new Vector3(-0.02, 0.16, 0), new Vector3(-0.1, 0.06, 0)];
  gancho.add(pieza(formaDeTubo(garfio, 0.035), '#8d8f99'));
  const palo = [new Vector3(0.18, -0.3, 0), new Vector3(0.3, -2.5, -0.8), new Vector3(0.45, -6, -1.6)];
  gancho.add(pieza(formaDeTubo(palo, 0.07), COLORES.maderaOscura));
  return gancho;
}

/** Un aro amarillo que late alrededor del aro de la bolsa elegida: «engancha aquí». */
function crearSenalDelAro(aro: Vector3): Mesh {
  const forma = new TorusGeometry(0.2, 0.035, 8, 24);
  const senal = new Mesh(forma, colorPlano(COLORES.amarillo));
  senal.add(new Mesh(forma, contornoDeTinta()));
  senal.position.copy(aro);
  senal.position.z += 0.12;
  return senal;
}
