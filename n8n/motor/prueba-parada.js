#!/usr/bin/env node
// Prueba sin red de motor/parada.js (parada de E1.5 al 40 %, d3 = B). Datos ficticios, n = 0: verificación técnica.
// Uso: node n8n/motor/prueba-parada.js — tiene que terminar en ✓.
'use strict';
global.REGISTRO = require('./registro.js');
const P = require('./parada.js');
let ok = 0, mal = 0;
const caso = (nombre, cond, extra) => { if (cond) ok++; else { mal++; console.log('✗', nombre, extra === undefined ? '' : JSON.stringify(extra)); } };
const AT = '@';  // armado por partes para que no parezca un correo
const GA = 'g_aaaaaaaaaa', GB = 'g_bbbbbbbbbb', GP = 'g_0a1b2c3d4e';
const grupos = [{ grupo_wa: 'A' + AT + 'g.us', grupo_id: GA }, { grupo_wa: 'B' + AT + 'g.us', grupo_id: GB }, { grupo_wa: 'P' + AT + 'g.us', grupo_id: GP }];
const cfg = { umbral: '0.4', grupos_contados: GA + ',' + GB, pausar: 'true' };
const acc = (plan, n, resultado) => Array.from({ length: n }, () => ({ plan_id: plan, resultado: resultado || 'enviado', tipo: '/opcion_1' }));
const esc = (plan, codigo, causa) => ({ plan_id: plan, codigo, causa: causa || '', t_cierre: causa ? 'x' : '' });
const base = (o) => Object.assign({ grupos, cfg, ahora: '2026-12-06T02:00:00Z', previas: [], encuestas: [], entradas: [],
  planes: [{ plan_id: 'PA', grupo_wa: 'A' + AT + 'g.us', estado: 'confirmado', t_confirmado: '2026-12-05T20:00:00Z' }, { plan_id: 'PB', grupo_wa: 'B' + AT + 'g.us', estado: 'votando' }],
  acciones: acc('PA', 6).concat(acc('PB', 4)), escalamientos: [] }, o);

let r = P.evaluar(base({ cfg: Object.assign({}, cfg, { grupos_contados: '' }) }));
caso('sin grupos contados no calcula', !r.calcula && r.motivo === 'sin_grupos_contados');

r = P.evaluar(base());
caso('etapa votación nueva, sin errores', r.filas.length === 1 && r.filas[0].etapa === 'votacion' && r.filas[0].supera === 'false' && r.filas[0].n_acciones === '10', r);
caso('sin parada no pausa ni avisa', !r.pausar.length && !r.aviso);

r = P.evaluar(base({ previas: [{ plan_id: 'PA', etapa: 'votacion' }] }));
caso('etapa ya evaluada no se repite', r.motivo === 'sin_etapas_nuevas' && !r.filas.length);

// 4 errores / 10 = 40 %: no supera (la regla es «supera»)
r = P.evaluar(base({ escalamientos: [esc('PA', 'envio_fallido'), esc('PA', 'x', 'motor_fallo'), esc('PB', 'y', 'corregi_mensaje'), esc('PB', 'sin_grupo')] }));
caso('40 % exacto no supera', r.filas[0].supera === 'false' && r.filas[0].n_errores === '4', r.filas);

// 5 / 10 = 50 %: supera, pausa los dos grupos contados (alcance global), no el de prueba
r = P.evaluar(base({ escalamientos: [esc('PA', 'envio_fallido'), esc('PA', 'x', 'motor_fallo'), esc('PB', 'y', 'corregi_mensaje'), esc('PB', 'sin_grupo'), esc('PA', 'redactar_tiempo')] }));
caso('50 % supera y pausa', r.filas[0].supera === 'true' && r.filas[0].accion === 'pausar' && r.pausar.length === 2, r);
caso('no pausa el grupo de prueba', !r.pausar.some((g) => g.grupo_id === GP));
caso('aviso con conteos y sin corchetes', /5 de 10 acciones \(50 %\)/.test(r.aviso) && !/[\[\]]/.test(r.aviso) && r.codigo_aviso === 'parada_supera', r.aviso);
caso('aviso cuenta los provisionales', /3 sin causa del formulario/.test(r.aviso), r.aviso);

// Causas que no cuentan
r = P.evaluar(base({ escalamientos: Array.from({ length: 8 }, () => esc('PA', 'pidio_humano')).concat([esc('PA', 'faltan_en_casa'), esc('PA', 'no_entendido'), esc('PA', 'envio_fallido', 'por_diseno')]) }));
caso('HUMANO, diseño y por clasificar no cuentan', r.filas[0].n_errores === '0' && r.resumen.por_clasificar === 1, r.resumen);

