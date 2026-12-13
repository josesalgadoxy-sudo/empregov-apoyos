// Registro único: base SQLite embebida (node:sqlite, sin dependencias).
// Privacidad por diseño (Ley 1581 de 2012):
//  - La cédula y el teléfono nunca se guardan en claro: solo un hash con sal (seudónimo).
//  - El tablero público solo lee vistas agregadas y suprime grupos pequeños.
//  - Cada evento (registro, validación, entrega) queda en una bitácora encadenada por hash.
require('./config');
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');

const SALT = process.env.HASH_SALT || 'cambie-esta-sal';
const { verificarVigencia } = require('./verificacion');
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'apoyos.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS comerciantes (
  id INTEGER PRIMARY KEY,
  radicado TEXT UNIQUE NOT NULL,
  fuente TEXT NOT NULL,              -- whatsapp | censo_cali_fuae | censo_manizales | censo_pereira | web
  ciudad TEXT NOT NULL,              -- Manizales | Pereira | Cali
  nombre TEXT NOT NULL,              -- solo visible para operadores
  doc_hash TEXT NOT NULL,            -- hash(cédula) con sal
  doc_ult4 TEXT NOT NULL,            -- últimos 4 dígitos, para que la persona confirme su consulta
  tel_hash TEXT,                     -- hash(teléfono) con sal
  tel_cifrado TEXT,                  -- teléfono cifrado (AES-256-GCM) solo para avisarle por WhatsApp
  actividad TEXT NOT NULL,
  perdida TEXT NOT NULL,
  barrio TEXT,
  personas_cargo INTEGER,
  enfoque TEXT,
  estado TEXT NOT NULL DEFAULT 'registrada',
  duplicado_de INTEGER REFERENCES comerciantes(id),
  alerta TEXT,
  nombre_norm TEXT,                  -- nombre completo normalizado (sin tildes ni mayúsculas), para el cruce interno
  regla_dup TEXT,                    -- misma_cedula_mismo_municipio | misma_cedula_otro_municipio | mismo_telefono | nombre_similar
  vigencia TEXT NOT NULL DEFAULT 'no_verificado', -- vigente | fallecido | no_verificado (cruce con registros públicos)
  vigencia_fuente TEXT,
  consentimiento INTEGER NOT NULL DEFAULT 0,
  afectacion TEXT,                   -- solicitud de inclusión: Vivienda | Negocio | Vivienda y negocio
  tenencia TEXT,                     -- solicitud de inclusión: Propia | Arriendo | Familiar o prestada | Otra
  entidad_destino TEXT,              -- a quién va la solicitud de inclusión (alcaldía del municipio)
  creado TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_c_doc ON comerciantes(doc_hash);
CREATE INDEX IF NOT EXISTS ix_c_nom ON comerciantes(nombre_norm);
CREATE INDEX IF NOT EXISTS ix_c_tel ON comerciantes(tel_hash);
CREATE INDEX IF NOT EXISTS ix_c_ciudad ON comerciantes(ciudad, estado);

CREATE TABLE IF NOT EXISTS apoyos (
  id INTEGER PRIMARY KEY,
  comerciante_id INTEGER NOT NULL REFERENCES comerciantes(id),
  programa TEXT NOT NULL,            -- Fondo Solidario Cali, Reapertura Manizales, ...
  tipo TEXT NOT NULL,                -- Transferencia, Capital semilla, Inventario, Formación digital, ...
  monto INTEGER NOT NULL DEFAULT 0,  -- COP
  estado TEXT NOT NULL DEFAULT 'asignado', -- asignado | entregado
  fecha_asignado TEXT NOT NULL DEFAULT (datetime('now')),
  fecha_entregado TEXT,
  lugar TEXT,                        -- comuna / punto de entrega (no dirección personal)
  operador TEXT,
  -- El comprobante lo emite la entidad competente (alcaldía, fondo, programa). Este sistema NO lo genera:
  -- solo guarda el código y el enlace oficial que la entidad reporta al registrar la entrega.
  comprobante_codigo TEXT,
  comprobante_url TEXT
);
CREATE INDEX IF NOT EXISTS ix_a_c ON apoyos(comerciante_id);

