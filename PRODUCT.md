# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Parches de Cali que ya existen (amigos, familia o pareja; de 3 a 6 personas; mayores de 18) que dicen «hay que vernos» y no concretan.
- Quien organiza (proto-persona Mateo) es el actor clave: inscribe al parche, comparte la invitación y es el pagador hipotético. Elena (60+) es el contraste que fija el piso de legibilidad.
- El resto del parche acepta desde un enlace personal, vota en WhatsApp y responde la encuesta de cierre.

## Product Purpose

Sintonía es «su +1 de confianza» dentro del WhatsApp del parche: propone el plan, cuadra la votación y lo deja con día, hora y lugar, para que el plan se concrete, se sostenga y se repita. Lema: «Menos vueltas, más plan». Éxito: llegadas, intención de repetir y menos vueltas para cuadrar.

## Positioning

No conecta desconocidos ni es una app de citas, de terapia o de comunidad: trabaja con el parche que ya existe, en el canal que ya usan (WhatsApp), con lugares de Cali revisados por el equipo. «Automatizamos un servicio que primero corre a mano.» No se presenta como «disruptiva».

## Operating Context

- Canal único: WhatsApp. La web es el borde: landing (QR del material POP), inscripción, unirse, plan personal, encuesta de cierre y aviso de privacidad.
- Uso en celular, muchas veces de pie, al sol o en la calle. Mobile first.
- Piloto académico (Maestría en Gestión de la Innovación, Universidad Icesi). Condiciones E1 (WhatsApp + mago) y E1.5 (WhatsApp automatizado).

## Capabilities and Constraints

- Frontend 2.16.0 congelado desde el 26/11 hasta cerrar el análisis: los cambios de páginas de participantes viven en rama y se publican después. Las encuestas (SEQ, SUS, disposición a pagar) no cambian de preguntas, textos ni orden; un cambio de presentación es una decisión del equipo.
- Sitio estático (HTML/CSS/JS sin framework) en GitHub Pages (sintonia.my); backend en Apps Script.
- Repo público: sin claves, correos personales ni datos de participantes.

## Brand Commitments

- Fijos: el glifo (la S como piedra que cae al agua, con anillos), el wordmark «sintonía» con la ı sin punto y su acento, y las familias de color noche, naranja, mostaza, crema y vitral.
- El estilo de storyboard (tinta a mano con color plano) gusta, pero no es el estilo de todas las imágenes.
- Voz: directa y cool. Social, nunca romántica; no es matchmaking. «Tu +1 de confianza» a una persona, «su +1 de confianza» al grupo. Una idea por mensaje, conteos y nunca nombres, máximo un emoji, nada inventado (lugares, precios, horarios), un solo precio por persona.

## Evidence on Hand

- Storyboard de 8 viñetas en `piloto/assets/storyboard/` (webp).
- No hay resultados del piloto con personas reales todavía: no se publican cifras, testimonios ni logos de clientes.

## Product Principles

1. El plan concreto es la promesa: qué, cuándo, dónde y cuánto, sin vueltas.
2. El parche ya existe: Sintonía acompaña, no presenta gente.
3. Nada inventado: lo que no está verificado se marca como ejemplo o queda fuera.
4. Calma y confianza en lo delicado (consentimiento, datos, retiro); energía en la invitación.

## Accessibility & Inclusion

- WCAG 2.2: texto ≥ 4,5:1, bordes y foco ≥ 3:1, objetivos táctiles ≥ 44 px (48 px estándar), lectura de 17 px en celular. Un estado nunca se comunica solo con color. Movimiento reducido respetado.