// Frenados y escalamientos de otros grupos no cuentan
r = P.evaluar(base({ acciones: acc('PA', 2).concat(acc('PA', 20, 'frenado')), escalamientos: [esc('PA', 'envio_fallido')].concat(Array.from({ length: 9 }, () => ({ grupo_id: GP, codigo: 'envio_fallido' }))) }));
caso('frenados fuera de la base, prueba fuera del error', r.filas[0].n_acciones === '2' && r.filas[0].n_errores === '1' && r.filas[0].supera === 'true', r.filas);

// Votos de encuestas nativas entran a la base
r = P.evaluar(base({ acciones: acc('PA', 2), encuestas: [{ encuesta_id: 'E1', plan_id: 'PA', grupo_wa: 'A' + AT + 'g.us' }],
  entradas: [{ accion: 'voto_encuesta', encuesta_id: 'E1' }, { accion: 'voto_encuesta', encuesta_id: 'E1' }, { accion: 'voto_encuesta', encuesta_id: 'OTRA' }, { accion: 'evento', encuesta_id: 'E1' }],
  escalamientos: [esc('PA', 'envio_fallido'), esc('PA', 'sin_grupo')] }));
caso('votos nativos en la base', r.filas[0].n_acciones === '4' && r.filas[0].supera === 'true', r.filas);   // 2 / 4 = 50 %

// v0.2 · cuadre de votos (dec. equipo, 29/11): los votos siguen en la base y los mal leídos suman error sin escalar
const ENC = [{ encuesta_id: 'E1', plan_id: 'PA', grupo_wa: 'A' + AT + 'g.us', opciones: JSON.stringify(['Parque', 'Cine', 'Ninguna me sirve']) }];
const cnt = (o) => JSON.stringify(Object.keys(o).map((k) => ({ opcion: k, n: o[k] })));
const v = (hora, votante, ops, agg, nv) => ({ accion: 'voto_encuesta', encuesta_id: 'E1', hora, votante, opciones: JSON.stringify(ops),
  conteos: agg ? cnt(agg) : '', n_votantes: nv === undefined ? '' : String(nv) });
const conVotos = (entradas, o) => base(Object.assign({ acciones: acc('PA', 4), encuestas: ENC, entradas }, o || {}));
let q;

r = P.evaluar(conVotos([v('t1', 's1', ['Parque'], { Parque: 1 }, 1), v('t2', 's2', ['Cine'], { Parque: 1, Cine: 1 }, 2), v('t3', 's1', ['Cine'], { Cine: 2 }, 2)]));
caso('cuadre: votos que cuadran (con cambio de voto) entran a la base sin error', r.filas[0].n_acciones === '7' && r.filas[0].n_errores === '0' && r.resumen.votos_mal_leidos === 0, r.resumen);

r = P.evaluar(conVotos([v('t1', 's1', ['Parque'], { Parque: 1 }, 1), v('t3', 's3', ['Parque'], { Parque: 3 }, 3)]));
caso('cuadre: fila perdida (WhatsApp cuenta 3, el motor 2) es voto mal leído', r.filas[0].n_errores === '1' && r.resumen.votos_no_cuadran === 1, r.resumen);

r = P.evaluar(conVotos([v('t1', 's1', ['Parque'], { Parque: 1 }, 1), v('t1', 's1', ['Parque'], { Parque: 1 }, 1)]));
caso('cuadre: fila repetida no descuadra (último voto por seudónimo)', r.filas[0].n_errores === '0' && r.filas[0].n_acciones === '6', r.resumen);

r = P.evaluar(conVotos([v('t1', 's1', ['3f9a…huella'], null)]));
caso('cuadre: opción que no está en la encuesta es voto mal leído', r.filas[0].n_errores === '1' && r.resumen.votos_no_reconocidos === 1, r.resumen);

r = P.evaluar(conVotos([v('t1', 's1', ['Parque'], { Parque: 2 }, 2), v('t1', 's2', ['Parque'], { Parque: 2 }, 2)]));
caso('cuadre: votos del mismo segundo se comparan juntos', r.filas[0].n_errores === '0', r.resumen);

r = P.evaluar(conVotos([v('t1', 's1', ['Parque'], { Parque: 1 }, 2)]));
caso('cuadre: n_votantes distinto es voto mal leído', r.filas[0].n_errores === '1', r.resumen);

r = P.evaluar(conVotos([v('t1', 's1', [], { }, 0), v('t2', 's2', ['Cine'], { Cine: 1 }, 1)]));
caso('cuadre: quitar todos los votos cuadra', r.filas[0].n_errores === '0', r.resumen);

r = P.evaluar(conVotos([{ accion: 'voto_encuesta', encuesta_id: 'E1', hora: 't1', conteos: cnt({ Parque: 5 }), n_votantes: '5' }]));
caso('cuadre: fila solo con agregado entra a la base y no se compara', r.filas[0].n_acciones === '5' && r.filas[0].n_errores === '0', r.resumen);

