---
name: Sintonía
description: Su +1 de confianza en el WhatsApp del parche. Menos vueltas, más plan.
colors:
  noche: "#0e1116"
  noche-hover: "#262a31"
  papel: "#faf9f6"
  papel-blanco: "#ffffff"
  papel-100: "#efede7"
  tinta-suave: "#47494d"
  mostaza: "#ebc46a"
  mostaza-hover: "#f2d389"
  crema: "#f3e9b8"
  aviso-suave: "#fdf1c9"
  vitral: "#2c6a86"
  naranja: "#ff4f00"
  naranja-700: "#c23a00"
  glifo-rojo: "#ff2500"
  error: "#a3261b"
  error-sobre-vitral: "#ffd9cf"
typography:
  display:
    fontFamily: "Archivo, Inter, system-ui, sans-serif"
    fontSize: "clamp(64px, min(12vw, 17vh), 184px)"
    fontWeight: 850
    lineHeight: 0.9
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 75"
  headline:
    fontFamily: "Archivo, Inter, system-ui, sans-serif"
    fontSize: "clamp(44px, 7vw, 104px)"
    fontWeight: 850
    lineHeight: 0.9
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 75"
  headline-portada:
    fontFamily: "Archivo, Inter, system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 12.5vw, 3.6rem)"
    fontWeight: 850
    lineHeight: 0.92
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 75"
  title:
    fontFamily: "Archivo, Inter, system-ui, sans-serif"
    fontSize: "clamp(1.45rem, 6vw, 1.75rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.015em"
    fontVariation: "'wdth' 85"
  title-paso:
    fontFamily: "Archivo, Inter, system-ui, sans-serif"
    fontSize: "clamp(24px, 2.3vw, 30px)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.015em"
    fontVariation: "'wdth' 88"
  lede:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "clamp(18px, 1.9vw, 24px)"
    fontWeight: 400
    lineHeight: 1.4
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.3
  button:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1
  small:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  campo: "14px"
  imagen: "18px"
  tarjeta: "22px"
  boleto: "24px"
  pill: "999px"
spacing:
  gutter: "16px"
  pila-campo: "18px"
  acciones: "12px 22px"
  zona: "clamp(64px, 10vw, 128px)"
  ancho: "1280px"
components:
  button-primary:
    backgroundColor: "{colors.noche}"
    textColor: "{colors.papel}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "0 28px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.noche-hover}"
  button-sobre-noche:
    backgroundColor: "{colors.mostaza}"
    textColor: "{colors.noche}"
    rounded: "{rounded.pill}"
    padding: "0 28px"
    height: "56px"
  button-sobre-noche-hover:
    backgroundColor: "{colors.mostaza-hover}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.noche}"
    rounded: "{rounded.pill}"
    height: "54px"
  tag-borde:
    backgroundColor: "transparent"
    textColor: "{colors.noche}"
    rounded: "{rounded.pill}"
    padding: "7px 14px"
  tag-ejemplo:
    backgroundColor: "{colors.noche}"
    textColor: "{colors.papel}"
    rounded: "{rounded.pill}"
    padding: "7px 12px"
  input-campo:
    backgroundColor: "{colors.papel-blanco}"
    textColor: "{colors.noche}"
    rounded: "{rounded.campo}"
    padding: "0 16px"
    height: "52px"
  card-papel:
    backgroundColor: "{colors.papel-blanco}"
    textColor: "{colors.noche}"
    rounded: "{rounded.tarjeta}"
    padding: "18px"
  card-crema:
    backgroundColor: "{colors.crema}"
    textColor: "{colors.noche}"
    rounded: "{rounded.tarjeta}"
  portada-mostaza:
    backgroundColor: "{colors.mostaza}"
    textColor: "{colors.noche}"
    rounded: "{rounded.boleto}"
    padding: "26px 22px 24px"
  boleto:
    backgroundColor: "{colors.crema}"
    textColor: "{colors.noche}"
    rounded: "{rounded.boleto}"
    padding: "clamp(24px, 3vw, 36px)"
---

# Design System: Sintonía

## Overview

**Creative North Star: "El cartel del parche"**

Sintonía se ve como un cartel de fiesta de barrio caleño: lo que importa del plan (qué, cuándo, dónde, cuántos van) va grande y sin rodeos, sobre campos de color sólido que ocupan la sección de borde a borde. Los titulares son de cartel, condensados y pesados; todo lo que se lee o se llena está en Inter, tranquilo y legible al sol. La energía está en la invitación; la calma, en el consentimiento, los datos y el retiro.

