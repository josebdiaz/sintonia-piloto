// Prueba de n8n/motor/pausa.js sin red. Datos ficticios. n = 0: verificación técnica. Casos PZ de n8n/PAUSA-grupo.md §8 que se pueden ver sin WhatsApp.
// Uso: node n8n/motor/prueba-pausa.js → tiene que terminar en ✓
const AT = '@';  // armado por partes para que no parezca un correo
const P = require('./pausa.js');
const G = { grupo_wa: 'GRUPO_FICTICIO' + AT + 'g.us', grupo_id: 'g_0a1b2c3d4e' };
const T0 = '2026-11-29T20:00:00.000Z';   // 15:00 en Bogotá
const ON = { pausa_por_grupo: 'true' };
const pausado = (extra) => Object.assign({}, G, { pausa: true, pausa_desde: T0, pausa_motivo: 'mano', pausa_por: 'kathe', pausa_aviso: T0, pausa_frenados: '[]' }, extra || {});
const mas = (min) => new Date(Date.parse(T0) + min * 60000).toISOString();
const sinNumeros = (s) => !/\d{7,}|@g\.us|@s\.whatsapp/.test(JSON.stringify(s));

const casos = [
  ['interruptor apagado: no frena aunque haya pausa', () => P.frenar(pausado(), { paso: '/recordatorio' }, { pausa_por_grupo: 'false' }), (r) => r.frenar === false],
  ['sin fila del grupo: no frena', () => P.frenar(null, { paso: '/recordatorio' }, ON), (r) => r.frenar === false],
  ['grupo sin pausa: no frena (PZ2)', () => P.frenar(Object.assign({}, G, { pausa: '' }), { paso: '/recordatorio' }, ON), (r) => r.frenar === false],
  ['PZ1 pausa y recordatorio: se frena y avisa', () => P.frenar(pausado(), { paso: '/recordatorio', texto: 'Faltan 2 votos' }, ON, mas(5)),
    (r) => r.frenar && !r.urgente && r.codigo_aviso === 'grupo_pausado' && r.aviso.includes('g_0a1b2c3d4e') && r.aviso.includes('/recordatorio') && r.aviso.includes('15:05')
      && !r.aviso.includes('Faltan') && JSON.parse(r.fila_grupo.pausa_frenados).length === 1],
  ['pausa como texto «true» también cuenta', () => P.frenar(pausado({ pausa: 'true' }), { paso: '/hoy' }, ON), (r) => r.frenar],
  ['PZ6 /en_casa frenado → urgente', () => P.frenar(pausado(), { paso: '/en_casa' }, ON), (r) => r.frenar && r.urgente && r.codigo_aviso === 'grupo_pausado_urgente' && r.aviso.startsWith('URGENTE')],
  ['un texto con 123 → urgente', () => P.frenar(pausado(), { paso: '/salida', texto: 'Si pasa algo, llamen al 123.' }, ON), (r) => r.urgente],
  ['un precio con 1234 no es urgente', () => P.frenar(pausado(), { paso: '/opciones', texto: 'Aprox. $1234' }, ON), (r) => !r.urgente],
  ['frenados se acumulan y se quedan en 20', () => { let g = pausado(); for (let i = 0; i < 25; i++) g = Object.assign(g, P.frenar(g, { paso: '/p' + i }, ON).fila_grupo); return P.frenados(g); },
    (fr) => fr.length === 20 && fr[19].paso === '/p24'],
  ['parada pausa con motivo parada y por motor', () => P.cambio(Object.assign({}, G, { pausa: '' }), { accion: 'pausar', motivo: 'parada', por: 'x' }, T0),
    (r) => r.cambia && r.fila_grupo.pausa_motivo === 'parada' && r.fila_grupo.pausa_por === 'motor' && r.codigo_aviso === 'pausa_parada' && /umbral de la parada/.test(r.aviso || '')],
  ['frenados ilegibles = lista vacía', () => P.frenados(pausado({ pausa_frenados: 'no-json' })), (fr) => Array.isArray(fr) && fr.length === 0],
  // ── cambio ──
  ['PZ3 HUMANO pausa (pausa.P1 = a)', () => P.cambio(Object.assign({}, G), { accion: 'pausar', motivo: 'humano' }, T0),
    (r) => r.cambia && r.fila_grupo.pausa === true && r.fila_grupo.pausa_motivo === 'humano' && r.fila_grupo.pausa_por === 'motor' && r.aviso.includes('HUMANO')
      && r.fila_entrada.motivo === 'pausar:humano' && r.fila_entrada.grupo_id === 'g_0a1b2c3d4e' && r.fila_entrada.accion === 'pausa'],
  ['PZ4 mensaje propio pausa (pausa.P2 = a)', () => P.cambio(Object.assign({}, G), { accion: 'pausar', motivo: 'propio' }, T0),
    (r) => r.cambia && r.codigo_aviso === 'pausa_propio' && r.aviso.includes('teléfono de Sintonía')],
  ['pausar dos veces no cambia la hora ni el motivo', () => P.cambio(pausado(), { accion: 'pausar', motivo: 'humano' }, mas(30)), (r) => !r.cambia && r.ya && r.mensaje.includes('15:00')],
  ['a mano guarda el alias, sin números', () => P.cambio(Object.assign({}, G), { accion: 'pausar', motivo: 'mano', por: 'José 3001234567' }, T0),
    (r) => r.fila_grupo.pausa_por === 'José' && sinNumeros([r.aviso, r.mensaje, r.fila_entrada, r.fila_grupo.pausa_por])],
  ['motivo desconocido = mano', () => P.cambio(Object.assign({}, G), { accion: 'pausar', motivo: 'otro', por: 'kathe' }, T0), (r) => r.fila_grupo.pausa_motivo === 'mano'],
  ['pausa.P3 = a: reanudar solo a mano', () => P.cambio(pausado(), { accion: 'reanudar', motivo: 'humano' }, mas(10)), (r) => !r.cambia && r.error === 'solo_a_mano'],
  ['PZ7 reanudar lista los frenados y no reenvía', () => {
      let g = pausado(); g = Object.assign(g, P.frenar(g, { paso: '/recordatorio' }, ON, mas(5)).fila_grupo); g = Object.assign(g, P.frenar(g, { paso: '/en_casa' }, ON, mas(70)).fila_grupo);
      return P.cambio(g, { accion: 'reanudar', por: 'kathe' }, mas(95)); },
    (r) => r.cambia && r.fila_grupo.pausa === false && r.fila_grupo.pausa_frenados === '[]' && r.frenados.length === 2 && r.minutos === 95
      && r.aviso.includes('No se reenvió nada') && r.aviso.includes('/en_casa URGENTE 16:10') && r.aviso.includes('1,6 h') && r.fila_entrada.motivo === 'reanudar:mano:95min'],
  ['reanudar sin frenados lo dice', () => P.cambio(pausado(), { accion: 'reanudar', por: 'kathe' }, mas(20)), (r) => r.aviso.includes('No se frenó ningún paso') && r.aviso.includes('20 min')],
  ['reanudar un grupo sin pausa no cambia nada', () => P.cambio(Object.assign({}, G), { accion: 'reanudar' }, T0), (r) => !r.cambia && r.ya],
  ['grupo no encontrado', () => P.cambio(null, { accion: 'pausar' }), (r) => !r.cambia && r.error === 'grupo_no_encontrado'],
  ['acción inválida', () => P.cambio(G, { accion: 'borrar' }), (r) => !r.cambia && r.error === 'accion_invalida'],
  ['código raro no sale en el aviso', () => P.cambio({ grupo_wa: 'X' + AT + 'g.us', grupo_id: '57300' }, { accion: 'pausar', motivo: 'humano' }, T0), (r) => r.aviso.includes('sin código') && !r.aviso.includes('57300')],
  // ── aviso cada 2 h ──
  ['a 1 h 59 min no avisa', () => P.recordatorios([pausado()], mas(119)), (r) => r.length === 0],
  ['a las 2 h avisa y corre la hora del aviso', () => P.recordatorios([pausado(), Object.assign({}, G, { grupo_wa: 'OTRO' + AT + 'g.us' })], mas(120)),
    (r) => r.length === 1 && r[0].fila_grupo.pausa_aviso === mas(120) && r[0].aviso.includes('desde las 15:00') && r[0].aviso.includes('2 h') && r[0].codigo_aviso === 'pausa_sigue'],
  ['con un frenado urgente el recordatorio es urgente', () => P.recordatorios([pausado({ pausa_frenados: JSON.stringify([{ paso: '/en_casa', t: mas(10), urgente: true }]) })], mas(130)),
    (r) => r[0].codigo_aviso === 'pausa_sigue_urgente' && r[0].aviso.includes('1 paso frenado')],
  ['el siguiente recordatorio espera otras 2 h', () => P.recordatorios([pausado({ pausa_aviso: mas(120) })], mas(200)), (r) => r.length === 0],
  // ── formulario ──
  ['formulario: pausar con código', () => P.leerFormulario({ 'Código del grupo': ' G_0A1B2C3D4E ', 'Qué hacer': 'Pausar', 'Tu alias': 'Kathe' }),
    (r) => r.ok && r.grupo_id === 'g_0a1b2c3d4e' && r.accion === 'pausar' && r.motivo === 'mano' && r.por === 'Kathe'],
  ['formulario: reanudar', () => P.leerFormulario({ 'Código del grupo': 'g_0a1b2c3d4e', 'Qué hacer': 'Reanudar' }), (r) => r.ok && r.accion === 'reanudar' && r.por === 'sin_alias'],
  ['formulario: un JID no entra', () => P.leerFormulario({ 'Código del grupo': '120363000000000000@g.us', 'Qué hacer': 'Pausar' }), (r) => !r.ok && r.error === 'codigo_invalido'],
  ['formulario: sin acción', () => P.leerFormulario({ 'Código del grupo': 'g_0a1b2c3d4e' }), (r) => !r.ok && r.error === 'accion_invalida'],
  // ── PZ8 y utilidades ──
  ['PZ8 nada de lo que sale lleva números ni JID', () => { const g = pausado(); return [P.frenar(g, { paso: '/hoy', texto: 'Tel 3001234567' }, ON).aviso,
      P.cambio(g, { accion: 'reanudar', por: 'kathe' }, mas(10)).aviso, P.recordatorios([g], mas(200))[0].aviso, P.cambio(G, { accion: 'pausar', motivo: 'humano' }, T0).fila_entrada]; },
    (r) => sinNumeros(r)],
  ['límite de e15_enviados: 7 días', () => P.limiteEnviados(T0), (s) => s === '2026-11-22T20:00:00.000Z'],
  ['hora de Bogotá sin ICU', () => P.hhmm('2026-11-30T03:30:00.000Z'), (s) => s === '22:30'],
];
let malos = 0;
for (const [n, f, ok] of casos) {
  let r, bien; try { r = f(); bien = !!ok(r); } catch (e) { bien = false; r = e.stack; }
  if (!bien) { malos++; console.log('✗', n, '\n ', typeof r === 'string' ? r : JSON.stringify(r)); }
}
console.log(malos ? `✗ ${malos} de ${casos.length} fallaron` : `✓ ${casos.length} casos de pausa (ficticios, n = 0)`);
process.exit(malos ? 1 : 0);
