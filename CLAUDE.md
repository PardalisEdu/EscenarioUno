# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es

El **Escenario Uno** del modo Aventura de Pardalis: un juego educativo para niñas y niños de 1.º a 3.º de primaria
(6–9 años) que **todavía no leen con soltura** y empiezan a familiarizarse con el inglés. Pardi (un ocelote) y su
primo Bobby (un lince de USA que solo habla inglés) van al mercado por el mandado para el pozole.

Este repositorio es el **contenido y el sitio** del escenario. El motor es otro repositorio
(`PardalisEdu/escenario-engine`, paquete `@pardalis/escenario-engine` 3.0, Three.js) y aquí solo se usa.

## Comandos

Se usa **Bun para todo** (no npm, node ni vitest).

```bash
bun install          # también construye el motor (está en trustedDependencies)
bun run jugar        # servidor en http://localhost:3000 (PUERTO=3001 para otro puerto)
bun run check        # tipos: debe terminar con "No type errors"
bun test             # los tres niveles pasan el validador del motor
bun test -t "mercado"   # una sola prueba, por nombre
bun run validar      # informe completo del validador, con advertencias
bun run assets       # regenera los assets.json
```

Direcciones para desarrollar: `/?nivel=mercado` (entra directo a `casa`, `mercado` o `comedor`, sin partida
guardada), `&depurar` (guías del mapa y cámara libre con la tecla `C`), `/?minijuego=Balero` (mesa de pruebas de un
minijuego; acepta `&config={...}`), `/?nueva` (borra la partida guardada).

**Antes de dar un cambio por terminado:** `bun run check`, `bun test` y `bun run validar` sin errores, y **jugarlo**:
ninguna prueba cubre lo que se ve y se oye. Las advertencias de «se usará voz sintetizada» son normales (las voces
no están grabadas); cualquier otra advertencia se revisa. Di en tu informe lo que no pudiste verificar.

