#!/usr/bin/env node
// Banco sin red de motor/senales.js: frases ficticias en español de Cali con sus señales esperadas. n = 0 (verificación técnica).
// Formato del esperado: 'tipo:tema:valor' separados por espacio; '' = no deja señal (escala como hoy).
'use strict';
const S = require('./senales.js');
let ok = 0, mal = 0;
const caso = (n, c, x) => { if (c) ok++; else { mal++; console.log('✗', n, x === undefined ? '' : JSON.stringify(x)); } };
const fmt = (a) => a.map((s) => s.tipo + ':' + s.tema + ':' + s.valor).sort().join(' ');
const BANCO = [
  // Días
  ['El sábado no puedo', 'no_puede:dia:sab'],
  ['el sabado no puedo pero el domingo sí', 'no_puede:dia:sab puede:dia:dom'],
  ['Yo el viernes sí puedo', 'puede:dia:vie'],
  ['tengo turno el viernes', 'no_puede:dia:vie'],
  ['mejor el domingo', 'prefiere:dia:dom'],
  ['prefiero entre semana', 'prefiere:dia:entre_semana'],
  ['el finde me sirve', 'puede:dia:finde'],
  ['el jueves imposible', 'no_puede:dia:jue'],
  ['paila el sábado, tengo un compromiso', 'no_puede:dia:sab'],
  ['domingo de una', 'puede:dia:dom'],
  ['ojalá el sábado', 'prefiere:dia:sab'],
  ['el lunes estoy ocupada', 'no_puede:dia:lun'],
  ['sábado o domingo, cualquiera', 'flexible:plan:si prefiere:dia:dom prefiere:dia:sab'],
  // Franjas
  ['en la tarde no, de noche sí', 'no_puede:franja:tarde puede:franja:noche'],
  ['por la mañana me queda bien', 'puede:franja:manana'],
  ['temprano no puedo', 'no_puede:franja:manana'],
  ['de noche me cuadra', 'puede:franja:noche'],
  ['el sábado en la tarde', 'prefiere:dia:sab prefiere:franja:tarde'],
  ['mejor por la tardecita', 'prefiere:franja:tarde'],
  // Horas
  ['a las 4 me sirve', 'puede:hora:16:00'],
  ['a las 5 no alcanzo', 'no_puede:hora:17:00'],
  ['tipo 4:30 pm', 'prefiere:hora:16:30'],
  ['a las 9 de la mañana no', 'no_puede:hora:09:00 no_puede:franja:manana'],
  ['8 de la noche perfecto', 'puede:hora:20:00 puede:franja:noche'],
  ['a las 8 me sirve', ''],   // ambiguo: no se adivina
  ['a las 3 am jaja', ''],   // fuera de rango
  // Opciones (lo que no fue voto de la encuesta)
  ['la 2 me suena', 'puede:opcion:2'],
  ['voto por la primera', 'prefiere:opcion:1'],
  ['la tercera no me gusta', 'no_puede:opcion:3'],
  ['mejor la opción 1', 'prefiere:opcion:1'],
  // Flexibles, acuerdo, duda
  ['yo me acomodo', 'flexible:plan:si'],
  ['me da igual', 'flexible:plan:si'],
  ['lo que diga la mayoría', 'flexible:plan:si'],
  ['cuando sea', 'flexible:plan:si'],
  ['listo de una', 'acuerdo:plan:si'],
  ['Dale!', 'acuerdo:plan:si'],
  ['perfecto', 'acuerdo:plan:si'],
  ['hagámosle', 'acuerdo:plan:si'],
  ['sí voy', 'acuerdo:plan:si'],
  ['no sé, depende', 'duda:plan:si'],
  ['de pronto', 'duda:plan:si'],
  ['toca ver cómo me va en el trabajo', 'duda:plan:si'],
  ['no voy a poder', 'no_puede:plan:si'],
  // Preguntas
  ['¿a qué hora era?', 'pregunta:hora:?'],
  ['¿qué día quedamos?', 'pregunta:dia:?'],
  ['¿dónde es?', 'pregunta:plan:si'],
  ['cuánto toca llevar?', 'pregunta:plan:si'],
  // Sin señal: escala como hoy
  ['mañana no puedo', ''],   // «mañana» suelta es ambigua
  ['jajaja', ''],
  ['qué pereza este calor', ''],
  ['oigan y la de Juli?', 'pregunta:plan:si'],
  ['llego tarde del trabajo', ''],   // «tarde» sin preposición no es la franja
  ['ya mandé la plata', ''],
  // Sensibles: nunca dejan señal (entrada.js ya los escala)
  ['me siento mal, el sábado no puedo', ''],
  ['urgente, no sé dónde estoy', ''],
  ['quiero hablar con un humano', ''],
  // Topes
  ['lunes, martes, miércoles, jueves y viernes no puedo', 'no_puede:dia:lun no_puede:dia:mar no_puede:dia:mie'],
];
for (const [t, esp0] of BANCO) { const r = fmt(S.extraer(t)), esp = esp0.split(' ').filter(Boolean).sort().join(' '); caso('«' + t + '»', r === esp, { obtuvo: r, esperado: esp }); }

