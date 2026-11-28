// Primera parte de «Tostadas»: escoger la bolsa que trae menos tostadas rotas.
//
// Al tocar una bolsa se revisa: la cámara se acerca a verla, sus tostadas rotas se adelantan una por una mientras
// la voz las cuenta, la cámara regresa y la bolsa se queda con una etiqueta con el número. Así se comparan con números («la del cero es la mejor»).
// Junto a la bolsa revisada aparece la palomita para llevársela. Si no es la que trae menos, Don Armando lo dice
// con cariño y se sigue buscando, sin límite.

import { Vector3 } from 'three';
import { animarDurante } from '../comun/animar-durante.ts';
import type { Encuadre } from '../comun/escena3d/escena.ts';
import { brinquito } from '../comun/escena3d/movimientos.ts';
import type { Marco } from '../comun/marco.ts';
import { numeroEnEspanol } from '../comun/numeros.ts';
import { crearBotonConDibujo, esperar } from '../comun/piezas.ts';
import { tonoDeLaRacha, VOLUMEN_DEL_SONIDO_DE_NO } from '../comun/sonidos.ts';
import { ALTO_DEL_CUERPO, CENTRO_DEL_CUERPO } from './bolsa-de-tostadas.ts';
import { ENCUADRE_DEL_PUESTO } from './puesto.ts';
import type { BolsaEnElPuesto, Puesto } from './puesto.ts';

/** Lo más que se espera a la voz de cada número: si la voz tarda más, el conteo sigue igual. */
const ESPERA_MAXIMA_POR_NUMERO_EN_MILISEGUNDOS = 1100;
const PAUSA_AL_ESCOGER_BIEN_EN_MILISEGUNDOS = 2600;
const DURACION_DEL_ACERCAMIENTO_EN_MILISEGUNDOS = 550;
/** Un momento para ver la bolsa de cerca antes de empezar a contar, y otro al terminar. */
const PAUSA_DE_CERCA_EN_MILISEGUNDOS = 350;
/** De cerca se ve la bolsa con un poco de espacio alrededor: tantas veces su alto. */
const ESPACIO_ALREDEDOR_DE_CERCA = 1.35;
/** Qué tan arriba de una bolsa del huacal va la palomita, en unidades del mundo. */
const ESPACIO_PARA_LA_PALOMITA = 0.42;
/**
 * En una bolsa colgada, la palomita va tanto de su alto abajo del centro del celofán. Más abajo (en su tercio de
 * abajo) se encimaba en el sombrero de Don Armando en las pantallas bajitas: la palomita mide lo mismo en
 * pixeles y la escena se achica.
 */
const PARTE_DEL_CUERPO_BAJO_EL_CENTRO_PARA_LA_PALOMITA = 0.05;
/** …y tantito hacia quien juega, para que quede delante de la bolsa. */
const ADELANTO_DE_LA_PALOMITA = 0.3;
/** Más o menos lo que tarda la voz en decir cada letra, y lo más que Don Armando mueve la boca de una vez. */
const MILISEGUNDOS_POR_LETRA_AL_HABLAR = 55;
const MAXIMO_DE_BOCA_EN_MILISEGUNDOS = 3200;

export interface Eleccion {
  readonly elegida: BolsaEnElPuesto;
  /** Cuántas veces se quiso llevar una bolsa que no era la de menos rotas. Solo sirve para las estrellas. */
  readonly tropiezos: number;
}

