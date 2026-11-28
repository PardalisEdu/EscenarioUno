// Fase 2 de la verdulería: escoger una lechuga de buen tamaño.
// Hay tres lechugas con volumen en fila y en desorden: una muy chiquita, una marchita y una grande y fresca
// (la buena). Dan vueltas despacito, como en un aparador, para poder verlas bien por todos lados.
// Las que no convienen responden amable y se puede volver a elegir cuantas veces haga falta.

import { Vector3 } from 'three';
import { lanzarConfeti } from '../comun/escena3d/confeti.ts';
import { brinquito, decirQueNo, irse, pideMenosMovimiento } from '../comun/escena3d/movimientos.ts';
import type { Marco } from '../comun/marco.ts';
import { esperar, revolver } from '../comun/piezas.ts';
import { VOLUMEN_DEL_SONIDO_DE_NO } from '../comun/sonidos.ts';
import { crearAviso } from './aviso.ts';
import type { Puesto } from './puesto.ts';
import { ponerVerduraEnLaMesa } from './verdura-en-la-mesa.ts';
import type { VerduraEnLaMesa } from './verdura-en-la-mesa.ts';

interface Lechuga {
  readonly clave: string;
  /** Lo que lee un lector de pantalla. */
  readonly nombre: string;
  /** Por qué no conviene. La lechuga buena no lleva explicación. */
  readonly porQueNo?: string;
}

const LECHUGAS: readonly Lechuga[] = [
  { clave: 'item_lechuga_chica', nombre: 'Lechuga chiquita', porQueNo: 'Esa está chiquitita, ¡es lechuga bebé!' },
  { clave: 'item_lechuga', nombre: 'Lechuga grande' },
  { clave: 'item_lechuga_marchita', nombre: 'Lechuga marchita', porQueNo: 'Esa ya está marchita y triste.' },
];

/** Tiempo para oír la felicitación y el inglés del primo antes de pasar a pagar. */
const PAUSA_AL_ELEGIR_BIEN_EN_MILISEGUNDOS = 3200;

/** Dónde va cada lechuga, de izquierda a derecha, y qué tan grandes se ven (la chiquita ya viene chica de por sí). */
const X_DE_CADA_LECHUGA = [-3.6, 0, 3.6];
const Z_DE_LAS_LECHUGAS = -0.5;
const TAMANO_DE_LAS_LECHUGAS = 2.9;
const ANCHO_DEL_BOTON_DE_UNA_LECHUGA = 3.3;
const ALTO_DEL_BOTON_DE_UNA_LECHUGA = 3.6;
/** Las lechugas giran despacito todo el tiempo: tantos radianes por segundo. */
const GIRO_DE_APARADOR_POR_SEGUNDO = 0.5;
/** Desde dónde salta el confeti cuando se elige la buena, medido desde la mesa. */
const ALTURA_DEL_CONFETI = 1.4;

/** Juega la fase completa. Devuelve cuántas veces se tocó una lechuga que no convenía. */
export async function jugarFaseDeLaLechuga(marco: Marco, puesto: Puesto): Promise<number> {
  const sobreLaMesa = await puesto.cambiarLoDeLaMesa('verduleria-fase-lechuga');
  puesto.indicar('Ahora escoge una lechuga grande y fresca.', ['item_lechuga'], 'vo_tepo_escoge_una_lechuga');

  let toquesEquivocados = 0;
  const lechugaElegida = crearAviso<VerduraEnLaMesa | undefined>(marco.senal, undefined);
  const lechugasEnLaMesa: VerduraEnLaMesa[] = [];

  revolver(LECHUGAS).forEach((lechuga, lugar) => {
    const x = X_DE_CADA_LECHUGA[lugar]!; // hay tres lechugas y tres lugares
    const enLaMesa = ponerVerduraEnLaMesa(
      puesto,
      sobreLaMesa,
      {
        clave: lechuga.clave,
        nombre: lechuga.nombre,
        posicion: new Vector3(x, 0, Z_DE_LAS_LECHUGAS),
        tamano: TAMANO_DE_LAS_LECHUGAS,
        claseDelBoton: 'verduleria-lechuga',
        anchoDelBoton: ANCHO_DEL_BOTON_DE_UNA_LECHUGA,
        altoDelBoton: ALTO_DEL_BOTON_DE_UNA_LECHUGA,
      },
      marco.senal,
    );
    lechugasEnLaMesa.push(enLaMesa);
    enLaMesa.boton.addEventListener('click', () => alTocar(lechuga, enLaMesa), { signal: marco.senal });
  });
  const dejarDeGirar = puesto.mesa3d.enCadaCuadro((momento) => {
    if (pideMenosMovimiento()) return;
    for (const enLaMesa of lechugasEnLaMesa) {
      enLaMesa.figura.rotation.y += GIRO_DE_APARADOR_POR_SEGUNDO * momento.segundosDesdeElCuadroAnterior;
    }
  });

  function alTocar(lechuga: Lechuga, enLaMesa: VerduraEnLaMesa): void {
    if (lechuga.porQueNo === undefined) {
      lechugaElegida.avisar(enLaMesa);
      return;
    }
    toquesEquivocados += 1;
    void decirQueNo(enLaMesa.figura, marco.senal);
    marco.sonarVariado('sfx_no', { volumen: VOLUMEN_DEL_SONIDO_DE_NO });
    void puesto.hablarConTepo(lechuga.porQueNo, `vo_tepo_${lechuga.clave.replace(/^item_/, '')}`);
  }

  const laBuena = await lechugaElegida.promesa;
  if (laBuena === undefined || marco.senal.aborted) return toquesEquivocados;

  // Celebración corta: las que no se eligieron se van y la buena brinca entre confeti.
  for (const enLaMesa of lechugasEnLaMesa) {
    enLaMesa.boton.disabled = true;
    if (enLaMesa !== laBuena) {
      void irse(enLaMesa.figura, marco.senal);
    }
  }
  void brinquito(laBuena.figura, marco.senal);
  lanzarConfeti(puesto.mesa3d, laBuena.figura.position.clone().setY(ALTURA_DEL_CONFETI));
  marco.sonar('sfx_bien');
  void puesto.hablarConTepoEnDosIdiomas('¡Esa sí! Grande y fresquecita.', 'fresh lettuce!', {
    claveEs: 'vo_tepo_esa_si',
    claveEn: 'vo_bobby_fresh_lettuce',
  });
  await esperar(PAUSA_AL_ELEGIR_BIEN_EN_MILISEGUNDOS, marco.senal);
  dejarDeGirar();
  return toquesEquivocados;
}