CREATE TABLE IF NOT EXISTS reportes (
  id INTEGER PRIMARY KEY,
  codigo TEXT UNIQUE NOT NULL,
  ciudad TEXT NOT NULL,
  tipo TEXT NOT NULL,
  descripcion TEXT,
  radicado_ref TEXT,
  estado TEXT NOT NULL DEFAULT 'recibido',
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Bitácora pública encadenada: cada evento lleva el hash del anterior.
-- Solo contiene referencias seudónimas (radicado), nunca datos personales.
CREATE TABLE IF NOT EXISTS bitacora (
  id INTEGER PRIMARY KEY,
  ts TEXT NOT NULL,
  tipo TEXT NOT NULL,
  ref TEXT NOT NULL,
  ciudad TEXT,
  detalle TEXT,
  hash_prev TEXT NOT NULL,
  hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sesiones_bot (
  usuario TEXT PRIMARY KEY,          -- hash del número de WhatsApp
  estado TEXT NOT NULL,
  datos TEXT NOT NULL DEFAULT '{}',
  actualizado TEXT NOT NULL DEFAULT (datetime('now'))
);
`);
// Migración suave para bases creadas antes de las solicitudes de inclusión.
{
  const cols = new Set(db.prepare('PRAGMA table_info(comerciantes)').all().map(c => c.name));
  for (const c of ['afectacion', 'tenencia', 'entidad_destino']) if (!cols.has(c)) db.exec(`ALTER TABLE comerciantes ADD COLUMN ${c} TEXT`);
}


const CIUDADES = ['Manizales', 'Pereira', 'Cali'];
const PREFIJO = { Manizales: 'MZL', Pereira: 'PEI', Cali: 'CLO' };

function seudonimo(valor) {
  const limpio = String(valor || '').replace(/\D/g, '');
  if (!limpio) return null;
  return crypto.createHmac('sha256', SALT).update(limpio).digest('hex');
}

const CLAVE = crypto.createHash('sha256').update('cifrado|' + SALT).digest();
function cifrar(texto) {
  if (!texto) return null;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', CLAVE, iv);
  const enc = Buffer.concat([c.update(String(texto), 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), enc].map(b => b.toString('base64')).join('.');
}
function descifrar(v) {
  if (!v) return null;
  try {
    const [iv, tag, enc] = v.split('.').map(x => Buffer.from(x, 'base64'));
    const d = crypto.createDecipheriv('aes-256-gcm', CLAVE, iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
  } catch { return null; }
}

function normalizarNombre(n) {
  return String(n || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-zñ ]/g, ' ').replace(/\s+/g, ' ').trim();
}

// Similitud de nombres (Dice sobre bigramas), tolerante a orden y tildes.
function similitud(a, b) {
  const bi = s => {
    const t = normalizarNombre(s).split(' ').sort().join(' ');
    const out = new Map();
    for (let i = 0; i < t.length - 1; i++) {
      const g = t.slice(i, i + 2);
      out.set(g, (out.get(g) || 0) + 1);
    }
    return out;
  };
  const A = bi(a), B = bi(b);
  let inter = 0, total = 0;
  for (const [g, n] of A) { inter += Math.min(n, B.get(g) || 0); total += n; }
  for (const n of B.values()) total += n;
  return total ? (2 * inter) / total : 0;
}

function nuevoRadicado(ciudad) {
  const p = PREFIJO[ciudad] || 'COL';
  let r;
  do {
    r = `${p}-${crypto.randomInt(0, 36 ** 5).toString(36).toUpperCase().padStart(5, '0')}`;
  } while (db.prepare('SELECT 1 FROM comerciantes WHERE radicado = ?').get(r));
  return r;
}

// ---------- Bitácora encadenada ----------
function registrarEvento(tipo, ref, ciudad, detalle, ts) {
  const ultimo = db.prepare('SELECT hash FROM bitacora ORDER BY id DESC LIMIT 1').get();
  const hash_prev = ultimo ? ultimo.hash : '0'.repeat(64);
  const t = ts || new Date().toISOString();
  const det = detalle ? JSON.stringify(detalle) : '';
  const hash = crypto.createHash('sha256').update([hash_prev, t, tipo, ref, ciudad || '', det].join('|')).digest('hex');
  db.prepare('INSERT INTO bitacora (ts, tipo, ref, ciudad, detalle, hash_prev, hash) VALUES (?,?,?,?,?,?,?)')
    .run(t, tipo, ref, ciudad || null, det, hash_prev, hash);
  return hash;
}

function verificarBitacora() {
  const filas = db.prepare('SELECT * FROM bitacora ORDER BY id').all();
  let prev = '0'.repeat(64);
  for (const f of filas) {
    const h = crypto.createHash('sha256').update([prev, f.ts, f.tipo, f.ref, f.ciudad || '', f.detalle || ''].join('|')).digest('hex');
    if (f.hash_prev !== prev || f.hash !== h) return { ok: false, eventos: filas.length, roto_en: f.id };
    prev = f.hash;
  }
  return { ok: true, eventos: filas.length, ultimo_hash: prev };
}

// ---------- Detección de duplicados ----------
// 1) misma cédula (en cualquier ciudad o fuente) -> duplicado seguro
// 2) mismo teléfono -> posible duplicado
// 3) nombre muy parecido en la misma ciudad y misma actividad -> posible duplicado
function buscarDuplicados({ doc_hash, tel_hash, nombre, ciudad, actividad }, excluirId) {
  const hallazgos = [];
  const ex = excluirId || -1;
  if (doc_hash) {
    for (const r of db.prepare('SELECT id, radicado, ciudad, fuente FROM comerciantes WHERE doc_hash = ? AND id != ?').all(doc_hash, ex)) {
      hallazgos.push({ ...r, regla: 'misma_cedula', certeza: 'alta' });
    }
  }
  if (tel_hash) {
    for (const r of db.prepare('SELECT id, radicado, ciudad, fuente FROM comerciantes WHERE tel_hash = ? AND id != ?').all(tel_hash, ex)) {
      if (!hallazgos.find(h => h.id === r.id)) hallazgos.push({ ...r, regla: 'mismo_telefono', certeza: 'media' });
    }
  }
  if (nombre && ciudad) {
    const cands = db.prepare('SELECT id, radicado, ciudad, fuente, nombre FROM comerciantes WHERE ciudad = ? AND actividad = ? AND id != ?').all(ciudad, actividad || '', ex);
    for (const r of cands) {
      if (hallazgos.find(h => h.id === r.id)) continue;
      const s = similitud(nombre, r.nombre);
      if (s >= 0.88) hallazgos.push({ id: r.id, radicado: r.radicado, ciudad: r.ciudad, fuente: r.fuente, regla: 'nombre_similar', certeza: 'media', similitud: +s.toFixed(2) });
    }
  }
  return hallazgos;
}

function crearComerciante(d, { ts } = {}) {
  const doc_hash = seudonimo(d.cedula);
  const tel_hash = d.telefono ? seudonimo(d.telefono) : null;
  const doc_ult4 = String(d.cedula).replace(/\D/g, '').slice(-4);
  const nombre_norm = normalizarNombre(d.nombre);
  const vig = verificarVigencia(d.cedula);
  const dups = buscarDuplicados({ doc_hash, tel_hash, nombre: d.nombre, ciudad: d.ciudad, actividad: d.actividad });
  const seguro = dups.find(x => x.certeza === 'alta');
  const radicado = d.radicado || nuevoRadicado(d.ciudad); // el banco ficticio usa los mismos ID de la web (CS-000001…)
  let estado = 'registrada', duplicado_de = null, alerta = null, regla_dup = null;
  if (seguro) {
    estado = 'posible_duplicado'; duplicado_de = seguro.id;
    regla_dup = seguro.ciudad === d.ciudad ? 'misma_cedula_mismo_municipio' : 'misma_cedula_otro_municipio';
    alerta = `Misma cédula ya registrada (${seguro.radicado}, ${seguro.ciudad}, fuente ${seguro.fuente})`;
  } else if (dups.length) {
    // Teléfono o nombre parecido puede ser un homónimo: nunca se une solo, lo revisa una persona.
    estado = 'en_revision'; duplicado_de = dups[0].id; regla_dup = dups[0].regla;
    alerta = dups.map(x => `${x.regla.replace('_', ' ')} con ${x.radicado}`).join('; ');
  }
  // Cruce interno de las tres llaves: cédula, teléfono y nombre completo.
  const cruce = [];
  const mismos = doc_hash ? db.prepare('SELECT nombre, tel_hash FROM comerciantes WHERE doc_hash = ?').all(doc_hash) : [];
  if (mismos.some(r => similitud(r.nombre, d.nombre) < 0.8)) cruce.push('La misma cédula figura con otro nombre');
  if (tel_hash && mismos.some(r => r.tel_hash && r.tel_hash !== tel_hash)) cruce.push('La misma cédula figura con otro teléfono');
  if (tel_hash && db.prepare('SELECT 1 FROM comerciantes WHERE tel_hash = ? AND doc_hash != ? LIMIT 1').get(tel_hash, doc_hash)) cruce.push('El teléfono está asociado a otra cédula');
  if (db.prepare('SELECT 1 FROM comerciantes WHERE nombre_norm = ? AND doc_hash != ? LIMIT 1').get(nombre_norm, doc_hash)) cruce.push('Mismo nombre completo con otra cédula (posible homónimo)');
  if (cruce.length) {
    if (estado === 'registrada') estado = 'en_revision';
    alerta = (alerta ? alerta + '; ' : '') + cruce.join('; ');
  }
  if (vig.estado === 'fallecido') {
    estado = 'en_revision';
    alerta = (alerta ? alerta + '; ' : '') + `Registro público reporta fallecimiento (${vig.fuente})`;
  }
  const creado = ts || new Date().toISOString().replace('T', ' ').slice(0, 19);
  const info = db.prepare(`INSERT INTO comerciantes
    (radicado, fuente, ciudad, nombre, doc_hash, doc_ult4, tel_hash, tel_cifrado, actividad, perdida, barrio, personas_cargo, enfoque, estado, duplicado_de, alerta, nombre_norm, regla_dup, vigencia, vigencia_fuente, consentimiento, afectacion, tenencia, entidad_destino, creado, actualizado)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    radicado, d.fuente || 'whatsapp', d.ciudad, d.nombre, doc_hash, doc_ult4, tel_hash, d.telefono ? cifrar(String(d.telefono).replace(/\D/g, '')) : null, d.actividad, d.perdida,
    d.barrio || null, d.personas_cargo ?? null, d.enfoque || 'Ninguno', estado, duplicado_de, alerta, nombre_norm, regla_dup, vig.estado, vig.fuente, d.consentimiento ? 1 : 0, d.afectacion || null, d.tenencia || null, d.entidad_destino || null, creado, creado);
  registrarEvento('registro', radicado, d.ciudad, { fuente: d.fuente || 'whatsapp', estado, ...(d.entidad_destino ? { entidad: d.entidad_destino } : {}), ...(regla_dup ? { alerta: regla_dup } : {}), ...(vig.estado === 'fallecido' ? { vigencia: 'fallecido' } : {}) }, ts && ts.replace(' ', 'T') + 'Z');
  return { id: Number(info.lastInsertRowid), radicado, estado, alerta, vigencia: vig.estado, duplicados: dups };
}

