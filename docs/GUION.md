# Guion del Escenario Uno

La idea original está en el documento *Escenario Uno – Idea* del equipo. Aquí está cómo quedó convertida en juego.
Los diálogos completos viven en el `contenido.json` de cada nivel; este documento es el mapa para encontrarlos.

## Personajes

Todos son animales, la mayoría de México, dibujados con el estilo del logo de Pardalis (que es un ocelote).

| Id | Quién es | Animal | Dónde aparece |
| --- | --- | --- | --- |
| `pardi` | **Pardi**, el protagonista. No sabe inglés… todavía. | Ocelote (como el logo) | Todo el juego |
| `bobby` | **Bobby**, el primo de USA. Solo habla inglés. | Lince rojo (*bobcat*: el primo norteño del ocelote) | Todo el juego |
| `mama` | **Mamá** | Ocelote | Casa y comedor |
| `tepo` | **Doña Tepo**, la de la verdulería | Teporingo (conejito de los volcanes) | Mercado |
| `axo` | **Axo**, el de las aguas frescas | Ajolote | Mercado |
| `armando` | **Don Armando**, el de las tostadas | Armadillo | Mercado |
| `tlacua` | **Don Tlacua**, el de las rascaditas | Tlacuache | Mercado |
| `guajo` | **Don Guajo**, el del maíz y el balero | Guajolote | Mercado |
| `xolo` | **Don Xolo**, el músico | Xoloitzcuintle | Mercado |
| `lula` | **Madame Lula**, la vidente | Tecolote | Mercado |
| `igu` | **Doña Igu**, la de los chiles | Iguana | Mercado |
| `coli` | **Coli**, la de las flores | Colibrí | Mercado |
| — | La abuela, papá, la hermanita, la tía y el tío de USA | Ocelotes y linces | Comedor (en la mesa) |

## 1. La casa (`niveles/casa`) — cinemática

1. Pardi ve sus caricaturas sentado en su cojín; en la tele, un conejito brinca y sale una estrellita.
2. Entra mamá y, detrás de ella, Bobby: «Es tu primo Bobby. Viene de Estados Unidos a conocer México.»
   Bobby saluda: *Hello! I'm Bobby!*
3. Tres dudas de Pardi, pensadas en un globo de nube (con cara de sorpresa y de duda):
   - «¿Tengo un primo de Estados Unidos? ¡Nadie me había dicho!»
   - «¿Me habrá traído algo?» (se contesta en el comedor)
   - «¿Y cómo le hablo? ¡¿Yo sé inglés?!»
4. Pardi le contesta a su manera: «Eh... ¡Jelou, Bobby!», y Bobby sonríe.
5. Mamá: «Hoy vamos a hacer pozole. ¡Vayan los dos al mercado!». Pardi piensa: «¿Ahorita? ¡Si están pasando las
   caricaturas buenas!».
6. Bobby se acerca y mamá enseña **la lista con dibujos**, los mismos ocho de la lista del mercado y en el mismo
   orden: lechuga, rábanos, cebolla, orégano, limón, tostadas, maíz y chiles. Pardi: «¡Uy! ¡Son un montononón de
   cosas!».
7. Mamá les enseña el billete de cien pesos (suena una moneda): «Aquí tienen cien pesos. ¡Alcanza para todo!». Los dos sonríen.
8. *Let's go!* — «Bueno... ¡vamos!». Los primos salen por la puerta mientras mamá les dice «¡Con cuidado, mijos!
   ¡Los quiero!», y la pantalla se oscurece cuando ya llegaron a la puerta.

## 2. El mercado (`niveles/mercado`) — se juega

Una calle larga con puestos al fondo. Bobby acompaña a Pardi todo el tiempo y a veces comenta en inglés lo que ve. La lista del mandado y el monedero (100 pesos) se ven en pantalla.
Para volver a casa hay que conseguir los cuatro objetivos; la salida está a la izquierda, junto al letrero de la casa.

| Puesto | ¿Es del mandado? | Qué pasa | Objetivo o variable |
| --- | --- | --- | --- |
| Verdulería (Doña Tepo) | Sí | Minijuego `Verduleria`: lechuga, rábanos, cebolla, orégano y limón. $35. | `verduras` |
| Tostadas (Don Armando) | Sí | Minijuego `Tostadas`: escoger la bolsa con menos tostadas rotas y sacarla sin romperla (con el gancho o del huacal). $15. | `tostadas` |
| Maíz (Don Guajo) | Sí | Reto del balero (`Balero`): se lanza el barrilito y se atrapa con el palito; con cinco, el maíz es regalo. | `maiz` |
| Chiles (Doña Igu) | Sí | Todo muy tranquilo… ¡hasta que estornuda! Minijuego `Chiles`. $20. | `chiles` |
| Aguas frescas (Axo) | Opcional | Elegir agua, helado o fruta y pagar ($10, minijuego `Cobro`). | `botana` |
| Rascaditas (Don Tlacua) | Opcional | Minijuego `Rascadita` ($5): globo desinflado, dulce, canica, trompo o el premio mayor, el mini pizarrón. | `premio` |
| Vidente (Madame Lula) | Opcional | Minijuego `Cartas` ($5): siempre dice algo bueno. | `fortuna` |
| Flores (Coli) | Opcional | Regala una flor para mamá, que la recibe en el comedor. | `flor` (compartida) |
| Músico (Don Xolo) | Opcional | Toca una canción (cambia la música). | `cancion` |
| Piñatas | Opcional | Se tocan: confeti y la palabra *star*. | — |