Para probar en un navegador automatizado, Three.js necesita WebGL: lanza Chromium con
`--use-gl=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. El servidor de `bun run jugar` recarga
la página cuando cambia un archivo; para una prueba larga conviene `bun build ./index.html --outdir <carpeta>` y
servir esa copia.

## Principios de Pardalis (no se negocian)

1. **Nunca castigar.** Sin vidas, sin tiempo que se acaba, sin «perdiste» ni «incorrecto». Un error provoca una
   reacción amable y se puede reintentar sin límite. Salir de un minijuego con la ✕ solo devuelve `{ exito: false }`
   y el nivel responde con un diálogo cariñoso (`siNo`).
2. **Nada requiere leer.** En pantalla solo van dibujos y números; todo lo demás se dice con voz. La única
   excepción es el cuaderno de palabras (`interfaz/cuaderno-de-palabras.ts`), pensado para repasar con una persona adulta.
3. **El inglés nunca es requisito para avanzar.** Entra por Bobby, que nombra lo que ve con una o dos palabras;
   Pardi lo repite a su manera. Nada de frases largas ni de traducir como en un salón.
4. **El dinero nunca falta.** Mamá da 100 pesos; el mandado cuesta 65 y los antojos opcionales 20. Si cambias un
   precio, comprueba que siga alcanzando para terminar, y que en la verdulería siga habiendo un billete de 50
   aunque se compre al último (una prueba lo revisa).

## Arquitectura

Tres capas, y casi todo cambio toca solo una:

```
niveles/      DATOS: lo que pasa y dónde (JSON + mapas de Tiled + SVG). Lo interpreta el motor.
minijuegos/   CÓDIGO: funciones que el motor llama cuando un nivel dice { "juego": "Nombre" }.
interfaz/     CÓDIGO del sitio: lo que se dibuja encima del juego. El motor solo avisa con eventos.
```

`juego.ts` es el anfitrión que las une: crea el juego con `crearEscenario`, registra los minijuegos, guarda la
partida en `localStorage` (el motor nunca guarda ni navega por su cuenta) y muestra la pantalla final cuando el
último nivel sale hacia el destino `"Fin"`. `motor.ts` es el **único** lugar que importa el paquete del motor:
todo lo demás importa de `motor.ts`.

### Niveles (`niveles/<nivel>/`)

Se juegan en orden `casa` → `mercado` → `comedor`. `casa` y `comedor` no tienen jugador: son una cinemática
`alEntrar` que termina con `sale`. Cada nivel son `nivel.json`, `mapa.tmj` (Tiled, visto desde arriba; 100 px = 1 m),
`contenido.json` (personajes, diálogos, cinemáticas, estado) y sus assets. `niveles/comun/` tiene lo compartido.

La referencia de cómo se escribe un nivel está en el motor: `node_modules/@pardalis/escenario-engine/docs/NIVELES.md`.
**Léela antes de tocar un `contenido.json` o un mapa**; el validador rechaza claves que no conoce.

Cosas de este escenario que no se ven leyendo un solo archivo:

- **Un puesto son tres piezas en fila hacia la cámara:** el fondo (`puesto_…`, y≈150), el vendedor (capa `npcs`,
  y≈245, fuera del piso) y el mostrador (`mostrador_…`, y≈300). Así el vendedor queda detrás de su mesa; al tocarlo,
  Pardi camina a la orilla del piso más cercana. El piso empieza en y≥352.
- **El mercado tiene dos partes:** el pasillo de los puestos (y de 352 a 890) y, más abajo, el parque (de
  y 1850 a 2290, y se baja por el camino de la izquierda). El mandado se hace todo en el pasillo; el parque es para
  pasear.
- **La gente que no vende es decorado, no `npcs`:** los clientes y quienes están en el parque (`img/gente/`) van en
  la capa `decorado` como `parado`, para que no se les pueda atravesar. Los que se tocan llevan `id` y su diálogo
  está en `interactivos` (solo hablan Pardi y Bobby). Nada alto en medio del parque: tapa a Pardi
  (`docs/ARTE.md`, «La gente del mercado y del parque»).
- **Bobby es el acompañante** (`jugador.acompanante` en el mercado): sigue a Pardi solo, pero durante un diálogo lo
  mueven los pasos. Cada diálogo de puesto empieza llevando a los dos a sus puntos `frente_<puesto>` y `primo_<puesto>`.
- **Estado:** los objetivos del mercado son `verduras`, `tostadas`, `maiz` y `chiles`. `flor` y `estrellas` están en
  `estado.compartidas` del mercado **y** del comedor: son las únicas variables que pasan de un nivel a otro, y el
  nombre debe escribirse igual en los dos (el validador revisa cada nivel por separado).
- **Caras:** una cara que dura una línea va con `con` / `reacciona` en el paso `dice`; `piensa: true` dibuja un
  globo de nube. `anima` con `repite` es solo para poses que se quedan.
- **Al hablar:** cada línea que no lleva otra cara lleva `"con": "<quien>_habla"`. No se pone cuando quien habla
  está en una pose que se queda (Pardi sentado viendo la tele, mamá con la olla): `con` le quitaría la pose.
- La secuencia `revisa_la_lista` del mercado se llama al terminar cada compra: dice qué falta o enseña la salida.
- Cada línea lleva una clave `audio` (`vo_<quien>_<algo>`) aunque el archivo no exista: así se puede grabar después
  sin tocar el contenido.

### Assets

- La **clave** de un asset es el nombre del archivo sin carpeta ni extensión; `assets.json` lo genera
  `bun run assets` y **nadie lo edita a mano**. Hay que regenerarlo al agregar, quitar o renombrar un archivo.
- **Un nombre que termina en `_número` se agrupa como cuadro de una animación.** Si el número es parte del nombre de
  la cosa, se escribe pegado o con letra: `item_moneda5`, `telon_fachadas_a`.
- Todos los personajes se mueven: `spr_<quien>` es una animación de 3 o 4 cuadros (quieto, su movimiento y el
  parpadeo) y `<quien>_habla` son dos cuadros para hablar. El ritmo va en la `secuencia` de cada `assets.config.json`.
  `docs/ARTE.md` («Los cuadros de cada personaje») dice cuáles hay y cómo se dibujan los brazos.
- El arte sigue `docs/ARTE.md`: contorno café `#572d09` grueso, colores planos, formas redondas, personajes
  mirando a la derecha. Un dibujo nuevo que no siga esa guía se ve «de prueba» junto a los demás.