r = P.evaluar(conVotos([{ accion: 'escalar', motivo: 'voto_sin_descifrar', encuesta_id: 'E1' }, { accion: 'escalar', motivo: 'no_entendido', encuesta_id: 'E1' }]));
caso('voto sin descifrar entra a la base (su error viene del escalamiento)', r.filas[0].n_acciones === '5', r.filas);

r = P.evaluar(conVotos([Object.assign(v('t1', 's1', ['Parque'], { Parque: 9 }, 9), { encuesta_id: 'DE_ALGUIEN' })]));
caso('voto en encuesta que no mandó el motor no entra', r.filas[0].n_acciones === '4' && r.filas[0].n_errores === '0', r.filas);

r = P.evaluar(conVotos([v('t1', 's1', ['Parque'], { Parque: 3 }, 3)], { cfg: Object.assign({}, cfg, { cuadre_votos: 'false' }) }));
caso('cuadre_votos = false: solo base', r.filas[0].n_acciones === '5' && r.filas[0].n_errores === '0', r.filas);

r = P.evaluar(conVotos([v('t1', 's1', ['Parque'], { Parque: 3 }, 3), v('t2', 's2', ['x'], null)], { acciones: acc('PA', 1), escalamientos: [esc('PA', 'envio_fallido')] }));
caso('aviso cuenta los votos mal leídos', r.filas[0].supera === 'true' && /2 votos mal leídos/.test(r.aviso), r.aviso);

q = P.cuadre([v('t2', 's1', ['Cine'], { Cine: 1 }, 1), v('t1', 's1', ['Parque'], { Parque: 1 }, 1)], ['Parque', 'Cine']);
caso('cuadre ordena por hora antes de comparar', q.malos === 0 && q.base === 2, q);

// v0.4 · conteo por votante (prueba del equipo del 4/12, n = 1): Evolution 2.3.8 manda en cada fila solo el voto de quien votó
const O4 = ['Tacos', 'Billar', 'Trivia', 'Cualquiera me sirve', 'Ninguna me sirve'];
const c4 = (sel) => Object.fromEntries(O4.map((o) => [o, sel.includes(o) ? 1 : 0]));
const v4 = (h, s, sel) => v(h, s, sel, c4(sel), 1);
const filas4 = [v4('t01', 'A', ['Tacos']), v4('t02', 'A', ['Tacos', 'Cualquiera me sirve']), v4('t03', 'A', ['Tacos']),
  v4('t04', 'A', ['Tacos', 'Cualquiera me sirve']), v4('t05', 'A', ['Tacos']), v4('t06', 'A', ['Tacos', 'Trivia']),
  v4('t07', 'K', ['Billar']), v4('t08', 'K', ['Billar', 'Trivia']), v4('t09', 'T', ['Trivia'])];
q = P.cuadre(filas4, O4);
caso('v0.4: conteo por votante con 3 votantes y cambios de voto cuadra (forma del 4/12)', q.malos === 0 && q.base === 9, q);
q = P.cuadre([v('t1', 'A', ['Tacos'], c4(['Billar']), 1)], O4);
caso('v0.4: conteo por votante distinto de la selección es voto mal leído', q.malos === 1 && q.no_cuadra === 1, q);
q = P.cuadre([v('t1', 'A', ['Tacos'], c4(['Tacos', 'Billar']), 1)], O4);
caso('v0.4: conteo por votante con una opción de más es voto mal leído', q.malos === 1, q);
q = P.cuadre([v('t1', 'A', ['Tacos'], { Tacos: 2 }, 1)], O4);
caso('v0.4: un solo votante con n = 2 es voto mal leído', q.malos === 1, q);
q = P.cuadre([v('t1', 'A', ['Tacos'], c4(['Tacos'])), v('t2', 'K', ['Billar'], c4(['Billar']))], O4);
caso('v0.4: sin n_votantes y conteos de 0 o 1 se lee como conteo por votante', q.malos === 0, q);
q = P.cuadre([v4('t1', 'A', ['Tacos']), v('t2', 'K', ['Billar'], { Tacos: 1, Billar: 1 }, 2), v('t3', 'T', ['Trivia'], { Tacos: 1, Billar: 1 }, 2)], O4);
caso('v0.4: conteo total sigue comparándose con el total del motor (falta un votante)', q.malos === 1, q);
q = P.cuadre([v4('t1', 'A', []), v4('t2', 'K', ['Billar'])], O4);
caso('v0.4: quitar el voto con conteo por votante cuadra', q.malos === 0, q);

