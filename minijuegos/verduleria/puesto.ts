// El puesto de Doña Tepo: el decorado que comparten las tres fases (el toldo, los huacales, la vendedora
// asomándose y la mesa con su mantel) y el cambio suave de lo que hay sobre la mesa entre una fase y otra.
//
// Doña Tepo también es un botón: al tocarla repite la última indicación, porque quien juega todavía no lee.
// Cuando ella habla, pone su cara de hablar y se mece (comun/personaje.ts): así se nota quién está diciendo las cosas.
//
// La mesa tiene volumen: es una escena en tres dimensiones (comun/escena3d/) con el mantel de cuadritos visto
// en perspectiva. Cada fase pone ahí sus figuras (las verduras, la bolsa) y, encima, lo que es de papel o
// se toca (la lista, el ticket, los botones), que sigue siendo HTML.

import { Group, Mesh, PlaneGeometry, Vector3 } from 'three';
import { crearEscena3D } from '../comun/escena3d/escena.ts';
import type { Escena3D } from '../comun/escena3d/escena.ts';
import { colorSinLuz } from '../comun/escena3d/materiales.ts';
import { aparecer, irse } from '../comun/escena3d/movimientos.ts';
import { texturaDeCuadritos } from '../comun/escena3d/texturas.ts';
import type { Marco } from '../comun/marco.ts';
import { crearPersonaje } from '../comun/personaje.ts';
import { animar, crear, crearImagen, esperar } from '../comun/piezas.ts';
import { crearAviso } from './aviso.ts';
import type { ClavesEnDosIdiomas } from './voz-en-dos-idiomas.ts';

/** Lo que tarda en irse lo que había en la mesa. Debe coincidir con `verduleria-se-va` en el CSS. */
const DURACION_DE_LA_SALIDA_EN_MILISEGUNDOS = 320;
/** Lo que se asoma de cada huacal del fondo. */
const DIBUJOS_DE_LOS_HUACALES = ['item_maiz', 'item_fruta'];

/**
 * Lo que se ve de la mesa: se mira desde arriba y de frente, como quien está parado ante el puesto.
 * El ancho y el alto son lo que ocupan, acomodadas, las cosas de la fase más llena (la de la lista).
 */
const ENCUADRE_DE_LA_MESA = {
  mira: new Vector3(0, 0.35, -0.25),
  desde: new Vector3(0, 0.85, 1),
  ancho: 13.4,
  alto: 4.7,
  // La mesa es muy ancha: con una vista más abierta, los huacales de las orillas se verían chuecos.
  aperturaEnGrados: 14,
};
/** Los colores del mantel: crema con rayas rosas que se cruzan. */
const TONOS_DEL_MANTEL = { claro: '#fff0e4', medio: '#f9bbcb', oscuro: '#f495b9' };
/** El mantel es mucho más grande que lo que se ve, para que nunca se le vea la orilla. */
const LADO_DEL_MANTEL = 60;
const LADO_DE_UN_CUADRITO = 0.6;
const CUARTO_DE_VUELTA = Math.PI / 2;
/** Más o menos lo que tarda la voz en decir cada letra: sirve para mover la boca aunque no haya voz. */
const MILISEGUNDOS_POR_LETRA_AL_HABLAR = 55;
/** Sin voz, la boca no se mueve más que esto aunque la frase sea larga. */
const MAXIMO_DE_BOCA_SIN_VOZ_EN_MILISEGUNDOS = 2600;

/** Lo que hay sobre la mesa en una fase: lo de HTML y las figuras con volumen. Los dos se cambian juntos. */
export interface SobreLaMesa {
  /** Donde van los papelitos y los botones. Ocupa lo mismo que la escena de la mesa. */
  readonly elemento: HTMLElement;
  /** Donde van las figuras con volumen de la fase. */
  readonly figuras: Group;
}

export interface Puesto {
  /** Todo el puesto. Sirve de escena para lo que vuela de un lado a otro. */
  readonly escena: HTMLElement;
  /** Doña Tepo, para que las cosas puedan volar hacia ella. */
  readonly tepo: HTMLElement;
  /** La escena con volumen de la mesa. El piso (y = 0) es el mantel. */
  readonly mesa3d: Escena3D;
  /**
   * Dice qué hay que hacer (con dibujos en la franja) y lo recuerda para repetirlo al tocar a Doña Tepo.
   * Si viene `decirloAsi`, Doña Tepo lo dice con esa función (ahora y al tocarla) en vez de decir `frase` de un
   * jalón; `frase` sigue siendo lo que repite la franja. `clave` es la de su voz grabada (`vo_tepo_…`).
   */
  indicar(frase: string, dibujos: readonly string[], clave: string, decirloAsi?: () => Promise<void>): void;
  /** Doña Tepo da un brinquito (cuando se alegra o recibe algo). */
  brincarConTepo(): void;
  /**
   * Doña Tepo dice algo: brinca, pone su cara de hablar y se mece mientras dura la frase.
   * La promesa termina cuando acaba de hablar. `clave` es la de su voz grabada (`vo_tepo_…`): sin ella se oiría
   * la voz del narrador.
   */
  hablarConTepo(frase: string, clave: string): Promise<void>;
  /** Doña Tepo dice la frase en español (con su cara de hablar) y luego el primo la repite en inglés. */
  hablarConTepoEnDosIdiomas(enEspanol: string, enIngles: string, claves: ClavesEnDosIdiomas): Promise<void>;
  /**
   * Quita con suavidad lo que había sobre la mesa y entrega un espacio nuevo, vacío, para la fase siguiente.
   * `claseDeLaFase` es la clase de CSS que acomoda las cosas de HTML de esa fase.
   */
  cambiarLoDeLaMesa(claseDeLaFase: string): Promise<SobreLaMesa>;
}