El sistema es plano por campos, no por tarjetas: cada sección del home toma un color entero de la familia fija (noche, papel, mostaza, crema, vitral) y la siguiente cambia de color en vez de dibujar una línea. En las páginas de participantes, el papel es el piso y un solo bloque de color (la portada mostaza) nombra el momento. El naranja, que en la primera versión era campo, quedó como trazo: subrayado, foco, marcas pequeñas. Esa reducción la pidió el equipo después del primer build y es parte del sistema.

La pieza memorable es el boleto: el plan de ejemplo se cierra como una entrada con muescas, talón punteado, puntos de asistencia y el glifo como sello. El glifo (la S como piedra que cae al agua, con anillos) es el sello de la marca y su onda es la única gramática de movimiento decorativo.

**Key Characteristics:**
- Campos de color sólido de borde a borde que se turnan por sección; sin degradados de color.
- Titulares de cartel en Archivo con eje de ancho (75–88 %, peso 800–850); cuerpo en Inter.
- Una píldora por acción: noche sobre campos claros, mostaza sobre noche.
- Naranja solo como trazo y acento, nunca como campo.
- Boleto con muescas para el plan; glifo como sello; onda como movimiento.
- Mobile first: 17 px de lectura, objetivos de 44 px o más, foco de 3 px.

## Colors

Una familia cálida y fija, de marca, con un negro azulado como tinta y como noche, y un único acento caliente que se usa con cuentagotas.

### Primary
- **Noche de barrio** (noche): la tinta de todo el sistema y uno de los campos. Texto principal, píldora de acción sobre campos claros, contorno del glifo, controles elegidos, segmentos de avance llenos, campo de la portada y del pie del home. Su hover es **Noche encendida** (noche-hover).

### Secondary
- **Mostaza de cartel** (mostaza): el campo más cálido. Sección «Así participas» del home, portada de inscripción y de unirse, fondo del glifo y del sello, y la píldora de acción cuando el campo es noche (hover **Mostaza clara**, mostaza-hover). También es el color de selección de texto sobre noche y del foco sobre campos oscuros.
- **Vitral** (vitral): el campo de decisión. Cierre del home con la lista de espera o la inscripción, y el momento «decidir» en el modo tarjetas. El texto sobre vitral es papel; los campos de formulario sobre vitral son blancos y sin borde.

### Tertiary
- **Naranja Sintonía** (naranja): el acento puro. Trazo ondulado bajo «más plan.», acento del wordmark en el menú, foco del menú del equipo. Sobre campos oscuros o como trazo grueso, nunca como fondo ni como texto de lectura.
- **Naranja tostado** (naranja-700): la versión legible del acento sobre claros. Subrayado de enlaces y del resaltado en la portada mostaza, acento de la ı en el wordmark tipográfico, caret de los campos.
- **Rojo del glifo** (glifo-rojo): vive solo dentro del glifo, el isotipo y el sello (anillo interior). Es parte del activo fijo, no un color de interfaz.

### Neutral
- **Papel** (papel): piso de lectura y de llenado. Campo del plan de ejemplo en el home, fondo de todas las páginas de participantes, texto sobre noche y vitral.
- **Papel blanco** (papel-blanco): interior de campos de formulario y de tarjetas sobre papel.
- **Papel gastado** (papel-100): riel del scrollbar y tonos de reposo.
- **Crema** (crema): campo suave. Sección «Antes de empezar», el boleto, la tarjeta suave y el momento cálido del modo tarjetas. **Crema de aviso** (aviso-suave) es la tarjeta de advertencia de participantes.
- **Tinta suave** (tinta-suave): texto secundario, ayudas de campo, letra chica, etiqueta de paso. Bordes de campo en el home.
- **Error** (error) sobre claros; **Error sobre vitral** (error-sobre-vitral) en el cierre azul.