// Contexto: «yo tampoco» / «yo también» repiten lo último de OTRA persona en 15 min
const T = '2026-12-01T15:00:00.000Z', T5 = '2026-12-01T15:05:00.000Z', T30 = '2026-12-01T15:30:00.000Z';
const previas = [S.fila({ tipo: 'no_puede', tema: 'dia', valor: 'sab' }, { grupo_wa: 'G', votante: 'v_a', t: T }),
  S.fila({ tipo: 'puede', tema: 'dia', valor: 'dom' }, { grupo_wa: 'G', votante: 'v_a', t: T })];
caso('«yo tampoco» repite solo el no de la otra persona', fmt(S.extraer('yo tampoco', { previas, votante: 'v_b', ahora: T5 })) === 'no_puede:dia:sab');
caso('«yo también» repite todo lo de la otra persona', fmt(S.extraer('yo también', { previas, votante: 'v_b', ahora: T5 })) === 'no_puede:dia:sab puede:dia:dom');
caso('«yo tampoco» de la misma persona no copia', S.extraer('yo tampoco', { previas, votante: 'v_a', ahora: T5 }).length === 0);
caso('«yo tampoco» pasados 15 min no copia', S.extraer('yo tampoco', { previas, votante: 'v_b', ahora: T30 }).length === 0);

// Filas, reducción y resumen
const f = S.fila({ tipo: 'no_puede', tema: 'dia', valor: 'sab' }, { grupo_wa: 'G', grupo_id: 'g_00000000aa', votante: 'v_a', t: T });
caso('fila sin texto y con vencimiento a 24 h', !('texto' in f) && Date.parse(f.vence) - Date.parse(f.t) === 24 * 3600e3 && f.v === '1');
const filas = [f,
  S.fila({ tipo: 'puede', tema: 'dia', valor: 'sab' }, { grupo_wa: 'G', votante: 'v_a', t: T5 }),        // la misma persona cambia: manda la última
  S.fila({ tipo: 'no_puede', tema: 'dia', valor: 'sab' }, { grupo_wa: 'G', votante: 'v_b', t: T5 }),
  S.fila({ tipo: 'flexible', tema: 'plan', valor: 'si' }, { grupo_wa: 'G', votante: 'v_c', t: T5 }),
  S.fila({ tipo: 'pregunta', tema: 'hora', valor: '?' }, { grupo_wa: 'G', votante: 'v_c', t: T5 }),
  S.fila({ tipo: 'pregunta', tema: 'hora', valor: '?' }, { grupo_wa: 'G', votante: 'v_c', t: T5 })];
const res = S.resumen(filas, { ahora: T30 });
caso('la última manda por persona y tema', res.dia.sab.puede === 1 && res.dia.sab.no_puede === 1, res.dia);
caso('flexibles y preguntas (todas) en conteos', res.flexibles === 1 && res.preguntas.hora === 2 && res.personas_con_senal === 3, res);
caso('el resumen no trae seudónimos', !JSON.stringify(res).includes('v_'));
caso('vencidas no cuentan', S.resumen(filas, { ahora: '2026-12-02T16:00:00.000Z' }).personas_con_senal === 0);
caso('desde: solo lo de la etapa', (() => { const r = S.resumen(filas, { ahora: T30, desde: T5 }); return r.dia.sab.no_puede === 1 && r.dia.sab.puede === 1 && r.personas_con_senal === 3; })());
caso('texto del aviso: solo conteos', S.texto(res) === 'Lo que va diciendo el parche: 1 no pueden el sábado; 1 pueden el sábado; 1 flexibles; 2 preguntas.', S.texto(res));
console.log(mal ? `✗ ${ok} de ${ok + mal}` : `✓ ${ok} casos de senales.js (banco de ${BANCO.length} frases, ficticias, n = 0)`);
process.exit(mal ? 1 : 0);