**La gente del mercado.** Entre los puestos hay clientes (una señora con su bolsa, un señor con una caja de fruta,
una abuela con canasta, un niño con paleta, un papá y su niña con globo) y un globero. No se tocan: están para que
el mercado se vea con vida.

**El parque.** Bajando del pasillo por cualquiera de los tres caminos se llega al parque: una placita con su fuente,
bancas, un paletero, un día de campo y niñas y niños jugando (la cuerda, la pelota, el sube y baja, el arenero y
las burbujas). No es parte del mandado: se puede pasear todo lo que se quiera. Cuatro cosas se tocan y, como las
piñatas, solo comentan Pardi y Bobby:

| Qué se toca | Palabra |
| --- | --- |
| El niño de la pelota | ball |
| La niña de las burbujas | bubbles |
| El señor de la banca y sus palomas | birds |
| La fuente | water |

Al terminar cada compra, Pardi revisa la lista (secuencia `revisa_la_lista`): dice qué falta o, si ya está todo,
la cámara enseña la salida.

## 3. El comedor (`niveles/comedor`) — cinemática final

Horas después (ya es de noche en la ventana y el reloj avanzó), la familia grande está a la mesa: la abuela, papá,
la hermanita y los tíos de USA.

1. Mamá llega con la olla: «¡Ya está el pozole! ¡Vengan todos a la mesa!», y se hace a un lado para que pasen los
   primos.
2. Bobby: *Pozole! Yummy!* Pardi: «¡Y nosotros trajimos todo del mercado!». Mamá: «¡Bien hecho, mis niños! ¡Sin
   ustedes no hay pozole!».
3. Lo que pasó en el mercado se recuerda (son las variables compartidas `flor`, `premio` y `cancion`):
   - Si Coli les regaló la flor, Pardi camina hasta mamá con la flor en la mano: «Mamá, ¡una flor para ti! Nos la
     regaló Coli.». Mamá se la pone en la oreja («¡Ay, qué bonita! Me la pongo para cenar.») y la lleva puesta
     hasta el final.
   - Si ganaron un premio en las rascaditas: «¡Y me gané un premio en la rascadita!».
   - Si oyeron la canción de don Xolo: «¡Y don Xolo nos cantó una canción!», y Bobby: *Music!*
4. Bobby: *I love my family!* Pardi: «Bobby no me trajo regalo... ¡pero me enseñó un montón de palabras!». Bobby:
   *Cousins!* y, a mamá, *Thank you, Aunt!*
5. Todos van a su lugar, con confeti: mamá «¡Provecho, familia!», Pardi «¡Provechooo!», Bobby *Yummy!*

Termina con la pantalla del final: las estrellas ganadas y las palabras aprendidas.

## El inglés

Ni Pardi ni quien juega saben inglés, así que el inglés **nunca es requisito para avanzar**. Entra por Bobby,
que señala y nombra lo que ve con una o dos palabras; Pardi lo repite a su manera («¿Létus? ¡Ah, lechuga!») y así
se entiende sin traducir como en un salón. Desde la casa lo hace: a *Hello!* contesta «¡Jelou, Bobby!». Cada palabra nueva sale en una tarjeta de vocabulario (inglés y español)
y se guarda en el cuaderno «Abc» de la pantalla, donde se puede volver a oír.

| Dónde | Palabras |
| --- | --- |
| Casa | hello · let's go |
| Llegada al mercado | market · vegetables |
| Verdulería | lettuce · thank you (y en el minijuego: radishes, onion, oregano, lime) |
| Tostadas | crunchy |
| Maíz | corn · five (y en el minijuego se cuenta: one, two, three, four, five) |
| Chiles | hot (y en el minijuego, lo que no va en el pozole: tomato, flower, green) |
| Aguas frescas | water · ice cream · fruit · yummy |
| Rascaditas | prize · lucky (y el premio: balloon, candy, marble, spinning top, blackboard) |
| Vidente | luck (y el símbolo de la carta: sun, star, heart, clover, rainbow, soup) |
| Flores, músico, piñatas | flower · music · star |
| Paseo por el mercado | colors · smells good · music · yummy |
| Parque | park · ball · bubbles · birds · water · balloons |
| Al completar la lista | home |
| Comedor | yummy · family · cousin · thank you (y, si oyeron a don Xolo, music) |

*Lucky* (rascaditas) y *luck* (vidente) son dos tarjetas distintas: falta que el equipo decida si se deja solo una.

Además, al pagar, el total se dice en español y Bobby lo repite en inglés (*fifteen!*).

## Voces

Cada línea lleva su clave de `audio` (por ejemplo `vo_pardi_caricaturas`). Mientras el archivo no exista, el motor
usa la voz del navegador y el validador lo avisa como advertencia. Para grabar una voz basta poner el archivo
(`.mp3`, `.ogg`, `.wav` o `.m4a`) con ese nombre en la carpeta `voz/` del nivel y correr `bun run assets`.
