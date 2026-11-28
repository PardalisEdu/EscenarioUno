// Las palabras del final: las fichas de las palabras en inglés que se aprendieron, en la tarjeta del final.
//
// Son el premio de toda la aventura, así que deben verse todas sin deslizar nada. Si no caben, las fichas se
// encogen un paso (sin la palabra en español, que de todos modos se oye al tocarlas) y luego otro (más chicas,
// pero nunca de menos de 44 px de alto, para que un dedo chico les atine). Solo si ni así caben, la lista se
// desliza; entonces una flecha redonda que brinca lo dice sin palabras y, mientras las fichas se menean al
// final, la lista baja sola para enseñarlas todas y luego vuelve arriba.

import { crearFichaDePalabra } from './cuaderno-de-palabras.ts';
import type { Palabra } from './cuaderno-de-palabras.ts';
import { crear, crearBoton, prefiereMenosMovimiento, reiniciarAnimacion } from './elementos.ts';
import { ICONO_FLECHA_ABAJO } from './iconos.ts';

export interface PalabrasDelFinal {
  /** Escoge el tamaño de las fichas para que quepan todas. Se llama otra vez si cambia el espacio. */
  ajustar(): void;
  /** Las fichas se menean una tras otra, como una ola: «tócame para oírme». */
  menear(despues: (milisegundos: number, funcion: () => void) => void): void;
}

/** Los tamaños de ficha, del más grande al más chico (ver `.final-palabras[data-tamano]` en estilos.css). */
const TAMANOS_DE_FICHA = ['grande', 'compacta', 'chiquita'] as const;
/** Los navegadores redondean medidas: menos que esto de diferencia no cuenta como «no cabe». */
const MARGEN_DE_REDONDEO_EN_PIXELES = 2;
/** Entre el meneo de una ficha y el de la siguiente, como una ola. */
const PAUSA_ENTRE_FICHAS_EN_MILISEGUNDOS = 120;
/** Después de la ola, la lista espera un poco abajo antes de volver al principio. */
const PAUSA_ANTES_DE_VOLVER_ARRIBA_EN_MILISEGUNDOS = 1500;
/** Cada toque en la flecha baja casi una «hoja» de fichas; lo demás queda a la vista para no perderse. */
const PARTE_DE_LA_HOJA_QUE_BAJA = 0.8;

/** Pone las fichas dentro de `padre`. Sin palabras no pone nada y devuelve `undefined`. */
export function crearPalabrasDelFinal(
  padre: HTMLElement,
  palabras: readonly Palabra[],
  senal: AbortSignal,
): PalabrasDelFinal | undefined {
  if (palabras.length === 0) return undefined;
  const marco = crear('div', 'final-palabras-marco', padre);
  const lista = crear('div', 'final-palabras', marco);
  const fichas = palabras.map((palabra) => {
    const ficha = crearFichaDePalabra(palabra, 'hud-ficha final-ficha');
    lista.append(ficha);
    return ficha;
  });
  const flecha = crearBoton('final-mas-palabras', 'Ver más palabras', marco);
  flecha.innerHTML = ICONO_FLECHA_ABAJO;
  flecha.hidden = true;

  const comoSeMueve = (): ScrollBehavior => (prefiereMenosMovimiento() ? 'auto' : 'smooth');
  const estaAlFinal = (): boolean => lista.scrollTop + lista.clientHeight >= lista.scrollHeight - MARGEN_DE_REDONDEO_EN_PIXELES;
  // Abajo del todo la flecha se voltea: el siguiente toque regresa al principio. El desvanecido de la orilla
  // de abajo (que dice «hay más») se quita, porque ya no hay más.
  const pintarLaFlecha = (): void => {
    const alFinal = estaAlFinal();
    flecha.classList.toggle('final-mas-palabras-arriba', alFinal);
    lista.classList.toggle('final-palabras-al-final', alFinal);
  };
  flecha.addEventListener(
    'click',
    () => {
      reiniciarAnimacion(flecha, 'hud-brinco');
      if (estaAlFinal()) {
        lista.scrollTo({ top: 0, behavior: comoSeMueve() });
        return;
      }
      lista.scrollBy({ top: lista.clientHeight * PARTE_DE_LA_HOJA_QUE_BAJA, behavior: comoSeMueve() });
    },
    { signal: senal },
  );
  lista.addEventListener('scroll', pintarLaFlecha, { passive: true, signal: senal });

  const ajustar = (): void => {
    for (const tamano of TAMANOS_DE_FICHA) {
      lista.dataset.tamano = tamano;
      if (!seDesborda(lista)) break;
    }
    const sigueSinCaber = seDesborda(lista);
    marco.classList.toggle('final-palabras-deslizan', sigueSinCaber);
    flecha.hidden = !sigueSinCaber;
    pintarLaFlecha();
  };

  /** Si una ficha quedó abajo de lo que se ve, la lista baja lo justo para enseñarla. */
  const ensenarFicha = (ficha: HTMLElement): void => {
    const abajoDeLaFicha = ficha.offsetTop + ficha.offsetHeight;
    if (abajoDeLaFicha <= lista.scrollTop + lista.clientHeight) return;
    lista.scrollTo({ top: abajoDeLaFicha - lista.clientHeight + MARGEN_DE_REDONDEO_EN_PIXELES, behavior: comoSeMueve() });
  };

  return {
    ajustar,
    menear(despues) {
      const seDesliza = marco.classList.contains('final-palabras-deslizan');
      fichas.forEach((ficha, posicion) => {
        despues(posicion * PAUSA_ENTRE_FICHAS_EN_MILISEGUNDOS, () => {
          reiniciarAnimacion(ficha, 'hud-meneo');
          if (seDesliza) ensenarFicha(ficha);
        });
      });
      if (!seDesliza) return;
      const finDeLaOla = fichas.length * PAUSA_ENTRE_FICHAS_EN_MILISEGUNDOS;
      despues(finDeLaOla + PAUSA_ANTES_DE_VOLVER_ARRIBA_EN_MILISEGUNDOS, () => {
        lista.scrollTo({ top: 0, behavior: comoSeMueve() });
      });
    },
  };
}

function seDesborda(lista: HTMLElement): boolean {
  return lista.scrollHeight > lista.clientHeight + MARGEN_DE_REDONDEO_EN_PIXELES;
}