- Los SVG de este repositorio son la fuente: se editan directamente. Los mapas se editan en Tiled.

### Minijuegos (`minijuegos/`)

Un minijuego es una función `Minijuego` que recibe un elemento del DOM a pantalla completa y devuelve una promesa
con `{ exito, otorgar }`. No hay framework: DOM, CSS y, para las figuras con volumen, Three.js. El más corto, y el
ejemplo a copiar, es `minijuegos/cobro.ts`.

Todos se arman con las piezas de `minijuegos/comun/`:

- `marco.ts` — `abrirMarco(contexto, tema)`: fondo, botón de salir, franja de indicaciones y la voz.
  `marco.decirEnDosIdiomas(es, en)` espera a que termine el español antes del inglés; una frase nueva corta la anterior.
- **Lo que se mueve o cuenta el tiempo solo va con el reloj del juego del marco:** `marco.enCadaCuadro` (no
  `requestAnimationFrame`), `marco.esperar` (no `setTimeout`) y `marco.milisegundosDeJuego()` (no `performance.now()`).
  Así, con el juego en pausa (teléfono de pie, pestaña oculta), nada cae, nada se pierde y nadie habla.
- `resultado.ts` — `mostrarResultado` (la tarjeta de «cuánto sacamos», 1–3 estrellas; una estrella también es
  felicitación) y `armarPremio`, que entrega `{ resta: precio }` y `{ suma: estrellas }` para que el motor haga la cuenta.
- `cobro.ts` — `cobrar(marco, { precio, compra })`: pagar contando monedas.
- `teclas-de-movimiento.ts` — `direccionDeLaTecla(evento)`: lo que se mueve con el teclado acepta W, A, S y D igual
  que las flechas (por `evento.code`, como al caminar en el mercado).
- `piezas.ts`, `numeros.ts`, `minijuegos.css` (clases `mj-…`).

Figuras con volumen (el balero, las verduras, los chiles, las bolsas de tostadas): se dibujan con Three.js, la
librería del motor, que aquí es dependencia directa.

- `comun/escena3d/` — `crearEscena3D(padre, encuadre, marco)` pone un lienzo transparente con su cámara, lo dibuja con
  el reloj del juego y lo suelta todo al cerrarse. `pieza(forma, color)` (`piezas3d.ts`) hace una pieza con color
  plano y contorno de tinta; `materiales.ts` tiene la paleta `COLORES`; `movimientos.ts`, `confeti.ts` y `texturas.ts`, lo que su nombre dice.
- `comun/modelos/` — las figuras, una por archivo, armadas con esas piezas (sin archivos de modelos).
  `crearVerdura(clave)` entrega la figura de un `item_…`.
- **Lo que se toca sigue siendo un botón de HTML**, invisible, puesto sobre la figura con `ponerEncima`
  (`escena3d/encima.ts`): así funcionan el teclado y los lectores de pantalla. El ejemplo es
  `verduleria/verdura-en-la-mesa.ts`. Lo de HTML que va encima de una figura se recoloca con
  `escena3d.alMoverseLaCamara` (al cambiar el tamaño y en cada `encuadrar`), no con `alCambiarDeTamano`.
- `piezaTransparente` (`piezas3d.ts`) es para lo que deja ver su interior, como el celofán de las bolsas de tostadas.
  `escena3d.encuadrar(encuadre)` mueve la cámara (tostadas la acerca para revisar una bolsa).
- Los personajes dentro de una escena van de papel: su dibujo en un rectángulo (ver `crearDonArmando` en
  `tostadas/puesto.ts`).