export function escogerLaBolsa(marco: Marco, puesto: Puesto): Promise<Eleccion> {
  const menosRotas = Math.min(...puesto.bolsas.map((enElPuesto) => enElPuesto.bolsa.rotas()));
  const palomita = crearBotonConDibujo(marco.contexto, 'item_palomita', 'Llevar esta bolsa', puesto.capa);
  palomita.classList.add('tostadas-palomita');
  palomita.hidden = true;
  let revisada: BolsaEnElPuesto | undefined;
  let revisando = false;
  let tropiezos = 0;
  puesto.escena3d.alCambiarDeTamano(() => colocarPalomita(puesto, palomita, revisada));
  marco.indicar('Busca la bolsa con menos tostadas rotas. Toca una bolsa para revisarla.', ['item_tostadas', 'item_tostada_rota2'], {
    clave: 'vo_armando_busca_la_bolsa',
  });

  return new Promise((terminar) => {
    for (const enElPuesto of puesto.bolsas) {
      enElPuesto.boton.addEventListener('click', () => void revisar(enElPuesto), { signal: marco.senal });
    }
    palomita.addEventListener('click', () => void llevarse(), { signal: marco.senal });
    marco.senal.addEventListener('abort', () => terminar({ elegida: puesto.bolsas[0]!, tropiezos }), { once: true }); // siempre hay seis bolsas

    async function revisar(enElPuesto: BolsaEnElPuesto): Promise<void> {
      if (revisando) return;
      revisando = true;
      revisada = undefined;
      palomita.hidden = true;
      marco.sonarVariado('sfx_pop');
      puesto.capa.classList.add('tostadas-capa-escondida');
      const deCerca = encuadreDeCerca(enElPuesto);
      await moverLaCamara(puesto, ENCUADRE_DEL_PUESTO, deCerca, marco.senal);
      await esperar(PAUSA_DE_CERCA_EN_MILISEGUNDOS, marco.senal);
      await contarEnVozAlta(marco, enElPuesto);
      if (marco.senal.aborted) return;
      enElPuesto.bolsa.ponerEtiqueta(enElPuesto.bolsa.rotas());
      // La etiqueta que se ve con el número también la oye un lector de pantalla.
      enElPuesto.boton.setAttribute('aria-label', `${enElPuesto.nombre}: ${loQueTrae(enElPuesto.bolsa.rotas())}`);
      void brinquito(enElPuesto.bolsa.figura, marco.senal);
      await esperar(PAUSA_DE_CERCA_EN_MILISEGUNDOS * 2, marco.senal);
      await moverLaCamara(puesto, deCerca, ENCUADRE_DEL_PUESTO, marco.senal);
      puesto.capa.classList.remove('tostadas-capa-escondida');
      revisada = enElPuesto;
      colocarPalomita(puesto, palomita, enElPuesto);
      palomita.hidden = false;
      revisando = false;
    }

    async function llevarse(): Promise<void> {
      if (revisada === undefined || revisando) return;
      const laQueSeQuiere = revisada;
      palomita.hidden = true;
      if (laQueSeQuiere.bolsa.rotas() > menosRotas) {
        tropiezos += 1;
        revisada = undefined;
        marco.sonarVariado('sfx_no', { volumen: VOLUMEN_DEL_SONIDO_DE_NO });
        const frase = `¡Uy, esa trae ${cuantasRotas(laQueSeQuiere.bolsa.rotas())}! Cronch, cronch. Busca una con menos.`;
        puesto.hablarConDonArmando(duracionAlDecir(frase));
        void marco.decir(frase, 'es', `vo_armando_esa_trae_${laQueSeQuiere.bolsa.rotas()}`);
        return;
      }
      revisando = true;
      palomita.remove();
      marco.sonar('sfx_bien');
      void brinquito(laQueSeQuiere.bolsa.figura, marco.senal);
      const frase = '¡Esa! No trae ninguna rota.';
      puesto.hablarConDonArmando(duracionAlDecir(frase));
      void marco.decirEnDosIdiomas(frase, 'crunchy!', { claveEs: 'vo_armando_esa_no_trae_rotas', claveEn: 'vo_bobby_crunchy' });
      await esperar(PAUSA_AL_ESCOGER_BIEN_EN_MILISEGUNDOS, marco.senal);
      terminar({ elegida: laQueSeQuiere, tropiezos });
    }
  });
}

/** Lo que se ve al acercarse a una bolsa: la bolsa al centro, con algo de espacio alrededor. */
function encuadreDeCerca(enElPuesto: BolsaEnElPuesto): Encuadre {
  const centro = enElPuesto.aro.clone();
  centro.y -= CENTRO_DEL_CUERPO * 0.85;
  const alto = ALTO_DEL_CUERPO * ESPACIO_ALREDEDOR_DE_CERCA;
  return { mira: centro, desde: ENCUADRE_DEL_PUESTO.desde, ancho: alto, alto };
}

