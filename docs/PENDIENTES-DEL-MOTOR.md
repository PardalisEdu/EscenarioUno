# Lo que se le pidió al motor (y cómo se usa aquí)

Al construir este escenario salieron once cosas que el motor no hacía. Cada una fue un issue o un pull request en el
repositorio del motor ([`tuysh/engine-game-pardalis`](https://github.com/tuysh/engine-game-pardalis/issues?q=is%3Aissue))
y **las once ya están resueltas**. Esta tabla dice dónde aprovecha el escenario cada una, por si sirve de ejemplo.

| Issue | Qué se agregó al motor | Dónde se usa en este escenario |
| --- | --- | --- |
| [#1](https://github.com/tuysh/engine-game-pardalis/issues/1) | El paquete se construye solo al instalarlo desde GitHub. | `package.json` (`trustedDependencies`) y `motor.ts`, que importa `@pardalis/escenario-engine` como cualquier paquete. |
| [#2](https://github.com/tuysh/engine-game-pardalis/issues/2) | `assets` lista las animaciones que forma y avisa si la numeración no va seguida. | `bun run assets`. Los nombres siguen sin terminar en `_número` cuando no son cuadros (ver `docs/ARTE.md`). |
| [#3](https://github.com/tuysh/engine-game-pardalis/issues/3) | Acompañante que sigue al jugador. | `"acompanante": "bobby"` en `niveles/mercado/contenido.json`; Bobby también dice comentarios de las zonas. |
| [#4](https://github.com/tuysh/engine-game-pardalis/issues/4) | Sumar, restar y comparar números en el contenido y en `otorgar`. | `armarPremio` (`minijuegos/comun/resultado.ts`) entrega `{ resta: precio }` y `{ suma: estrellas }`. |
| [#5](https://github.com/tuysh/engine-game-pardalis/issues/5) | Eventos `estado` y `minijuego`, y `juego.estado` para leer. | `interfaz/interfaz.ts` y `interfaz/estado-del-mercado.ts`. |
| [#6](https://github.com/tuysh/engine-game-pardalis/issues/6) | Variables que pasan de un nivel a otro (`estado.compartidas`). | `flor` y `estrellas`: la flor de Coli llega a mamá en el comedor, y la pantalla final lee las estrellas. |
| [#7](https://github.com/tuysh/engine-game-pardalis/issues/7) | Color de fondo por nivel (`mundo.fondo`). | La sala y el comedor usan un café oscuro, para que no se asome cielo dentro de la casa. |
| [#8](https://github.com/tuysh/engine-game-pardalis/issues/8) | Caras que duran una línea (`con`, `reacciona`), globo de pensamiento (`piensa`) y `secuencia` de cuadros. | Las cuatro dudas de Pardi en la casa; las caras de los diálogos del mercado; el parpadeo en `niveles/comun/assets.config.json`. |
| [#9](https://github.com/tuysh/engine-game-pardalis/issues/9) | El jugador y los pasos `camina` rodean el decorado. | Todo el mercado: ya no hace falta cuidar que entre dos puntos no haya un puesto. |
| [#10](https://github.com/tuysh/engine-game-pardalis/issues/10) | En un minijuego, `audio.decir` avisa cuándo termina; hay `azar` y `tocarTono`. | `marco.decirEnDosIdiomas` (`minijuegos/comun/marco.ts`) y el sorteo de la rascadita. |
| [#11](https://github.com/tuysh/engine-game-pardalis/pull/11) | El acompañante cede el paso: si se le toca y detrás hay un personaje u objeto, el toque es para ese; y solo cuenta como «a la mano» si no hay nada más cerca. | Todo el mercado: Bobby ya no le gana el toque a los vendedores cuando queda delante de ellos. |

## Lo que todavía queda por aprovechar

- Los minijuegos revuelven y sortean con `Math.random` (`revolver` y `enteroAlAzar` en `minijuegos/comun/piezas.ts`),
  salvo el premio de la rascadita, que ya usa el `azar` del motor. Con la opción `semilla` todavía no salen iguales.
- La botana de Axo sigue cobrándose con el minijuego `Cobro` a propósito (contar monedas es parte de lo que se
  practica), aunque ahora podría cobrarse solo con `pon`.