- Lo que es de papel (cartas, boleto, billetes, monedas) no usa la escena: es DOM con perspectiva de CSS;
  `comun/vuelo.ts` hace volar una copia de un dibujo dando vueltas.
- Una escena nueva se revisa viéndola: `docs/ARTE.md` («Figuras con volumen») dice cómo debe verse.

Para agregar uno: su archivo `minijuegos/<nombre>.ts` (si pasa de ~250 líneas, repártelo en `minijuegos/<nombre>/`),
su `minijuegos/<nombre>.css` con clases que empiecen con su nombre y enlazado en `index.html`, y registrarlo en
**dos** lugares: `minijuegos/todos.ts` y `NOMBRES_DE_MINIJUEGOS` de `herramientas/niveles.ts` (una prueba comprueba
que coincidan). `config` viene del nivel y no es confiable: se revisa antes de usarla.

### Interfaz (`interfaz/`)

Se ve solo en el mercado y se esconde en cinemáticas y minijuegos; durante un diálogo (evento `dialogo`, también los
comentarios de zona) se encoge y se desvanece para no tapar ningún globo. Lee el estado con `juego.estado` y se entera
de los cambios por los eventos `estado`, `minijuego`, `dialogo`, `cinematica`, `nivel` y `palabra`. El evento
`estado` no se emite al empezar un nivel, por eso también se pinta en `nivel` y al crearse. Lo que cambió mientras no
se veía completa se festeja al volver, en fila (`festejos-del-tablero.ts`); el `fin` de `minijuego` trae `cambios`
para saber qué fue obra del minijuego.

- **Voz y sonido:** nada de `speechSynthesis` ni `new Audio` sueltos. Lo que dice un personaje va por `decir` /
  `decirSeguido` de `interfaz/sonido.ts` (usa `juego.decir`, con la voz de `interfaz/voces.ts`, que debe coincidir con
  `meta.personajes.<id>.voz` de los niveles) y lleva su clave `vo_<quien>_<algo>`; los sonidos, `tocarSonido`.
  Así respetan la bocina (`boton-de-sonido.ts`, abajo a la izquierda) y nunca se enciman con las líneas del juego.
- **Pausa:** con la pestaña escondida pausa el motor (`pausarAlOcultar`); el sitio solo pausa con el teléfono de pie
  (`pausa-automatica.ts`).
- **Sin trucos con el DOM del motor:** `#interfaz` va encima de `#juego`; nada de subir o bajar capas internas.

## Reglas de código

Lo mantienen voluntarias y voluntarios, muchas veces sin IA: **entendible >>> corto o ingenioso**. Son las reglas
del motor (`node_modules/@pardalis/escenario-engine/AGENTS.md` §4); lo esencial:

- **Todo en español**: identificadores (solo ASCII: `tamano`, no `tamaño`), comentarios, clases de CSS y commits.
- Nombres completos; constantes `MAYUSCULAS_CON_GUION_BAJO` con su unidad (`PAUSA_EN_MILISEGUNDOS`); sin números mágicos.
- Cada archivo empieza con un comentario que dice qué hace. Los comentarios explican el **porqué**.
- Funciones cortas, retornos tempranos, sin ternarios anidados, sin `any`; `as` y `!` solo tras comprobar y con comentario.
- **Todo se limpia:** cada oyente lleva `{ signal: marco.senal }`; las pausas se hacen con `marco.esperar(ms)`.
- Sin dependencias nuevas sin acordarlo.
- Commits en español con prefijo (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`).

## Si algo falta en el motor

No se arregla aquí con trucos: se abre un issue en `PardalisEdu/escenario-engine`. Los veinticinco que ya se pidieron y
resolvieron, y dónde los aprovecha el escenario, están en `docs/PENDIENTES-DEL-MOTOR.md`. Para actualizar el motor
se cambia el commit fijado en `package.json`.

## Más contexto

- `docs/GUION.md` — la historia, los personajes, qué pasa en cada puesto y las palabras en inglés.
- `docs/ARTE.md` — paleta, medidas y reglas de los dibujos.
- `README.md` — cómo jugarlo y cómo está organizado.
