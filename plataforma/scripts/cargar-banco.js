// Carga el banco de DATOS INVENTADOS (src/datos/banco-ficticio.json) para probar la consulta por cédula.
// Ninguna persona es real. Se omite toda cédula que ya esté en la base.
require('../src/config');
const store = require('../src/db');
const banco = require('../src/datos/banco-ficticio.json');
const ts = f => (f || '2026-09-01') + 'T15:00:00Z';
let n = 0;
for (const [i, p] of banco.personas.entries()) {
  if (store.registrosPorCedula(p.cedula).length) continue;
  // Mismo ID que muestra la página web (CS-000001 es la primera persona del banco) y el nombre del censo de origen.
  const radicado = 'CS-' + String(i + 1).padStart(6, '0');
  if (store.db.prepare('SELECT 1 FROM comerciantes WHERE radicado = ?').get(radicado)) continue;
  const c = store.crearComerciante({ radicado, ciudad: p.ciudad, nombre: p.nombre, cedula: p.cedula, telefono: p.telefono, actividad: 'Otro oficio', perdida: 'Afectado por el sismo', fuente: 'banco_ficticio:' + p.censo, enfoque: 'Ninguno', consentimiento: true }, { ts: '2026-08-25 15:00:00' });
  const apoyo = { programa: `${p.programa} (${p.ciudad})`, tipo: 'Transferencia', monto: p.monto || 0, lugar: p.canal || p.ciudad };
  if (p.estado === 'entregado') {
    store.cambiarEstado(c.id, 'validada', 'verificador', '2026-09-01T15:00:00Z');
    const a = store.asignarApoyo(c.id, apoyo, '2026-09-05T15:00:00Z');
    store.entregarApoyo(a.id, 'operador', ts(p.fecha), { url: p.enlace_oficial, codigo: 'ENLACE-OFICIAL' });
  } else if (p.estado === 'aprobado_pendiente_cobro') {
    store.cambiarEstado(c.id, 'validada', 'verificador', '2026-09-01T15:00:00Z');
    store.asignarApoyo(c.id, apoyo, ts(p.fecha));
  } else if (p.estado === 'sin_apoyo') {
    if (c.estado === 'registrada') store.cambiarEstado(c.id, 'validada', 'verificador', '2026-09-01T15:00:00Z');
  } else if (p.estado === 'en_revision') {
    if (c.estado === 'registrada') store.cambiarEstado(c.id, 'en_revision', 'verificador', '2026-09-01T15:00:00Z');
  }
  n++;
}
console.log(`Banco INVENTADO cargado: ${n} personas nuevas (${banco.personas.length} en el archivo).`);