### Named Rules
**La regla del trazo naranja.** El naranja (#ff4f00 y #c23a00) no es campo de página, de sección ni de tarjeta. Aparece como subrayado, trazo, acento del wordmark, caret o foco, y en ninguna pantalla ocupa más que eso.

**La regla del campo por sección.** Cada sección es un solo color sólido de borde a borde, y la siguiente cambia de color en vez de dibujar un divisor. El orden del home es noche, papel, mostaza, crema, vitral y noche en el pie; una superficie nueva elige de la misma familia y no repite el color de la sección vecina.

**La regla del glifo fijo.** El glifo, el isotipo y el wordmark salen de sus SVG (`piloto/assets/marca/`) y no se redibujan ni se recolorean. El rojo del anillo vive solo ahí.

## Typography

**Display Font:** Archivo, eje de ancho 62–125 y peso 500–900 (con Inter y system-ui de respaldo)
**Body Font:** Inter (con system-ui de respaldo)

**Character:** Archivo condensado da la voz de cartel: compacto, pesado y directo, para que el qué, el cuándo y el dónde se lean de lejos. Inter carga todo lo demás con neutralidad, para leer y llenar en el celular sin esfuerzo.

### Hierarchy
- **Display** (850, ancho 75 %, clamp(64px, min(12vw, 17vh), 184px); en celular clamp(60px, 19vw, 96px); interlínea 0,9): el lema de la portada del home, máximo 9ch.
- **Headline** (850, ancho 75 %, clamp(44px, 7vw, 104px), 0,9): titular de cada sección del home, máximo 12ch. El qué del boleto usa el mismo registro a clamp(36px, 4.4vw, 60px).
- **Headline de portada** (850, ancho 75 %, clamp(2.6rem, 12.5vw, 3.6rem), 0,92): titular del bloque mostaza en inscripción y unirse, máximo 11ch.
- **Title** (800, ancho 85 %, clamp(1.45rem, 6vw, 1.75rem), 1,05): títulos de tarjeta y de estados en las páginas de participantes.
- **Title de paso** (800, ancho 88 %, clamp(24px, 2.3vw, 30px), 1,05): títulos de los pasos, con el número del paso al lado en ancho 75 % y peso 900.
- **Lede** (Inter 400, clamp(18px, 1.9vw, 24px), 1,4): bajada de la portada, máximo 34ch. Las bajadas de sección van a clamp(17px, 1.6vw, 21px), máximo 44ch.
- **Body** (Inter 400, 17px, 1,5): texto de pasos y respuestas, 36–52ch.
- **Label** (Inter 600, 16px): etiquetas de campo y preguntas del «Antes de empezar» (700, 19–23px).
- **Button** (Inter 700, 17px, 1): texto de la píldora.
- **Small** (Inter 400, 14–15px, 1,45): notas, ayudas, letra chica, pie.

### Named Rules
**La regla del cartel.** Archivo condensado es solo para titulares, números de paso y el sello; nunca para párrafos, etiquetas ni botones, y nunca por debajo de unos 24px. Todo lo que se lee o se llena va en Inter.

**La regla de la caja baja.** Los titulares van en caja de oración y con `text-wrap: balance`. No hay etiquetas en mayúsculas con espaciado sobre los titulares.

## Layout

Mobile first, de una columna, con un canal de 16px (o el área segura del dispositivo si es mayor). En el home, cada sección es una zona con relleno vertical de clamp(64px, 10vw, 128px) y un contenido de máximo 1280px centrado. En escritorio, la portada pone el texto a la izquierda y el glifo grande a la derecha (clamp(200px, 28vw, 400px)); el plan de ejemplo y el cierre usan dos columnas (texto y boleto, formulario y sello). En 720px o menos todo pasa a una columna: el glifo sube arriba a la derecha y se achica (hasta 128px), la píldora principal toma el ancho completo, los pasos se apilan con 44px de separación y el sello grande del cierre se oculta.

Las páginas de participantes son una columna estrecha sobre papel: encabezado con isotipo y wordmark, el bloque de portada, el avance por segmentos y las tarjetas del formulario. Los campos se apilan con 18px entre sí; las acciones se separan 12px en vertical y 22px en horizontal.

## Elevation & Depth

El sistema es plano: la profundidad la dan los cambios de campo de color, no las sombras. Hay dos sombras suaves, largas y difusas, y solo en objetos que se pueden tomar con la mano (la tarjeta y el boleto). No hay sombras duras desplazadas.

### Shadow Vocabulary
- **Tarjeta en papel** (`box-shadow: 0 1px 0 rgba(14,17,22,.04), 0 14px 30px -22px rgba(14,17,22,.35)`): tarjetas de formulario sobre papel. Las tarjetas suave y de aviso no llevan sombra.
- **Boleto** (`box-shadow: 0 1px 0 rgba(14,17,22,.06), 0 24px 48px -28px rgba(14,17,22,.45)`): el boleto del plan de ejemplo.

### Named Rules
**La regla del campo antes que la sombra.** Para separar, se cambia de campo de color; la sombra se reserva para la tarjeta y el boleto, y siempre es difusa y vertical.

## Shapes

Esquinas amplias y amables, y la píldora como forma de la acción. Los campos de formulario y los botones de escala tienen 14px; las imágenes de los pasos, 18px con borde de 2px en noche; las tarjetas, 22px; la portada mostaza y el boleto, 24px. Las etiquetas y las acciones son píldoras (999px). El boleto lleva dos muescas circulares de 14px de radio a los lados, a la altura del talón, y un talón con borde punteado de 2px. El glifo y el sello son círculos; el sello se gira -8°.

## Components

### Buttons
Directos y táctiles: una píldora gruesa que se hunde un poco al tocarla.
- **Shape:** píldora (999px), alto mínimo de 56px en el home y 54px en participantes.
- **Primary:** noche con texto papel, Inter 700 a 17px, relleno horizontal de 28px. Si lleva flecha, la flecha se mueve 3px al pasar el puntero.
- **Sobre noche:** la misma píldora en mostaza con texto noche (es la acción de la portada del home); sobre vitral vuelve a noche.
- **Hover / Focus:** hover a noche encendida (o mostaza clara sobre noche); al tocar, escala a 0,97 con `cubic-bezier(.16,1,.3,1)` en 0,2s. Foco: contorno de 3px en noche con 3px de separación; sobre noche y vitral, el contorno es mostaza.
- **Ghost:** transparente con borde de 1,5px en noche.
- **Enlace:** texto subrayado de 2px con separación de 5px, mínimo 44px de alto, para la acción secundaria («Ver el estado de mi grupo»).

### Chips
- **Etiqueta con borde:** píldora transparente, borde de 1,5px del color del texto, Inter 600 a 14px («Piloto en Cali»).
- **Etiqueta de ejemplo:** píldora noche con texto papel, Inter 700 a 13px. Marca todo contenido que no es real.

### Cards / Containers
- **Corner Style:** 22px.
- **Background:** blanco sobre papel; crema para la tarjeta suave; crema de aviso para advertencias.
- **Shadow Strategy:** la sombra «Tarjeta en papel»; las variantes suave y de aviso van planas.
- **Border:** 1px en noche al 10 %.
- **Internal Padding:** 18px.
- **Portada:** bloque mostaza de 24px con el titular de portada en noche; la palabra resaltada se subraya en naranja tostado (grosor 0,09em).

### Inputs / Fields
- **Style:** blanco, borde de 1,5px (noche al 28 % en participantes, tinta suave en el home), radio de 14px, alto mínimo de 52px, Inter 500 a 17px. Los botones de escala y los chips comparten el borde y el radio.
- **Focus:** contorno de 3px en noche con 2px de separación; en vitral, mostaza.
- **Elegido:** noche lleno.
- **Error:** mensaje en rojo de error, Inter 600 a 15px, con `role="alert"`; nunca solo con color.
- **Casillas:** 22px, `accent-color` noche.

### Navigation
El encabezado de participantes es el isotipo (32px) más el wordmark (104px) a la izquierda y una etiqueta con borde a la derecha, sin línea divisoria. En el home, el wordmark en papel arriba a la izquierda de la portada, solo (la etiqueta «Piloto en Cali» salió el 29/11, pedido del equipo). El pie es un campo noche con el texto en papel atenuado y el wordmark pequeño.

### Avance por segmentos
Segmentos de 6px de alto, redondeados, en noche al 12 %, que se llenan de noche. Debajo, la etiqueta de paso en tinta suave, caja de oración, 0,9rem («Paso 1 de 3 · Tu grupo»).

### El boleto (componente firma)
El plan cerrado como entrada: fondo crema, radio de 24px, sombra «Boleto», muescas a los lados a la altura del talón. Arriba, la etiqueta de ejemplo; el qué en cartel; los datos en una cuadrícula de dos columnas (término en tinta suave a 14px, dato en Inter 700 a 19px); el talón punteado con el conteo («4 de 5 van»), los puntos de asistencia (22px, llenos o en contorno) y el sello del glifo con «Plan cerrado». Al entrar en la vista, los puntos se llenan uno por uno cada 160ms y cae el sello con una onda; sin JS o con movimiento reducido, se ve cerrado de una vez. Lleva conteos, nunca nombres.

### El glifo
La S como piedra que cae al agua, sobre un disco mostaza con anillo rojo y contorno noche. En la portada entra una sola vez: el disco aparece, la piedra cae con un rebote, una onda se abre y los anillos se asientan; después, una onda tenue cada 6s. Como sello va girado -8°.

### Movimiento (29/11)
La onda del glifo es la única gramática. En la landing, el loop del glifo se pausa fuera de la vista y, al anotarse en la lista de espera, la confirmación entra con una piedra mostaza y su onda mientras el sello grande vuelve a caer. En participantes (capa `marca.css`, sin tocar `sintonia.js`): cada paso, tramo o vista entra con 460ms de subida corta, los segmentos de avance se llenan de izquierda a derecha, el control elegido confirma con un toque de escala, el aviso sube desde abajo y, al final de unirse y de la encuesta, cae el sello del glifo con su onda. En la inscripción falta un paso, así que la onda (en naranja tostado) señala dos veces «Enviar la invitación por WhatsApp». Con movimiento reducido quedan solo los fundidos y los cambios de color.

### Modo tarjetas (provisional, apagado)
Formularios de una cosa a la vez en el celular, detrás de `CONFIG.TARJETAS_MOVIL = false` y de `?tarjetas=1` para revisión. Cada tarjeta ocupa hasta min(56svh, 520px) y toma un campo completo que nombra el momento: mostaza, crema (el tono que el código llama «naranja») o vitral; papel en lo demás. Los controles pierden el borde sobre campos de color, las escalas suben a 56px de alto, la tarjeta usa 14px de relleno lateral y 3px entre botones para que una escala de 7 opciones mida 44px por botón a 390px, y la barra de botones se pega abajo con el color de la tarjeta (sobre vitral, los botones secundarios van en papel). La encuesta de cierre usa 11 tarjetas de una o dos preguntas; las diez frases de usabilidad van en tres (3, 3 y 4). Sin tarjetas, el paso «Tu +1 de confianza» también va en tramos: primero las dos preguntas sobre Sintonía y luego las frases de a 3, 3 y 4. Encenderlo es una decisión del equipo porque cambia cómo se presentan los instrumentos.

## Do's and Don'ts

### Do:
- **Do** dar a cada sección un campo sólido de la familia (noche #0e1116, papel #faf9f6, mostaza #ebc46a, crema #f3e9b8, vitral #2c6a86) y cambiar de campo en vez de trazar divisores.
- **Do** usar el naranja (#ff4f00, o #c23a00 sobre claros) solo como subrayado, trazo, acento o foco.
- **Do** poner los titulares en Archivo condensado (ancho 75–88 %, peso 800–850) y todo lo que se lee o se llena en Inter a 17px o más en celular.
- **Do** usar una píldora por acción principal: noche sobre campos claros, mostaza sobre noche.
- **Do** marcar con la etiqueta de ejemplo cualquier plan, lugar o dato que no sea real.
- **Do** mostrar el plan como boleto: qué, cuándo, dónde y cuántos van, con conteos y sin nombres.
- **Do** mantener foco de 3px visible (noche en claros, mostaza en noche y vitral) y objetivos de 44px o más.
- **Do** respetar el movimiento reducido: el glifo, el boleto y las entradas se muestran en su estado final sin animar.

### Don't:
- **Don't** usar el naranja como fondo de página, de sección, de tarjeta ni de botón.
- **Don't** redibujar, recolorear ni deformar el glifo, el isotipo o el wordmark; el rojo #ff2500 no sale de ellos.
- **Don't** usar degradados de color en campos o fondos.
- **Don't** poner etiquetas en mayúsculas con espaciado sobre los titulares.
- **Don't** usar Archivo condensado en párrafos, etiquetas, botones o por debajo de unos 24px.
- **Don't** usar sombras duras desplazadas; la profundidad es de campo, y la sombra difusa queda para la tarjeta y el boleto.
- **Don't** armar la página como una fila de tarjetas de beneficios sobre crema con un acento naranja.