// Alcance por grupo
r = P.evaluar(base({ cfg: Object.assign({}, cfg, { alcance: 'grupo' }), escalamientos: [esc('PA', 'envio_fallido'), esc('PA', 'sin_grupo'), esc('PA', 'marca_fallida')] }));
caso('alcance grupo: 3 / 6 en A supera y pausa solo A', r.filas[0].alcance === GA && r.filas[0].supera === 'true' && r.pausar.length === 1 && r.pausar[0].grupo_id === GA, r);

// pausar = false: solo avisa
r = P.evaluar(base({ cfg: Object.assign({}, cfg, { pausar: 'false' }), acciones: acc('PA', 1), escalamientos: [esc('PA', 'envio_fallido')] }));
caso('pausar false avisa sin pausar', r.filas[0].accion === 'avisar' && !r.pausar.length && /sigue enviando/.test(r.aviso));

// Ya en pausa por parada: no la vuelve a pedir
r = P.evaluar(base({ grupos: grupos.map((g) => Object.assign({}, g, { pausa: 'true', pausa_motivo: 'parada' })), acciones: acc('PA', 1), escalamientos: [esc('PA', 'envio_fallido')] }));
caso('ya pausados por parada', !r.pausar.length && /ya estaban en pausa/.test(r.aviso));

// Etapas
caso('etapas de un plan completo', P.etapas({ t_confirmado: 'x', salida_enviada: 'x', w4_fin: 'x', aviso_casa_enviado: 'x' }).join() === 'votacion,confirmacion,dia,cierre');
caso('plan caído cierra votación y cierre', P.etapas({ estado: 'caido' }).join() === 'votacion,cierre');
caso('sin base no supera', P.evaluar(base({ acciones: [], escalamientos: [esc('PA', 'envio_fallido')] })).filas[0].supera === 'false');

// ── v0.3 · d3 aprobada por Néstor (29/11): Config fija, mínimo de acciones vacío ──
const D3OK = { d3: 'nestor_29_11', umbral: '0.40', supera: 'mayor_que', alcance: 'global', calculo: 'etapa_acumulado', cuadre_votos: 'true',
  dudosos: 'no_cuentan', minimo_acciones: '', grupos_contados: GA + ',' + GB, pausar: 'true' };
caso('v0.3 la Config aprobada valida', P.validarD3(D3OK).ok, P.validarD3(D3OK));
for (const [k, v] of [['umbral', '0.5'], ['umbral', ''], ['supera', 'mayor_o_igual'], ['alcance', 'grupo'], ['calculo', 'final'], ['cuadre_votos', 'false'], ['dudosos', 'cuentan'], ['minimo_acciones', 'diez']]) {
  const rr = P.evaluar(base({ cfg: Object.assign({}, D3OK, { [k]: v }) }));
  caso('v0.3 Config fuera de d3 (' + k + ' = ' + v + ') no calcula y avisa', !rr.calcula && rr.motivo === 'config_fuera_de_d3' && rr.codigo_aviso === 'parada_config' && rr.aviso.includes(k) && !rr.pausar.length, rr);
}
const ESC4 = [esc('PA', 'envio_fallido'), esc('PA', 'x', 'motor_fallo'), esc('PB', 'y', 'corregi_mensaje'), esc('PB', 'sin_grupo')];
r = P.evaluar(base({ cfg: D3OK, escalamientos: ESC4 }));
caso('v0.3 con la Config aprobada, 4 de 10 = 40 % no para (mayor que)', r.calcula && r.filas[0].supera === 'false' && r.filas[0].umbral === '0.4', r);
r = P.evaluar(base({ cfg: D3OK, escalamientos: ESC4.concat([esc('PA', 'z', 'motor_fallo')]) }));
caso('v0.3 5 de 10 supera y pausa los dos grupos (global)', r.motivo === 'supera' && r.pausar.length === 2, r);
r = P.evaluar(base({ cfg: Object.assign({}, D3OK, { minimo_acciones: '20' }), escalamientos: ESC4.concat([esc('PA', 'z', 'motor_fallo')]) }));
caso('v0.3 con mínimo 20 y base 10: se anota bajo_minimo, no para', r.motivo === 'bajo_umbral' && r.filas[0].accion === 'bajo_minimo' && r.filas[0].supera === 'false' && !r.pausar.length, r);
r = P.evaluar(base({ cfg: Object.assign({}, D3OK, { grupos_contados: '' }) }));
caso('v0.3 grupos_contados vacío no calcula (como hoy en el repo)', !r.calcula && r.motivo === 'sin_grupos_contados');
caso('v0.3 sin d3 en Config sigue como v0.2 (las pruebas viejas no cambian)', P.evaluar(base({ cfg: Object.assign({}, cfg, { alcance: 'grupo' }) })).calcula === true);
console.log(mal ? '✗ ' + mal + ' de ' + (ok + mal) : '✓ ' + ok + ' casos (parada.js v' + P.version + ')');
process.exit(mal ? 1 : 0);
