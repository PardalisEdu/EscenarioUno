# Lo que se le pidió al motor (y cómo se usa aquí)

Al construir este escenario salieron veinticinco cosas que el motor no hacía. Las once primeras fueron un issue o un
pull request en el repositorio del motor ([`PardalisEdu/escenario-engine`](https://github.com/PardalisEdu/escenario-engine/issues?q=is%3Aissue));
seis más llegaron juntas en el commit `6f87d1b`, y las últimas ocho salieron de la revisión de calidad y llegaron
hasta el commit `dfa0ca8`, el que fija `package.json`. **Las veinticinco ya están resueltas.** Estas tablas dicen dónde aprovecha el escenario cada una, por si sirve de ejemplo.

| Issue | Qué se agregó al motor | Dónde se usa en este escenario |
| --- | --- | --- |
| [#1](https://github.com/PardalisEdu/escenario-engine/issues/1) | El paquete se construye solo al instalarlo desde GitHub. | `package.json` (`trustedDependencies`) y `motor.ts`, que importa `@pardalis/escenario-engine` como cualquier paquete. |
| [#2](https://github.com/PardalisEdu/escenario-engine/issues/2) | `assets` lista las animaciones que forma y avisa si la numeración no va seguida. | `bun run assets`. Los nombres siguen sin terminar en `_número` cuando no son cuadros (ver `docs/ARTE.md`). |
| [#3](https://github.com/PardalisEdu/escenario-engine/issues/3) | Acompañante que sigue al jugador. | `"acompanante": "bobby"` en `niveles/mercado/contenido.json`; Bobby también dice comentarios de las zonas. |
| [#4](https://github.com/PardalisEdu/escenario-engine/issues/4) | Sumar, restar y comparar números en el contenido y en `otorgar`. | `armarPremio` (`minijuegos/comun/resultado.ts`) entrega `{ resta: precio }` y `{ suma: estrellas }`. |
| [#5](https://github.com/PardalisEdu/escenario-engine/issues/5) | Eventos `estado` y `minijuego`, y `juego.estado` para leer. | `interfaz/interfaz.ts` y `interfaz/estado-del-mercado.ts`. |
| [#6](https://github.com/PardalisEdu/escenario-engine/issues/6) | Variables que pasan de un nivel a otro (`estado.compartidas`). | `flor` y `estrellas`: la flor de Coli llega a mamá en el comedor, y la pantalla final lee las estrellas. |
| [#7](https://github.com/PardalisEdu/escenario-engine/issues/7) | Color de fondo por nivel (`mundo.fondo`). | La sala y el comedor usan un café oscuro, para que no se asome cielo dentro de la casa. |
| [#8](https://github.com/PardalisEdu/escenario-engine/issues/8) | Caras que duran una línea (`con`, `reacciona`), globo de pensamiento (`piensa`) y `secuencia` de cuadros. | Las cuatro dudas de Pardi en la casa; las caras de los diálogos del mercado; el parpadeo en `niveles/comun/assets.config.json`. |
| [#9](https://github.com/PardalisEdu/escenario-engine/issues/9) | El jugador y los pasos `camina` rodean el decorado. | Todo el mercado: ya no hace falta cuidar que entre dos puntos no haya un puesto. |
| [#10](https://github.com/PardalisEdu/escenario-engine/issues/10) | En un minijuego, `audio.decir` avisa cuándo termina; hay `azar` y `tocarTono`. | `marco.decirEnDosIdiomas` (`minijuegos/comun/marco.ts`) y el sorteo de la rascadita. |
| [#11](https://github.com/PardalisEdu/escenario-engine/pull/11) | El acompañante cede el paso: si se le toca y detrás hay un personaje u objeto, el toque es para ese; y solo cuenta como «a la mano» si no hay nada más cerca. | Todo el mercado: Bobby ya no le gana el toque a los vendedores cuando queda delante de ellos. |

### Lo que llegó en el commit `6f87d1b`

| Qué se agregó al motor | Dónde se usa en este escenario |
| --- | --- |
| Evento `dialogo` (`inicio`/`fin`, con su `origen`), el `fin` de `minijuego` con `{ exito, cambios }` ya aplicados, y la opción `pausarAlOcultar` (prendida por defecto). | `interfaz/interfaz.ts`: durante un diálogo el tablero se encoge hacia su esquina y se desvanece, así ningún globo queda tapado (antes se subía la capa interna de los globos con CSS, un truco que dependía del DOM del motor). Con `cambios` las monedas vuelan hacia el puesto y las estrellas desde la tarjeta del minijuego (`interfaz/festejos-del-tablero.ts`). `interfaz/pausa-automatica.ts` ya solo pausa con el teléfono de pie: la pestaña escondida la pausa el motor. |
| Volumen general y por canal (`juego.volumen`, `juego.silenciado`, `juego.ajustarVolumenes`), `juego.decir` en la misma fila de voces que el juego, y la `voz` (tono y velocidad) de cada personaje en `meta.personajes`. | El botón de la bocina (`interfaz/boton-de-sonido.ts`), que recuerda el silencio; la música un poco más bajita (`juego.ts`); todo lo que dicen Pardi, Bobby y mamá desde la interfaz pasa por `juego.decir` con las mismas voces que en los niveles (`interfaz/sonido.ts` y `interfaz/voces.ts`). |
| Textos con variables que concuerdan (`{falta_o_faltan}`, `{cuantos_faltan}`, cualquier variable de estado) y condiciones con texto (`premio = pizarron`). | En los diálogos de los niveles (`contenido.json`). |
| `assets.cuadros` y `assets.animar` en el contexto de los minijuegos. | Los personajes de los minijuegos se mueven con los cuadros y el ritmo de `assets.config.json`. La mesa de pruebas (`interfaz/probar-minijuego.ts`) los imita. |
| Escena 3D: distancia del acompañante, rodear obstáculos con el teclado, decorado `parado` que se desvanece si tapa al jugador, orden de dibujo de los `plano` y confeti en toda la vista. | Todo el mercado, sin configurar nada (y `jugador.distanciaDelAcompanante` si hace falta). |
| Franjas de cine `delgadas` o `ninguna`, efecto `destello` con `sonido`, `senal` y `visibleCuando` para mostrar u ocultar, `anima` sobre un decorado y dibujo inicial (`anima`) en el mapa. | La flecha a casa aparece con `visibleCuando: "objetivosCompletos"`; el comedor termina con el `destello` de la foto, que la pantalla final continúa revelando la foto instantánea (`interfaz/pantalla-del-final.ts`). |

### Lo que llegó después, hasta el commit `dfa0ca8` (el que fija `package.json`)

| Qué se agregó al motor | Dónde se usa en este escenario |
| --- | --- |
| `audio.decir(texto, idioma, clave, quien)` en los minijuegos, `quien` en `juego.decir` y `juego.callar()`. | `minijuegos/comun/marco.ts` saca quién habla de la clave (`vo_<quien>_…`; el inglés sin clave es de Bobby), así cada vendedor suena con su voz de `meta.personajes`. La interfaz se calla al cerrar el cuaderno y la pantalla del final (`callarLaInterfaz` en `interfaz/sonido.ts`). |
| Se guarda (`guardar`) al terminar un minijuego que cambió el estado. | `juego.ts`: lo comprado o ganado en un antojo ya no se pierde si se cierra la página. |
| Una línea no se cierra con un toque hasta que lleva medio segundo a la vista, ni con una tecla sostenida. | Todos los diálogos: un doble toque ya no salta lo que dice alguien. |
| En pantallas más angostas que 16:9 la cámara conserva el ancho del plano. | Las cinemáticas de la casa y del comedor en tabletas 4:3. |
| Enter y Espacio sobre un botón del sitio o de un minijuego son de ese botón (no hacen hablar a nadie), y las tarjetas de `elige` se escogen con el teclado. | La bocina, el cuaderno y los minijuegos funcionan con teclado; las opciones de Axo también. |
| En los minijuegos, `pausado`, `alPausarOReanudar` y `enCadaCuadro`, con el reloj del juego (no avanza en pausa ni con la página oculta). | `minijuegos/comun/marco.ts` los ofrece como `marco.enCadaCuadro`, `marco.esperar` y `marco.milisegundosDeJuego` (`minijuegos/comun/reloj.ts`), y por ahí van la lluvia de chiles, el péndulo del balero, las escenas 3D, las animaciones hechas a mano y los recordatorios: con el teléfono de pie, detrás del aviso de girarlo, nada cae, nada se pierde y nadie habla. La clase `mj-en-pausa` congela también las animaciones de CSS. La mesa de pruebas (`interfaz/probar-minijuego.ts`) arma un reloj igual. |
| Al salir las tarjetas de un `elige`, Enter, Espacio y Tab llegan a la primera tarjeta, con medio segundo de descanso para que un Enter de más no escoja sin querer. | Las opciones de la botana de Axo, con teclado. |
| Cada texto de un globo lleva su idioma en `lang`. | Las líneas de Bobby en inglés (y su traducción) las lee un lector de pantalla con la voz y la pronunciación de su idioma, sin tocar los niveles. |

## Lo que todavía queda por aprovechar

- Los minijuegos revuelven y sortean con `Math.random` (`revolver` y `enteroAlAzar` en `minijuegos/comun/piezas.ts`),
  salvo el premio de la rascadita, que ya usa el `azar` del motor. Con la opción `semilla` todavía no salen iguales.
- La botana de Axo sigue cobrándose con el minijuego `Cobro` a propósito (contar monedas es parte de lo que se
  practica), aunque ahora podría cobrarse solo con `pon`.
