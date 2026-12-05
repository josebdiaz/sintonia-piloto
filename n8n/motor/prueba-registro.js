#!/usr/bin/env node
// Prueba sin red de motor/registro.js (d3 y minutos de «Mago in»). Datos ficticios, n = 0: verificación técnica.
// Uso: node n8n/motor/prueba-registro.js — tiene que terminar en ✓.
'use strict';
const R = require('./registro.js');
let ok = 0, mal = 0;
const caso = (nombre, cond, extra) => { if (cond) ok++; else { mal++; console.log('✗', nombre, extra === undefined ? '' : JSON.stringify(extra)); } };
const T0 = '2026-12-05T20:00:00.000Z', T1 = '2026-12-05T20:25:00.000Z';

// Etapas
caso('etapa /opcion_2', R.etapaDe('/opcion_2') === 'votacion');
caso('etapa /confirmado (2/3)', R.etapaDe('/confirmado (2/3)') === 'confirmacion');
caso('etapa /checkpoint', R.etapaDe('/checkpoint') === 'dia');
caso('etapa /en_casa', R.etapaDe('/en_casa') === 'cierre');
caso('etapa /ingreso', R.etapaDe('/ingreso') === 'entrada');
caso('etapa rara', R.etapaDe('x') === 'otra');

// Causa provisional
caso('envio_fallido = error', R.causaProvisional('envio_fallido') === 'error');
caso('redactar_* = error', R.causaProvisional('redactar_tiempo') === 'error');
caso('corchetes_confirmado = error', R.causaProvisional('corchetes_confirmado') === 'error');
caso('pidio_humano = humano', R.causaProvisional('pidio_humano') === 'humano');
caso('faltan_en_casa = diseño', R.causaProvisional('faltan_en_casa') === 'diseno');
caso('agenda_nivel_2 = diseño', R.causaProvisional('agenda_nivel_2') === 'diseno');
caso('no_entendido = por clasificar', R.causaProvisional('no_entendido') === 'por_clasificar');
caso('Config mueve un código a error', R.causaProvisional('no_entendido', { codigos_error: 'no_entendido' }) === 'error');
caso('Config mueve un código a diseño', R.causaProvisional('envio_fallido', { codigos_diseno: 'envio_fallido' }) === 'diseno');

// Abrir
const a = R.abrir({ plan_id: 'P-1', motivo: 'm', codigo: 'envio_fallido' }, { form_url: 'https://ejemplo.invalid/form/e15-cerrar-escalamiento' }, T0, 'ab12');
caso('abre con id', a.abre && /^e_[0-9a-z]+$/.test(a.fila.esc_id), a);
caso('sufijo con enlace y código', a.sufijo.includes('?esc_id=' + a.fila.esc_id) && a.sufijo.includes('posible falla'), a.sufijo);
caso('sufijo sin corchetes', !/[\[\]]/.test(a.sufijo));
const sinUrl = R.abrir({ codigo: 'pidio_humano' }, {}, T0, 'cd34');
caso('sin form_url nombra el formulario', sinUrl.sufijo.includes('«Cerrar escalamiento»') && !sinUrl.sufijo.includes('posible falla'));
caso('pausa_* no abre', R.abrir({ codigo: 'pausa_sigue' }, {}, T0).abre === false);
caso('grupo_pausado no abre', R.abrir({ codigo: 'grupo_pausado_urgente' }, {}, T0).abre === false);
caso('parada_supera no abre', R.abrir({ codigo: 'parada_supera' }, {}, T0).abre === false);
caso('motivo recortado a 300', R.abrir({ codigo: 'x', motivo: 'a'.repeat(500) }, {}, T0).fila.motivo.length === 300);

// Formulario
const f = (o) => R.leerFormulario(Object.assign({ 'Causa': 'El motor falló (no entendió, se trabó o salió mal)', 'Minutos que le dedicaste': '12', 'Tu alias': 'Kathe 300' }, o));
caso('formulario con código', f({ esc_id: a.fila.esc_id }).ok && f({ esc_id: a.fila.esc_id }).causa === 'motor_fallo');
caso('alias sin números', f({ esc_id: a.fila.esc_id }).quien === 'Kathe');
caso('código inválido', f({ esc_id: 'hola' }).error === 'codigo_invalido');
caso('sin código ni grupo', f({}).error === 'sin_codigo');
caso('sin causa', f({ esc_id: a.fila.esc_id, 'Causa': '' }).error === 'sin_causa');
caso('minutos fuera de rango', f({ esc_id: a.fila.esc_id, 'Minutos que le dedicaste': '-3' }).error === 'minutos_invalidos');
caso('minutos con coma', f({ esc_id: a.fila.esc_id, 'Minutos que le dedicaste': '7,6' }).minutos === '8');
caso('con grupo y sin aviso = nueva', f({ 'Código del grupo': 'g_0A1B2C3D4E', 'Causa': 'Corregí o retiré un mensaje del motor' }).nueva === true);
caso('causa por su cuenta', R.causaDe('La persona pidió HUMANO por su cuenta') === 'por_su_cuenta');
caso('causa por diseño', R.causaDe('Por diseño (este paso lo hace una persona)') === 'por_diseno');

