const test = require('node:test');
const assert = require('node:assert');
process.env.DB_PATH = require('node:path').join(require('node:os').tmpdir(), `apoyos-croma-${process.pid}.db`);
process.env.HASH_SALT = process.env.HASH_SALT || 'sal-de-prueba';
const store = require('../src/db');
const bot = require('../src/bot/flujo');
const fuentes = require('../src/fuentes');
const banco = require('../src/datos/banco-ficticio.json');
require('../scripts/cargar-banco');
const hablar = (tel, ...t) => t.map(x => bot.procesar({ usuario: 'u' + tel, telefono: tel, texto: x })).pop();
const todo = r => r.map(m => m.cuerpo).join('\n');

test('las cifras del bot son las oficiales de Croma, con fuente y corte', () => {
  const r = todo(hablar('3000000001', 'hola', '3', '2'));
  assert.match(r, /5\.694 de 8\.792 hogares ya cobraron/);
  assert.match(r, /corte 7-oct/);
  assert.match(r, /publicación 11375/);
  assert.match(r, /4\.020 vendedores aprobados; no hay cifra oficial/);
  assert.doesNotMatch(r, /comerciantes registrados/); // ya no usa la base de prueba
});

test('los totales de datos-reales cuadran con sus filas', () => {
  const D = fuentes.datos(); const P = Object.fromEntries(D.programas.map(p => [p.id, p]));
  assert.equal(P['cali-rud'].pagados + P['cali-rud'].aprobados_sin_pago + P['cali-rud'].inscritos, P['cali-rud'].registrados);
  assert.equal(P['cali-rud'].registrados + P['pei-ungrd'].registrados, D.totales.registrados_hogares);
  assert.equal(P['cali-rud'].pagados + P['pei-ungrd'].pagados, D.totales.pagados_hogares);
});

test('banco INVENTADO: cargado y marcado como ficticio', () => {
  assert.match(banco.AVISO, /INVENTADOS/);
  for (const p of banco.personas) assert.equal(store.registrosPorCedula(p.cedula).length, 1, p.cedula);
});

test('consulta por cédula desde el teléfono registrado (entregado y por cobrar)', () => {
  const ent = todo(hablar('3005550105', 'hola', '1', '1144000005'));
  assert.match(ent, /✅ 4\. Entrega: \d/);
  assert.match(ent, /ya la recibió/);
  const pend = todo(hablar('3005550103', 'hola', '1', '1088000003'));
  assert.match(pend, /asignado|cobr/i);
});

test('cruce interno: teléfono con dos cédulas queda en revisión', () => {
  const r = store.registrosPorCedula('1088000011')[0];
  assert.equal(r.estado, 'en_revision');
});