function cambiarEstado(id, estado, operador, ts) {
  const c = db.prepare('SELECT * FROM comerciantes WHERE id = ?').get(id);
  if (!c) return null;
  db.prepare("UPDATE comerciantes SET estado = ?, actualizado = datetime('now') WHERE id = ?").run(estado, id);
  registrarEvento('estado', c.radicado, c.ciudad, { de: c.estado, a: estado, operador: operador || 'sistema' }, ts);
  return { ...c, estado };
}

function asignarApoyo(comerciante_id, { programa, tipo, monto, lugar, operador }, ts) {
  const c = db.prepare('SELECT * FROM comerciantes WHERE id = ?').get(comerciante_id);
  if (!c) throw new Error('Comerciante no existe');
  // Alerta de doble apoyo: el mismo tipo de apoyo desde otro programa.
  const previo = db.prepare('SELECT programa FROM apoyos WHERE comerciante_id = ? AND tipo = ?').get(comerciante_id, tipo);
  const fecha = ts ? ts.replace('T', ' ').slice(0, 19) : new Date().toISOString().replace('T', ' ').slice(0, 19);
  const info = db.prepare('INSERT INTO apoyos (comerciante_id, programa, tipo, monto, lugar, operador, fecha_asignado) VALUES (?,?,?,?,?,?,?)')
    .run(comerciante_id, programa, tipo, monto || 0, lugar || c.barrio, operador || 'operador', fecha);
  db.prepare("UPDATE comerciantes SET estado = 'apoyo_asignado', actualizado = ? WHERE id = ?").run(fecha, comerciante_id);
  registrarEvento('apoyo_asignado', c.radicado, c.ciudad, { programa, tipo, monto }, ts);
  return { id: Number(info.lastInsertRowid), alerta_doble: previo ? `Ya recibió ${tipo} de ${previo.programa}` : null };
}