// Cerrar
const c1 = R.cerrar(a.fila, f({ esc_id: a.fila.esc_id }), T1);
caso('cierra con minutos de reloj', c1.ok && c1.fila.minutos_reloj === '25' && c1.fila.minutos === '12' && c1.error_d3, c1);
const c2 = R.cerrar(c1.fila, f({ esc_id: a.fila.esc_id, 'Causa': 'Por diseño (este paso lo hace una persona)' }), T1);
caso('volver a cerrar corrige', c2.ok && c2.fila.causa === 'por_diseno' && c2.mensaje.includes('corregido') && !c2.error_d3, c2.mensaje);
caso('cerrar sin fila falla', R.cerrar(null, f({ esc_id: a.fila.esc_id }), T1).error === 'no_existe');
const c3 = R.cerrar(null, f({ 'Código del grupo': 'g_0a1b2c3d4e', 'Causa': 'Corregí o retiré un mensaje del motor' }), T1);
caso('corrección sin aviso crea fila', c3.ok && c3.nueva && c3.fila.grupo_id === 'g_0a1b2c3d4e' && c3.fila.codigo === 'formulario' && c3.error_d3, c3);

// esError
caso('con causa manda la causa', R.esError({ causa: 'por_su_cuenta', codigo: 'envio_fallido' }).error === false);
caso('sin causa: provisional por código', R.esError({ codigo: 'envio_fallido' }).error === true && R.esError({ codigo: 'envio_fallido' }).provisional);
caso('humano sin causa no es error', R.esError({ codigo: 'pidio_humano' }).error === false);

caso('v0.2 el aviso del pulso (d6) no abre escalamiento', R.abrir({ plan_id: 'p', motivo: 'm', codigo: 'pulso_mago' }, {}).abre === false);
// delGrupo (v0.3, hallazgo D del 4/12): el aviso sin plan toma el plan vivo de su grupo
{
  const WA = '120363000000000000@g.us', OTRO = WA.replace('0@', '7@'), NADA = WA.replace('0@', '9@');   // JID ficticios (el de ejemplo y dos derivados)
  const PL = [{ plan_id: 'pl_aaaaaaaaaa', grupo_wa: WA, estado: 'cerrado', t_publicado: '2026-12-01T10:00:00Z' },
    { plan_id: 'pl_bbbbbbbbbb', grupo_wa: WA, estado: 'votando', t_publicado: '2026-12-04T16:12:30Z' },
    { plan_id: 'pl_cccccccccc', grupo_wa: OTRO, estado: 'votando', t_publicado: '2026-12-04T17:00:00Z' }];
  const GR = [{ grupo_wa: WA, grupo_id: 'g_0000000001' }];
  const r = R.delGrupo(WA, PL, GR);
  caso('aviso sin plan toma el plan vivo del grupo', r.plan_id === 'pl_bbbbbbbbbb' && r.grupo_id === 'g_0000000001', r);
  caso('sin plan vivo toma el último del grupo', R.delGrupo(WA, [PL[0]], GR).plan_id === 'pl_aaaaaaaaaa');
  caso('sin grupo_wa: vacío', R.delGrupo('', PL, GR).plan_id === '' && R.delGrupo('', PL, GR).grupo_id === '');
  caso('grupo sin filas: vacío', R.delGrupo(NADA, PL, GR).plan_id === '');
  const a = R.abrir({ plan_id: '' || r.plan_id, grupo_id: r.grupo_id, motivo: 'x', codigo: 'no_entendido' }, {});
  caso('el escalamiento queda con plan y grupo', a.fila.plan_id === 'pl_bbbbbbbbbb' && a.fila.grupo_id === 'g_0000000001', a.fila);
}
console.log(mal ? '✗ ' + mal + ' de ' + (ok + mal) : '✓ ' + ok + ' casos (registro.js v' + R.version + ')');
process.exit(mal ? 1 : 0);
