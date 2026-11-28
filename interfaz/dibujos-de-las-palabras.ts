// El dibujo de cada palabra en inglés que enseña Bobby, para las fichas del cuaderno y de la pantalla del final.
// Va aparte del cuaderno para que una prueba (niveles.test.ts) revise que ninguna palabra de los niveles se
// quede sin dibujo: una niña o un niño que todavía no lee reconoce la palabra por su dibujo.

const CARPETA_DE_COSAS = '/niveles/comun/img/cosas/';
const CARPETA_DE_PERSONAJES = '/niveles/comun/img/personajes/';
const CARPETA_DEL_MERCADO = '/niveles/mercado/img/';

/**
 * El dibujo de cada palabra, por la palabra en inglés (en minúsculas). Son dibujos del juego: la cosa misma
 * cuando la hay, y si no, el personaje o el lugar que mejor la cuenta. Una palabra nueva en un `contenido.json`
 * necesita su entrada aquí; la prueba avisa si falta.
 */
const DIBUJOS_DE_LAS_PALABRAS: Readonly<Record<string, string>> = {
  // Lo que se compra en el mercado.
  corn: `${CARPETA_DE_COSAS}item_maiz.svg`,
  lettuce: `${CARPETA_DE_COSAS}item_lechuga.svg`,
  vegetables: `${CARPETA_DE_COSAS}item_lechuga.svg`,
  hot: `${CARPETA_DE_COSAS}item_chiles.svg`,
  crunchy: `${CARPETA_DE_COSAS}item_tostadas.svg`,
  water: `${CARPETA_DE_COSAS}item_agua_jamaica.svg`,
  fruit: `${CARPETA_DE_COSAS}item_fruta.svg`,
  'ice cream': `${CARPETA_DE_COSAS}item_helado.svg`,
  five: `${CARPETA_DE_COSAS}item_moneda5.svg`,
  yummy: `${CARPETA_DE_COSAS}item_pozole.svg`,
  flower: `${CARPETA_DE_COSAS}item_flor.svg`,
  star: `${CARPETA_DE_COSAS}item_estrella.svg`,
  // La rascadita: el premio en general es una copa, y cada premio, su propio dibujo.
  prize: `${CARPETA_DE_COSAS}item_trofeo.svg`,
  blackboard: `${CARPETA_DE_COSAS}premio_pizarron.svg`,
  'spinning top': `${CARPETA_DE_COSAS}premio_trompo.svg`,
  marble: `${CARPETA_DE_COSAS}premio_canica.svg`,
  candy: `${CARPETA_DE_COSAS}premio_dulce.svg`,
  // El globo inflado: el desinflado no se reconoce tan bien en una ficha chiquita.
  balloon: `${CARPETA_DE_COSAS}globo_inflado.svg`,
  // El parque.
  ball: `${CARPETA_DE_COSAS}item_pelota.svg`,
  bubbles: `${CARPETA_DEL_MERCADO}gente/juega_burbujas_1.svg`,
  birds: `${CARPETA_DEL_MERCADO}gente/parque_banca_1.svg`,
  park: `${CARPETA_DEL_MERCADO}parque/arbol.svg`,
  // Los lugares y lo que se ve en el camino.
  home: `${CARPETA_DEL_MERCADO}lugar/letrero_casa.svg`,
  market: `${CARPETA_DEL_MERCADO}puestos/puesto_verduras.svg`,
  colors: `${CARPETA_DEL_MERCADO}lugar/pinatas.svg`,
  music: `${CARPETA_DEL_MERCADO}personajes/spr_xolo_1.svg`,
  luck: `${CARPETA_DEL_MERCADO}minijuegos/carta_trebol.svg`,
  lucky: `${CARPETA_DEL_MERCADO}minijuegos/carta_trebol.svg`,
  // Lo que se dice entre personas: el personaje que lo dice o lo hace.
  hello: `${CARPETA_DE_PERSONAJES}bobby_saluda_1.svg`,
  "let's go": `${CARPETA_DE_PERSONAJES}spr_bobby_1.svg`,
  'thank you': `${CARPETA_DE_PERSONAJES}bobby_feliz_1.svg`,
  // Los primos y la familia, en retratos hechos para la ficha: varios personajes juntos y de cerca.
  cousins: `${CARPETA_DE_PERSONAJES}retrato_primos.svg`,
  family: `${CARPETA_DE_PERSONAJES}retrato_familia.svg`,
  smile: `${CARPETA_DE_PERSONAJES}pardi_feliz_1.svg`,
};

/** La dirección del dibujo de una palabra en inglés, o `undefined` si todavía no tiene. */
export function dibujoDeLaPalabra(palabraEnIngles: string): string | undefined {
  return DIBUJOS_DE_LAS_PALABRAS[palabraEnIngles.toLowerCase()];
}
