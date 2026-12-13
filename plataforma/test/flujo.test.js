const test = require('node:test');
const assert = require('node:assert');
process.env.DB_PATH = require('node:path').join(require('node:os').tmpdir(), `apoyos-test-${process.pid}.db`);
const store = require('../src/db');
const bot = require('../src/bot/flujo');

const hablar = (tel, ...textos) => textos.map(t => bot.procesar({ usuario: 'u' + tel, telefono: tel, texto: t })).pop();
const todo = r => r.map(m => m.cuerpo).join('\n');

test('registro completo por WhatsApp con números y botones', () => {
  hablar('3001112233', 'hola', '4', 'si', '3', 'Ana Prueba Ficticia', '1012345678', '2', 't_1', '4', '2', 'Comuna 20');
  const r = hablar('3001112233', 'ok');
  assert.match(todo(r), /Solicitud enviada a la \*Alcaldía de Cali/);
  const rad = todo(r).match(/\*(CLO-[A-Z0-9]{5})\*/)[1];
  const c = store.consultarPorRadicado(rad).c;
  assert.equal(c.ciudad, 'Cali');
  assert.equal(c.actividad, 'Vendedor estacionario');
  assert.equal(c.afectacion, 'Negocio o puesto');
  assert.equal(c.tenencia, 'Arriendo');
  assert.equal(c.personas_cargo, 4);
  assert.equal(c.fuente, 'solicitud_whatsapp');
  assert.match(c.entidad_destino, /Alcaldía de Cali/);
  assert.notEqual(c.doc_hash, '1012345678'); // la cédula no se guarda en claro
  assert.equal(store.descifrar(c.tel_cifrado), '3001112233');
});

test('cédula que no está en el censo: el bot ofrece la solicitud de inclusión', () => {
  let r = hablar('3015550000', 'hola', '1', '1099999999');
  assert.match(todo(r), /solicitud de inclusión/);
  r = hablar('3015550000', '1');
  assert.match(todo(r), /Acepta/);
  r = hablar('3017770000', 'No aparezco en el censo');
  assert.match(todo(r), /8 preguntas/);
});

test('misma cédula desde otro teléfono: el bot no deja registrar de nuevo', () => {
  const r = hablar('3109998877', 'hola', '4', 'si', '1', 'Ana Prueba F', '1012345678');
  assert.match(todo(r), /ya está registrada/);
});

test('duplicado entre fuentes (censo de otra ciudad) queda marcado', () => {
  const r = store.crearComerciante({ ciudad: 'Pereira', nombre: 'Ana Prueba Ficticia', cedula: '1012345678', actividad: 'Otro oficio', perdida: 'x', fuente: 'censo_pereira' });
  assert.equal(r.estado, 'posible_duplicado');
});

test('consulta, entrega y comprobante', () => {
  const c = store.db.prepare("SELECT * FROM comerciantes WHERE fuente='solicitud_whatsapp'").get();
  store.cambiarEstado(c.id, 'validada');
  const ap = store.asignarApoyo(c.id, { programa: 'Fondo Solidario Cali', tipo: 'Transferencia', monto: 800000 });
  store.entregarApoyo(ap.id, 'op');
  // Mismo teléfono del registro: responde directo con la cédula
  const r = hablar('3001112233', 'menu', '1', '1012345678');
  assert.match(todo(r), /✅ 4\. Entrega: /);
  assert.match(todo(r), /Comprobante FSC-\d+/);
  assert.match(todo(r), /más de un censo/); // también está en el censo de Pereira
  // Otro teléfono: exige el nombre
  const r2 = hablar('3000000000', 'menu', '1', '1012345678', 'Pedro Gomez');
  assert.match(todo(r2), /no coincide/);
  const r3 = hablar('3000000000', 'Ana Prueba');
  assert.match(todo(r3), /Fondo Solidario Cali · \$800\.000/);
  // Paso 5: la persona confirma que la recibió
  const r5 = hablar('3000000000', '1');
  assert.match(todo(r5), /Verificación/);
  assert.ok(store.db.prepare("SELECT 1 FROM bitacora WHERE tipo = 'confirmacion'").get());
  // Cédula que no está en ningún censo
  const r4 = hablar('3000000000', 'menu', '1', '99887766');
  assert.match(todo(r4), /No encontramos esa cédula/);
});

test('reporte anónimo y cifras', () => {
  const r = hablar('3005556666', 'menu', '2', '2', '1', 'Me pidieron 50 mil para inscribirme');
  assert.match(todo(r), /REP-/);
  const r2 = hablar('3005556666', '3', 'Cali');
  assert.match(todo(r2), /18\.012 de 45\.140 hogares ya cobraron/);
});

test('bitácora encadenada detecta alteraciones', () => {
  assert.equal(store.verificarBitacora().ok, true);
  store.db.prepare("UPDATE bitacora SET detalle = '{\"monto\":1}' WHERE tipo = 'apoyo_entregado'").run();
  assert.equal(store.verificarBitacora().ok, false);
});

test('similitud de nombres', () => {
  assert.ok(store.similitud('José Gómez Rojas', 'Jose Gomez Roja') > 0.88);
  assert.ok(store.similitud('José Gómez Rojas', 'María López Díaz') < 0.5);
});

test('cruce interno: misma cédula con otro nombre y otro teléfono, teléfono con varias cédulas', () => {
  const a = store.crearComerciante({ ciudad: 'Cali', nombre: 'Pedro Prueba Uno', cedula: '1099000001', telefono: '3150000001', actividad: 'Otro oficio', perdida: 'x', fuente: 'censo_cali_fuae' });
  assert.equal(a.alerta, null);
  const b = store.crearComerciante({ ciudad: 'Cali', nombre: 'Rosa Distinta Nombre', cedula: '1099000001', telefono: '3150000002', actividad: 'Otro oficio', perdida: 'x', fuente: 'censo_cali_fuae' });
  assert.match(b.alerta, /otro nombre/);
  assert.match(b.alerta, /otro teléfono/);
  const c = store.crearComerciante({ ciudad: 'Cali', nombre: 'Tercera Persona Ficticia', cedula: '1099000003', telefono: '3150000001', actividad: 'Venta de comida', perdida: 'x', fuente: 'censo_cali_fuae' });
  assert.match(c.alerta, /teléfono está asociado a otra cédula/);
  const t = require('../src/publico').trazabilidad();
  assert.ok(!JSON.stringify(t).includes('RU-'));
  assert.ok('telefono_varias_cedulas' in t.total.alertas && 'cedula_nombre_distinto' in t.total.alertas);
});

test('supresión de celdas pequeñas con supresión complementaria', () => {
  const { supGrupo } = require('../src/publico');
  assert.deepEqual(supGrupo([3, 40, 12, 0]), ['<5', 40, 'oculto', 0]);
  assert.deepEqual(supGrupo([3, 2, 40]), ['<5', '<5', 40]);
  assert.deepEqual(supGrupo([30, 40]), [30, 40]);
});

test('trazabilidad cuenta confirmaciones del paso 5 con supresión', () => {
  const t = require('../src/publico').trazabilidad();
  for (const c of t.ciudades) {
    assert.ok('confirmo_recibido' in c && 'dice_no_recibido' in c);
    for (const p of c.programas) assert.ok('dice_no_recibido' in p);
  }
  assert.ok(typeof t.total.confirmo_recibido === 'number' && t.total.confirmo_recibido >= 1);
  const cali = t.ciudades.find(c => c.ciudad === 'Cali');
  assert.ok(['<5', 'oculto', 0].includes(cali.confirmo_recibido) || cali.confirmo_recibido >= 5);
});