function entregarApoyo(apoyo_id, operador, ts, comprobante = {}) {
  const a = db.prepare('SELECT a.*, c.radicado, c.ciudad, c.vigencia FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id WHERE a.id = ?').get(apoyo_id);
  if (!a) throw new Error('Apoyo no existe');
  const fecha = ts ? ts.replace('T', ' ').slice(0, 19) : new Date().toISOString().replace('T', ' ').slice(0, 19);
  // En la demo, si la entidad no envía comprobante, se simula su repositorio oficial con un código.
  const codigo = comprobante.codigo || `${(a.programa.match(/[A-ZÁÉÍÓÚ]/g) || ['X']).join('').slice(0, 4)}-${crypto.randomInt(1e5, 1e6)}`;
  const enlace = comprobante.url || `/comprobante/${codigo}`;
  if (a.vigencia === 'fallecido') registrarEvento('alerta', a.radicado, a.ciudad, { motivo: 'entrega_a_persona_reportada_fallecida', programa: a.programa }, ts);
  db.prepare("UPDATE apoyos SET estado = 'entregado', fecha_entregado = ?, comprobante_codigo = ?, comprobante_url = ? WHERE id = ?").run(fecha, codigo, enlace, apoyo_id);
  const pendientes = db.prepare("SELECT COUNT(*) n FROM apoyos WHERE comerciante_id = ? AND estado != 'entregado'").get(a.comerciante_id).n;
  if (!pendientes) db.prepare("UPDATE comerciantes SET estado = 'apoyo_entregado', actualizado = ? WHERE id = ?").run(fecha, a.comerciante_id);
  registrarEvento('apoyo_entregado', a.radicado, a.ciudad, { programa: a.programa, tipo: a.tipo, monto: a.monto, lugar: a.lugar, comprobante: codigo, operador: operador || 'operador' }, ts);
  return { ...a, comprobante_codigo: codigo, comprobante_url: enlace };
}