/** Mueve la cámara con suavidad de un encuadre a otro. */
async function moverLaCamara(puesto: Puesto, desde: Encuadre, hasta: Encuadre, senal: AbortSignal): Promise<void> {
  await animarDurante(DURACION_DEL_ACERCAMIENTO_EN_MILISEGUNDOS, senal, (avance) => {
    // Arranca y frena suave: el avance parejo se curva para que no se sienta un jalón.
    const suave = avance * avance * (3 - 2 * avance);
    puesto.escena3d.encuadrar({
      mira: new Vector3().lerpVectors(desde.mira, hasta.mira, suave),
      desde: hasta.desde,
      ancho: desde.ancho + (hasta.ancho - desde.ancho) * suave,
      alto: desde.alto + (hasta.alto - desde.alto) * suave,
    });
  });
}

/**
 * Pardi cuenta las tostadas rotas de la bolsa mientras cada una brinca, y al final dice cuántas son: quien juega
 * es quien revisa la bolsa.
 */
async function contarEnVozAlta(marco: Marco, enElPuesto: BolsaEnElPuesto): Promise<void> {
  const rotas = enElPuesto.bolsa.rotas();
  if (rotas === 0) {
    await marco.decir('¡Esta no trae ninguna rota!', 'es', 'vo_pardi_ninguna_rota');
    return;
  }
  await enElPuesto.bolsa.contarRotas(async (cuantas) => {
    // Cada tostada rota que se cuenta cruje una nota más arriba, como la cuenta.
    marco.sonar('sfx_crujido', { tono: tonoDeLaRacha(cuantas - 1) });
    const numero = numeroDeTostadas(cuantas);
    const conMayuscula = numero.charAt(0).toUpperCase() + numero.slice(1);
    await Promise.race([marco.decir(`${conMayuscula}…`, 'es', `vo_pardi_rota_${cuantas}`), esperar(ESPERA_MAXIMA_POR_NUMERO_EN_MILISEGUNDOS, marco.senal)]);
  }, marco.senal);
  void marco.decir(`Esta trae ${cuantasRotas(rotas)}.`, 'es', `vo_pardi_esta_trae_${rotas}`);
}

/** «trae dos rotas», o «no trae ninguna rota». */
function loQueTrae(rotas: number): string {
  if (rotas === 0) return 'no trae ninguna rota';
  return `trae ${cuantasRotas(rotas)}`;
}

/** «una rota», «dos rotas»… En femenino, porque son tostadas. */
function cuantasRotas(rotas: number): string {
  if (rotas === 1) return 'una rota';
  return `${numeroDeTostadas(rotas)} rotas`;
}

/** El número dicho en femenino: «una», no «uno». */
function numeroDeTostadas(numero: number): string {
  if (numero === 1) return 'una';
  return numeroEnEspanol(numero);
}

/** Más o menos lo que tarda la voz en decir una frase: lo que Don Armando mueve la boca. */
function duracionAlDecir(frase: string): number {
  return Math.min(frase.length * MILISEGUNDOS_POR_LETRA_AL_HABLAR, MAXIMO_DE_BOCA_EN_MILISEGUNDOS);
}

/**
 * Pone la palomita donde no tape ninguna otra bolsa (si tapara una, al querer revisarla se escogería la anterior)
 * ni a Don Armando:
 * - en una bolsa colgada, encima del centro de su celofán y tantito hacia quien juega: debajo de la bolsa estaría
 *   sobre la cara de Don Armando, que está parado detrás de la mesa;
 * - en una del huacal, arriba de ella, donde ya no hay nada.
 */
function colocarPalomita(puesto: Puesto, palomita: HTMLElement, revisada: BolsaEnElPuesto | undefined): void {
  if (revisada === undefined) return;
  const lugar = revisada.aro.clone();
  if (revisada.lugar === 'colgada') {
    lugar.y -= CENTRO_DEL_CUERPO + ALTO_DEL_CUERPO * PARTE_DEL_CUERPO_BAJO_EL_CENTRO_PARA_LA_PALOMITA;
    lugar.z += ADELANTO_DE_LA_PALOMITA;
  } else {
    lugar.y += ESPACIO_PARA_LA_PALOMITA;
  }
  const enElLienzo = puesto.escena3d.puntoEnElLienzo(lugar);
  palomita.style.left = `${enElLienzo.x}px`;
  palomita.style.top = `${enElLienzo.y}px`;
}
