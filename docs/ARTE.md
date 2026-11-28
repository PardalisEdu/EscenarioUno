# Guía de arte del Escenario Uno

Para que un dibujo nuevo no se vea «de prueba» junto a los demás, sigue estas reglas. Salen del logo de Pardalis.

## El estilo en cuatro reglas

1. **Contorno café grueso.** Color `#572d09` (la tinta del logo), 5 px en un personaje de ~200 px de alto,
   con uniones y puntas redondas (`stroke-linejoin="round"`, `stroke-linecap="round"`). Nunca negro.
2. **Colores planos y cálidos.** Sin degradados ni sombras difuminadas. Los detalles se hacen con una segunda
   forma plana (una mancha, un brillo blanco, una chapita rosa en la mejilla).
3. **Formas redondas y cabezonas.** Cabeza grande (casi la mitad del alto en los niños), cuerpo de pera, patas
   cortas. Ojos de óvalo café con un brillito blanco; chapitas; boca de dos curvitas, como en el logo.
4. **México a todo color.** Rosa mexicano, turquesa, naranja, morado, amarillo; grecas, bordados, talavera,
   papel picado. Cada personaje lleva algo que lo ubica: un rebozo, un sombrero de palma, un paliacate.

## Paleta

| Color | Código | Se usa en |
| --- | --- | --- |
| Tinta | `#572d09` | Todos los contornos |
| Amarillo Pardalis | `#fed449` (claro `#ffe27b`) | El pelaje de los ocelotes, acentos |
| Crema | `#fff6e0` | Hocicos, papel, fondos claros |
| Rosa nariz | `#f8b093` | Narices y chapitas (`#f58f6c` al 55 %) |
| Rosa mexicano | `#e8338b` (claro `#f7a1c4`) | Acentos, mantel, flores |
| Turquesa | `#17b5b0` (claro `#8fdcd6`) | Acentos, toldos, rebozo |
| Naranja | `#f58220` | Toldos, cempasúchil |
| Morado | `#7b3fa0` (oscuro `#5a2a80`) | Vestido de mamá, carpa de la vidente |
| Verde | `#3aa655` (claro `#9bd16b`) | Verduras, toldos |
| Rojo | `#e2452f` | Playera de Pardi, gorra de Bobby |
| Azul | `#2f6fd0` | Sudadera de Bobby, talavera |
| Madera | `#d99a5b`, `#b9783f`, `#8a5428` | Puestos, cajas, muebles |
| Cielo | `#bfe6f5` | El fondo de los telones del mercado: es el color de fondo por defecto del motor. Si se cambia el cielo, hay que cambiar también `mundo.fondo` del nivel |

## Medidas (100 píxeles = 1 metro)

| Qué | Tamaño del dibujo | Notas |
| --- | --- | --- |
| Personaje niño (Pardi, Bobby) | ~150 × 196 | Parado, con los pies al borde de abajo |
| Personaje adulto | ~170 × 250 | |
| Cosa del mercado (`item_…`) | 100 × 100 | Centrada; sirve en la lista, los minijuegos y los puestos |
| Fondo de puesto | 400 × 340 | Postes, toldo y estantes |
| Mostrador de puesto | 360 × 150 | La mesa: el vendedor queda entre el fondo y el mostrador |
| Telón de fachadas | 1480 × 620 | Con el cielo incluido |

## Reglas de los archivos (las exige el motor)

- **SVG con `viewBox`**, sin fuentes ni imágenes enlazadas.
- Los personajes **miran a la derecha**: el motor los voltea como un papel.
- El nombre del archivo es su clave. **No termines un nombre en `_número`** si no es un cuadro de animación:
  `moneda_5.svg` y `moneda_10.svg` se agruparían como la animación `moneda`. Por eso las monedas se llaman
  `item_moneda5`, `item_moneda10`.
- Una animación son archivos numerados del mismo tamaño: `tele_1.svg`, `tele_2.svg`. Su velocidad (`fps`) y el
  orden de sus cuadros (`secuencia`) van en el `assets.config.json` de su carpeta.
