const test = require('node:test');
const assert = require('node:assert');
process.env.DB_PATH = require('node:path').join(require('node:os').tmpdir(), `apoyos-test-${process.pid}.db`);
const store = require('../src/db');
const bot = require('../src/bot/flujo');

const hablar = (tel, ...textos) => textos.map(t => bot.procesar({ usuario: 'u' + tel, telefono: tel, texto: t })).pop();
const todo = r => r.map(m => m.cuerpo).join('\n');

test('no aparezco: el bot arma el derecho de petición en Word y no guarda datos', () => {
  const antes = store.db.prepare('SELECT COUNT(*) n FROM comerciantes').get().n;
  hablar('3001112233', 'hola', '4', 'si', '3', 'Ana Prueba Ficticia', '1012345678');
  const r = bot.procesar({ usuario: 'u3001112233', telefono: '3001112233', texto: 'Comuna 20' });
  const doc = r.find(m => m.tipo === 'documento');
  assert.ok(doc && /\/peticion\/[A-Za-z0-9_-]+\.docx$/.test(doc.url));
  assert.match(todo(r), /Dónde radicarlo en Cali/);
  assert.match(todo(r), /Ventanilla Única/);
  assert.match(todo(r), /no\* enviamos/);
  assert.equal(store.db.prepare('SELECT COUNT(*) n FROM comerciantes').get().n, antes); // no se crea ningún registro
  const ses = store.db.prepare("SELECT datos FROM sesiones_bot WHERE usuario = 'u3001112233'").get();
  assert.ok(!ses.datos.includes('1012345678') && !ses.datos.includes('Ana')); // la sesión no guarda la cédula ni el nombre
  const f = require('../src/peticion').obtener(doc.url.split('/').pop().replace('.docx', ''));
  assert.equal(f.buf.slice(0, 2).toString(), 'PK'); // es un .docx (zip)
  const xml = f.buf.toString('utf8');
  assert.match(xml, /Ana Prueba Ficticia/);
  assert.match(xml, /1012345678/);
  assert.match(xml, /Comuna 20/);
  assert.match(xml, /Alcaldía de Santiago de Cali/);
  assert.match(xml, /Ley 1755 de 2015/);
});

// Registro de prueba para las demás pruebas (como si viniera de un censo).
test('registro de un censo para las pruebas siguientes', () => {
  const r = store.crearComerciante({ ciudad: 'Cali', nombre: 'Ana Prueba Ficticia', cedula: '1012345678', telefono: '3001112233', actividad: 'Vendedor estacionario', perdida: 'x', fuente: 'censo_cali_fuae', consentimiento: true });
  assert.notEqual(store.consultarPorRadicado(r.radicado).c.doc_hash, '1012345678');
  assert.equal(store.descifrar(store.consultarPorRadicado(r.radicado).c.tel_cifrado), '3001112233');
});

test('cédula que no está en el censo: el bot ofrece el derecho de petición', () => {
  let r = hablar('3015550000', 'hola', '1', '1099999999');
  assert.match(todo(r), /derecho de petición/);
  r = hablar('3015550000', '1');
  assert.match(todo(r), /Seguimos/);
  r = hablar('3017770000', 'No aparezco en el censo');
  assert.match(todo(r), /4 preguntas/);
});

test('cédula que sí está en un censo: no hace falta la carta', () => {
  const r = hablar('3109998877', 'hola', '4', 'si', '1', 'Ana Prueba F', '1012345678');
  assert.match(todo(r), /sí aparece en un censo/);
});

test('duplicado entre fuentes (censo de otra ciudad) queda marcado', () => {
  const r = store.crearComerciante({ ciudad: 'Pereira', nombre: 'Ana Prueba Ficticia', cedula: '1012345678', actividad: 'Otro oficio', perdida: 'x', fuente: 'censo_pereira' });
  assert.equal(r.estado, 'posible_duplicado');
});

test('consulta, entrega y comprobante', () => {
  const c = store.db.prepare("SELECT * FROM comerciantes WHERE fuente='censo_cali_fuae'").get();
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

test('acepta "Sí" o "No" escritos a mano, con o sin tilde', () => {
  let r = hablar('3017770001', 'No aparezco en el censo', 'Sí');
  assert.match(todo(r), /1\/4/);
  r = hablar('3017770002', 'No aparezco en el censo', 'NO');
  assert.match(todo(r), /no guardamos nada/);
});