export function armarPuesto(marco: Marco): Puesto {
  marco.area.replaceChildren();
  const escena = crear('div', 'verduleria-puesto', marco.area);
  crear('div', 'verduleria-toldo', escena);
  for (const dibujo of DIBUJOS_DE_LOS_HUACALES) {
    const huacal = crear('div', 'verduleria-huacal', escena);
    crearImagen(marco.contexto, dibujo, 'verduleria-huacal-dibujo', huacal);
  }

  const tepo = crear('button', 'verduleria-tepo', escena);
  tepo.type = 'button';
  tepo.setAttribute('aria-label', 'Doña Tepo: repetir la indicación');
  const personajeDeTepo = crearPersonaje(marco.contexto, { reposo: 'spr_tepo', gesto: 'tepo_habla' }, 'verduleria-tepo-dibujo', tepo);
  const dibujoDeTepo = personajeDeTepo.elemento;
  const mesa = crear('div', 'verduleria-mesa', escena);
  const mesa3d = crearEscena3D(crear('div', 'verduleria-mesa-3d', mesa), ENCUADRE_DE_LA_MESA, marco.senal);
  mesa3d.mundo.add(crearMantel());

  let ultimaIndicacion = '';
  let claveDeLaUltimaIndicacion = '';
  let decirLaUltimaIndicacion: (() => Promise<void>) | undefined;
  let sobreLaMesa: SobreLaMesa | undefined;

  function brincarConTepo(): void {
    animar(dibujoDeTepo, 'mj-brinco');
  }

  /**
   * Tepo pone su cara de hablar mientras dure `voz`, pero nunca menos de lo que tardaría en decir `frase`:
   * sin voz sintetizada la voz termina al instante, y la boca no se movería nunca.
   */
  function moverLaBocaMientras(voz: Promise<void>, frase: string): void {
    const loQueTardaria = Math.min(frase.length * MILISEGUNDOS_POR_LETRA_AL_HABLAR, MAXIMO_DE_BOCA_SIN_VOZ_EN_MILISEGUNDOS);
    void personajeDeTepo.hablarMientras(Promise.all([voz, esperar(loQueTardaria, marco.senal)]));
  }

  function hablarConTepo(frase: string, clave: string): Promise<void> {
    brincarConTepo();
    const voz = marco.decir(frase, 'es', clave);
    moverLaBocaMientras(voz, frase);
    return voz;
  }

  function hablarConTepoEnDosIdiomas(enEspanol: string, enIngles: string, claves: ClavesEnDosIdiomas): Promise<void> {
    brincarConTepo();
    const empiezaElIngles = crearAviso<void>(marco.senal, undefined);
    const todo = marco.decirEnDosIdiomas(enEspanol, enIngles, { ...claves, alDecirIngles: () => empiezaElIngles.avisar() });
    // Tepo solo habla el español: cierra la boca cuando empieza el inglés, o cuando todo termina si el inglés no se dijo.
    moverLaBocaMientras(Promise.race([empiezaElIngles.promesa, todo]), enEspanol);
    return todo;
  }

  tepo.addEventListener(
    'click',
    () => {
      if (decirLaUltimaIndicacion !== undefined) {
        void decirLaUltimaIndicacion();
        return;
      }
      if (ultimaIndicacion === '') return;
      void hablarConTepo(ultimaIndicacion, claveDeLaUltimaIndicacion);
    },
    { signal: marco.senal },
  );

  return {
    escena,
    tepo,
    mesa3d,
    brincarConTepo,
    hablarConTepo,
    hablarConTepoEnDosIdiomas,
    indicar(frase, dibujos, clave, decirloAsi) {
      if (marco.senal.aborted) return;
      ultimaIndicacion = frase;
      claveDeLaUltimaIndicacion = clave;
      decirLaUltimaIndicacion = decirloAsi;
      if (decirloAsi !== undefined) {
        void marco.indicar(frase, dibujos, { enVozAlta: false, clave });
        void decirloAsi();
        return;
      }
      // Las indicaciones las da Doña Tepo: habla mientras la voz las dice.
      moverLaBocaMientras(marco.indicar(frase, dibujos, { clave }), frase);
    },
    async cambiarLoDeLaMesa(claseDeLaFase) {
      if (sobreLaMesa !== undefined) {
        sobreLaMesa.elemento.classList.add('verduleria-se-va');
        void irse(sobreLaMesa.figuras, marco.senal);
        await esperar(DURACION_DE_LA_SALIDA_EN_MILISEGUNDOS, marco.senal);
        sobreLaMesa.elemento.remove();
      }
      const figuras = new Group();
      mesa3d.mundo.add(figuras);
      sobreLaMesa = { elemento: crear('div', `verduleria-sobre-la-mesa verduleria-llega ${claseDeLaFase}`, mesa), figuras };
      // Las figuras se agregan justo después de esta llamada, en el mismo instante: por eso ya aparecen creciendo.
      void aparecer(figuras, marco.senal);
      brincarConTepo();
      return sobreLaMesa;
    },
  };
}

/** El mantel de cuadritos: un rectángulo enorme acostado en el piso de la escena. No lleva sombra ni contorno. */
function crearMantel(): Mesh {
  const cuadritos = texturaDeCuadritos(TONOS_DEL_MANTEL, LADO_DEL_MANTEL / (2 * LADO_DE_UN_CUADRITO));
  const color = colorSinLuz('#ffffff');
  color.map = cuadritos;
  const mantel = new Mesh(new PlaneGeometry(LADO_DEL_MANTEL, LADO_DEL_MANTEL), color);
  mantel.rotation.x = -CUARTO_DE_VUELTA;
  return mantel;
}
