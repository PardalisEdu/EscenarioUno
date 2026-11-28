// La lista del mandado: una hojita en la esquina con el dibujo de cada cosa que pidió mamá.
// Cuando se consigue algo, su dibujo se marca con una palomita. No lleva texto: nada requiere leer.
//
// La hojita es un botón: al tocarla, Pardi y Bobby dicen qué falta (la cinemática `pista` del mercado).
// Lo que falta late suavecito en cuanto ya se consiguió algo, y con todo conseguido la hoja se pone verde.

import { crear, crearBoton, crearDibujoDeCosa, reiniciarAnimacion } from './elementos.ts';

/**
 * Cada cosa de la lista y el objetivo del nivel que la consigue. Primero las cinco de la verdulería (que se
 * consiguen de una vez, en el primer renglón) y luego las de los otros puestos, en el orden del pasillo.
 */
const COSAS_DE_LA_LISTA = [
  { dibujo: 'item_lechuga', objetivo: 'verduras' },
  { dibujo: 'item_rabanos', objetivo: 'verduras' },
  { dibujo: 'item_cebolla', objetivo: 'verduras' },
  { dibujo: 'item_oregano', objetivo: 'verduras' },
  { dibujo: 'item_limon', objetivo: 'verduras' },
  { dibujo: 'item_tostadas', objetivo: 'tostadas' },
  { dibujo: 'item_maiz', objetivo: 'maiz' },
  { dibujo: 'item_chiles', objetivo: 'chiles' },
];

export interface ListaDelMandado {
  /** Marca con palomita lo que ya se consiguió, sin animar. */
  actualizar(conseguido: ReadonlySet<string>): void;
  /** Festeja lo recién conseguido: su renglón crece, se ladea y brilla. Con todo conseguido, la hoja se pone verde. */
  festejar(objetivosNuevos: ReadonlySet<string>): void;
  /** El botón de la hoja (para saber si un toque cayó en ella). */
  readonly elemento: HTMLElement;
}

export function crearListaDelMandado(padre: HTMLElement, alTocar: () => void): ListaDelMandado {
  const hoja = crearBoton('hud-lista', 'La lista del mandado: ¿qué falta?', padre);
  hoja.addEventListener('click', () => {
    reiniciarAnimacion(hoja, 'hud-lista-tocada');
    alTocar();
  });

  const renglones: { elemento: HTMLElement; objetivo: string }[] = [];
  for (const cosa of COSAS_DE_LA_LISTA) {
    const renglon = crear('span', 'hud-lista-cosa', hoja);
    crearDibujoDeCosa(cosa.dibujo, 'hud-lista-dibujo', renglon);
    crearDibujoDeCosa('item_palomita', 'hud-lista-palomita', renglon);
    renglones.push({ elemento: renglon, objetivo: cosa.objetivo });
  }
  // La palomita grande que aparece cuando ya está todo.
  crearDibujoDeCosa('item_palomita', 'hud-lista-palomita-grande', hoja);

  let estabaCompleta = false;
  return {
    elemento: hoja,
    actualizar(conseguido) {
      let cuantas = 0;
      for (const renglon of renglones) {
        const loTengo = conseguido.has(renglon.objetivo);
        renglon.elemento.classList.toggle('hud-lista-conseguida', loTengo);
        if (loTengo) cuantas++;
      }
      hoja.classList.toggle('hud-lista-con-avance', cuantas > 0);
      estabaCompleta = cuantas === renglones.length;
      hoja.classList.toggle('hud-lista-completa', estabaCompleta);
    },
    festejar(objetivosNuevos) {
      for (const renglon of renglones) {
        if (objetivosNuevos.has(renglon.objetivo)) reiniciarAnimacion(renglon.elemento, 'hud-lista-nueva');
      }
      if (estabaCompleta) reiniciarAnimacion(hoja, 'hud-lista-meneo');
    },
  };
}