- Después de agregar, quitar o renombrar un dibujo: `bun run assets`.

## Cómo se dibuja un personaje

- **Brazos curvos y parejos.** Los dos brazos salen de los hombros, van encima de la ropa y debajo de la cabeza, y
  son una sola curva (`M hombro Q control mano`), sin codo en pico. Terminan en una manita redonda, un poco más
  ancha que el brazo, con dos rayitas que separan los deditos. La manga es el primer tramo de esa misma curva.
- **Rayas del pelaje** (Pardi, Bobby, mamá, la familia): gordas de un lado y en punta del otro, como en el logo.
- Cada archivo lleva un elemento por renglón y, en los felinos, un comentario con el nombre de cada parte
  (`<!-- cola -->`, `<!-- cabeza -->`): así se encuentra rápido lo que hay que mover.

## Los cuadros de cada personaje

Nadie se queda tieso. Cada personaje tiene estos dibujos, y todos sus cuadros miden lo mismo:

| Dibujo | Cuadros | Qué hace |
| --- | --- | --- |
| `spr_<quien>` | 3 o 4 | Estar parado: quieto, su movimiento propio y el parpadeo. La `secuencia` repite el cuadro quieto para que el movimiento pase de vez en cuando. |
| `<quien>_habla` | 2 | Hablar: boca abierta con la mano levantada, y boca cerrada. Va en `con` en cada línea que no lleva otra cara. |
| `pardi_feliz`, `pardi_duda`, `pardi_sorpresa`, `bobby_feliz`, `bobby_duda`, `bobby_saluda`, `lula_ve`… | 2 | Una cara o un gesto, con un poco de movimiento. |

El movimiento propio de cada quien: Pardi y mamá mueven la cola; Bobby, la colita; Doña Tepo, una oreja; Axo, las
branquias; Don Armando, la cola y las orejas; Don Tlacua olfatea; Doña Igu mueve la cola; Madame Lula mira a un
lado; Don Guajo abre el abanico; Don Xolo rasguea y le salen notas; Coli aletea (tres cuadros).

Para hacer un cuadro nuevo se copia el cuadro 1 y se cambia solo lo que se mueve. Si se cambia algo que sale en
todos (la playera de Pardi, por ejemplo), hay que cambiarlo en **todos** sus archivos.

## La gente del mercado y del parque

Los dibujos de `img/gente/` (`gente_…`, `juega_…`, `parque_…`) son personas que no venden nada: clientes, familias
y niñas y niños jugando. Se dibujan igual que los demás personajes (misma cara, mismos brazos, tres cuadros), con
otras especies: mapache, zorro, conejo, perro, oso, ratón, venado, ardilla y más ocelotes.

En el mapa **no van en la capa `npcs` sino en `decorado`, como `parado`**: un personaje del motor no estorba el paso
(se le podría atravesar), y el decorado sí. Su huella es un rectángulo de unos 90 × 30 px bajo sus pies. Con la
propiedad `id` se pueden tocar, y su diálogo va en `interactivos`.

**Cuidado con lo alto.** La cámara va detrás de Pardi, a unos nueve metros: todo lo que quede entre él y la cámara
lo tapa. Por eso los árboles están solo en las orillas, la fuente es bajita y los adultos de pie no se ponen sobre
los caminos sino junto a una banca o en el pasto. Al agregar algo al parque hay que caminar a su alrededor y ver
que no esconda a Pardi.

Con esta cámara, una figura de 2 a 2.5 m se ve enorme y cortada por abajo cuando Pardi está de 4 a 8 m detrás de
ella (más arriba en el mapa), y se vuelve un fantasma transparente sobre él cuando está a menos de 3 m. Solo deja
de verse cuando queda a más de unos 8 m delante de él (ya junto a la cámara). Por eso el mapa sigue estas reglas:

- **Los clientes del pasillo** están pegados a los mostradores, entre puesto y puesto, con los pies antes de donde
  empieza el piso (y < 352): Pardi siempre pasa por delante de ellos.
- **Al parque se baja por un solo camino**, el de la izquierda (x de 990 a 1190). Los otros dos caminos que salen
  del pasillo están cerrados con un arbusto y el pasto de arriba del parque no se pisa: ahí solo hay cosas bajitas
  (arbustos, una banca vacía, la fuente y los jardines).
- **La gente del parque está en una fila** con los pies en y≈1835, justo donde empieza la parte de abajo del piso
  (y de 1850 a 2290). Pardi siempre camina por delante de ella: ningún lugar del piso queda entre la cámara y la
  gente. Desde el pasillo (y ≤ 1000) la fila está a más de 8 m y no asoma. En la fila nadie se pone a menos de
  unos 4.5 m del camino de bajada (de x≈560 a x≈1630 no hay nadie), porque desde el camino asomaría enorme por
  abajo de la pantalla. Frente a la fuente la fila se abre (x de 2080 a 2400) y el piso sube hasta ella, para
  poder llegar a verla.
- **El piso del parque termina en y≈2290.** Más abajo, en una pantalla 4:3 la cámara ve más allá del suelo.
  Por la misma razón la fila de abajo, fuera del piso, solo lleva cosas bajitas (arbustos).
- **A los lados del parque** el piso es más angosto (3 m menos de cada lado) para que Pardi no llegue junto a los
  árboles. Los árboles no bajan de y≈2250: más abajo asomarían enormes por la orilla de la pantalla.
- **Para revisarlo** hay que caminar todo el piso del parque en 1280×720, 844×390 y 1024×768 y ver que nadie se
  vuelva transparente ni aparezca enorme y cortado por abajo.

## Figuras con volumen (en los minijuegos)

El balero, las verduras, los chiles, la bolsa y la canasta no son dibujos: son figuras en tres dimensiones que se
arman con código (`minijuegos/comun/modelos/`) sobre la base de `minijuegos/comun/escena3d/`. Para que se vean de la
misma familia que los SVG:

1. **El mismo contorno café.** Cada pieza se hace con `pieza(forma, color)`, que ya le pone su contorno de tinta.
   Las sombras del piso, la luz y el confeti no llevan contorno.
2. **Color plano en dos tonos.** Nada de brillos ni degradados: `colorPlano` pinta el color tal cual donde da la
   luz y uno más oscuro donde no. Los colores salen de `COLORES` (`escena3d/materiales.ts`), que es esta paleta.
3. **Formas redondas.** Bolas, formas de torno (`formaDeTorno`: medio contorno al que se le da la vuelta) y tubos.
   Las cajas van con orillas redondeadas (`formaDeCaja`): las esquinas filosas dejan huecos en el contorno.
4. **Medidas en «unidades del mundo».** Una verdura mide más o menos 1 de ancho y se apoya en `y = 0`. Qué tan
   grande se ve en pantalla lo decide el encuadre de cada escena.
5. **Los personajes siguen siendo de papel.** Igual que en el mercado: figuras planas junto a cosas con volumen.
   También lo que es de papel de verdad (cartas, boleto, billetes, la lista): se queda plano y se le da
   profundidad con perspectiva de CSS.

El dibujo plano de cada cosa (`item_…`) se conserva: se usa en la lista, la franja de indicaciones y la tarjeta
del final.

## Cómo se arma un puesto en el mapa

En Tiled, un puesto son tres cosas en fila hacia la cámara, y así el vendedor queda **detrás** de su mostrador:

```
y = 150   el fondo      (decorado «parado», asset puesto_…)
y = 245   el vendedor   (capa npcs; está fuera del piso: no hace falta que se pueda caminar ahí)
y = 300   el mostrador  (decorado «parado», asset mostrador_…)
y ≥ 352   el piso por donde camina Pardi
```

Al tocar al vendedor, Pardi camina hasta la orilla del piso más cercana, que queda justo frente al mostrador.