function crearReporte({ ciudad, tipo, descripcion, radicado_ref }, ts) {
  const codigo = 'REP-' + crypto.randomInt(0, 36 ** 5).toString(36).toUpperCase().padStart(5, '0');
  const creado = ts ? ts.replace('T', ' ').slice(0, 19) : new Date().toISOString().replace('T', ' ').slice(0, 19);
  db.prepare('INSERT INTO reportes (codigo, ciudad, tipo, descripcion, radicado_ref, creado) VALUES (?,?,?,?,?,?)')
    .run(codigo, ciudad, tipo, descripcion || null, radicado_ref || null, creado);
  registrarEvento('reporte', codigo, ciudad, { tipo }, ts);
  return codigo;
}

function consultarPorRadicado(radicado) {
  const c = db.prepare('SELECT * FROM comerciantes WHERE radicado = ?').get(String(radicado || '').trim().toUpperCase());
  if (!c) return null;
  const apoyos = db.prepare('SELECT programa, tipo, monto, estado, fecha_asignado, fecha_entregado, lugar, comprobante_codigo, comprobante_url FROM apoyos WHERE comerciante_id = ? ORDER BY id').all(c.id);
  return { c, apoyos };
}

function registrosPorCedula(cedula) {
  return db.prepare('SELECT id, radicado, ciudad, fuente, estado, nombre, tel_hash, vigencia FROM comerciantes WHERE doc_hash = ? ORDER BY id').all(seudonimo(cedula));
}

// Cada consulta de una persona queda en la bitácora (solo el código, nunca la cédula).
function registrarConsulta(id, canal, ts) {
  const c = db.prepare('SELECT radicado, ciudad FROM comerciantes WHERE id = ?').get(id);
  if (!c) return;
  registrarEvento('consulta', c.radicado, c.ciudad, { canal: canal || 'whatsapp' }, ts);
}

// Todos los radicados de la misma persona (misma cédula, cruce interno por seudónimo; no se expone).
function radicadosMismaPersona(radicado) {
  const r = db.prepare('SELECT doc_hash FROM comerciantes WHERE radicado = ?').get(String(radicado || '').trim().toUpperCase());
  return r ? db.prepare('SELECT radicado FROM comerciantes WHERE doc_hash = ? ORDER BY id').all(r.doc_hash).map(x => x.radicado) : [];
}

function comerciantesPorTelefono(tel_hash) {
  return db.prepare('SELECT radicado, ciudad, estado FROM comerciantes WHERE tel_hash = ? ORDER BY id DESC').all(tel_hash);
}

module.exports = {
  db, CIUDADES, seudonimo, similitud, normalizarNombre, buscarDuplicados, crearComerciante, cambiarEstado,
  asignarApoyo, entregarApoyo, crearReporte, consultarPorRadicado, comerciantesPorTelefono, registrosPorCedula, radicadosMismaPersona, registrarConsulta,
  registrarEvento, verificarBitacora, cifrar, descifrar,
};
