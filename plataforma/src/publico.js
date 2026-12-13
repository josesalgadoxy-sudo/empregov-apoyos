// Datos para el tablero público. Solo cifras agregadas.
// Regla de anonimización: cualquier celda con menos de K personas se muestra como "<K" (supresión de celdas pequeñas).
const crypto = require('node:crypto');
const { db, CIUDADES, verificarBitacora, radicadosMismaPersona, similitud } = require('./db');
const verificacion = require('./verificacion');
const K = Number(process.env.K_MIN || 5);
// Un registro es duplicado si al entrar ya existía su cédula (aunque luego un verificador lo haya rechazado).
const DUP = "COALESCE(alerta,'') LIKE 'Misma cédula%'";

const sup = n => (n > 0 && n < K ? `<${K}` : n);
const all = (sql, ...p) => db.prepare(sql).all(...p);
const get = (sql, ...p) => db.prepare(sql).get(...p);

// Contexto oficial (DANE GEIH, trimestre móvil). Se carga desde data/contexto_dane.json si existe.
let contexto = null;
try { contexto = require('../data/contexto_dane.json'); } catch { contexto = null; }

function resumen() {
  const porCiudad = CIUDADES.map(ciudad => {
    const registrados = get(`SELECT COUNT(*) n FROM comerciantes WHERE ciudad = ? AND NOT ${DUP}`, ciudad).n;
    const validados = get("SELECT COUNT(*) n FROM comerciantes WHERE ciudad = ? AND estado IN ('validada','apoyo_asignado','apoyo_entregado')", ciudad).n;
    const ent = get(`SELECT COUNT(DISTINCT a.comerciante_id) personas, COUNT(*) apoyos, COALESCE(SUM(a.monto),0) monto
      FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id WHERE c.ciudad = ? AND a.estado = 'entregado'`, ciudad);
    const asignadoPend = get(`SELECT COALESCE(SUM(a.monto),0) monto FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id
      WHERE c.ciudad = ? AND a.estado = 'asignado'`, ciudad).monto;
    const duplicados = get(`SELECT COUNT(*) n FROM comerciantes WHERE ciudad = ? AND ${DUP}`, ciudad).n;
    const reportes = get('SELECT COUNT(*) n FROM reportes WHERE ciudad = ?', ciudad).n;
    const dias = get(`SELECT AVG(julianday(a.fecha_entregado) - julianday(c.creado)) d FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id
      WHERE c.ciudad = ? AND a.estado = 'entregado'`, ciudad).d;
    return {
      ciudad, registrados, validados, personas_con_apoyo: ent.personas, apoyos_entregados: ent.apoyos,
      monto_entregado: ent.monto, monto_pendiente: asignadoPend, duplicados_detenidos: duplicados, reportes,
      dias_promedio_entrega: dias ? +dias.toFixed(1) : null,
      cobertura: registrados ? +(100 * ent.personas / registrados).toFixed(1) : 0,
    };
  });

  const porPrograma = all(`SELECT c.ciudad, a.programa, a.tipo, COUNT(*) n, SUM(a.monto) monto
    FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id WHERE a.estado = 'entregado'
    GROUP BY c.ciudad, a.programa, a.tipo ORDER BY monto DESC`).map(r => ({ ...r, n: sup(r.n), monto: r.n < K ? null : r.monto }));

  const porMes = all(`SELECT substr(a.fecha_entregado,1,7) mes, c.ciudad, COUNT(*) n, SUM(a.monto) monto
    FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id WHERE a.estado = 'entregado'
    GROUP BY mes, c.ciudad ORDER BY mes`);

  const porSemana = all(`SELECT strftime('%Y-%W', a.fecha_entregado) semana, MIN(date(a.fecha_entregado)) desde, c.ciudad, COUNT(*) n, SUM(a.monto) monto
    FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id WHERE a.estado = 'entregado'
    GROUP BY semana, c.ciudad ORDER BY semana`);

  const porActividad = all(`SELECT actividad, COUNT(*) registrados,
      SUM(CASE WHEN estado = 'apoyo_entregado' THEN 1 ELSE 0 END) con_apoyo
    FROM comerciantes WHERE NOT ${DUP} GROUP BY actividad ORDER BY registrados DESC`)
    .map(r => ({ ...r, registrados: sup(r.registrados), con_apoyo: sup(r.con_apoyo) }));

  const porEnfoque = all(`SELECT enfoque, COUNT(*) registrados,
      SUM(CASE WHEN estado = 'apoyo_entregado' THEN 1 ELSE 0 END) con_apoyo
    FROM comerciantes WHERE NOT ${DUP} GROUP BY enfoque ORDER BY registrados DESC`)
    .map(r => ({ ...r, registrados: sup(r.registrados), con_apoyo: sup(r.con_apoyo) }));

  const porFuente = all(`SELECT fuente, COUNT(*) n FROM comerciantes GROUP BY fuente ORDER BY n DESC`);

  const embudo = {
    registrados: get(`SELECT COUNT(*) n FROM comerciantes WHERE NOT ${DUP}`).n,
    validados: get("SELECT COUNT(*) n FROM comerciantes WHERE estado IN ('validada','apoyo_asignado','apoyo_entregado')").n,
    asignados: get("SELECT COUNT(*) n FROM comerciantes WHERE estado IN ('apoyo_asignado','apoyo_entregado')").n,
    entregados: get("SELECT COUNT(*) n FROM comerciantes WHERE estado = 'apoyo_entregado'").n,
  };

  const reportes = all(`SELECT ciudad, tipo, COUNT(*) n FROM reportes GROUP BY ciudad, tipo ORDER BY n DESC`);
  const duplicadosPorRegla = {
    misma_cedula_otra_ciudad: get(`SELECT COUNT(*) n FROM comerciantes c JOIN comerciantes o ON o.id = c.duplicado_de
      WHERE COALESCE(c.alerta,'') LIKE 'Misma cédula%' AND o.ciudad != c.ciudad`).n,
    misma_cedula_misma_ciudad: get(`SELECT COUNT(*) n FROM comerciantes c JOIN comerciantes o ON o.id = c.duplicado_de
      WHERE COALESCE(c.alerta,'') LIKE 'Misma cédula%' AND o.ciudad = c.ciudad`).n,
    en_revision_por_similitud: get("SELECT COUNT(*) n FROM comerciantes WHERE alerta IS NOT NULL AND alerta NOT LIKE 'Misma cédula%'").n,
  };
  const montoEvitado = get(`SELECT COALESCE(AVG(monto),0) m FROM apoyos WHERE estado = 'entregado'`).m *
    (duplicadosPorRegla.misma_cedula_otra_ciudad + duplicadosPorRegla.misma_cedula_misma_ciudad);

  return {
    actualizado: new Date().toISOString(), k_min: K, porCiudad, porPrograma, porMes, porSemana, porActividad, porEnfoque,
    porFuente, embudo, reportes, duplicadosPorRegla, monto_evitado_estimado: Math.round(montoEvitado),
    bitacora: verificarBitacora(), contexto,
  };
}

// ---------- Trazabilidad por ciudad y programa (para el tablero) ----------
// Supresión de celdas pequeñas (1 a K-1 se muestran como "<K") y supresión complementaria:
// si en un grupo de celdas hermanas queda una sola suprimida, se oculta también la siguiente más pequeña,
// para que no se pueda despejar restando del total.
function supGrupo(vals) {
  const out = vals.map(v => (v > 0 && v < K ? `<${K}` : v));
  const ocultas = out.filter(v => typeof v === 'string').length;
  if (ocultas === 1) {
    let idx = -1;
    out.forEach((v, i) => { if (typeof v === 'number' && v > 0 && (idx < 0 || v < out[idx])) idx = i; });
    if (idx >= 0) out[idx] = 'oculto';
  }
  return out;
}
// Aplica supGrupo a una métrica (ruta "a.b") a través de una lista de objetos.
function supMetrica(lista, ruta) {
  const get = o => ruta.split('.').reduce((x, k) => x[k], o);
  const set = (o, v) => { const ks = ruta.split('.'); const last = ks.pop(); ks.reduce((x, k) => x[k], o)[last] = v; };
  supGrupo(lista.map(get)).forEach((v, i) => set(lista[i], v));
}

const ALERTAS = ['fallecido', 'duplicado_mismo_municipio', 'duplicado_otro_municipio', 'cedula_nombre_distinto', 'cedula_telefono_distinto',
  'telefono_varias_cedulas', 'homonimo_en_revision'];

// Cruce interno de cédula, teléfono y nombre completo (todo con seudónimos; nada se publica por persona).
// Cuenta personas (cédulas) de la ciudad que caen en cada situación.
function cruceInterno(ciudad) {
  const filas = all('SELECT doc_hash, tel_hash, nombre, nombre_norm, ciudad FROM comerciantes');
  const porDoc = new Map(), porTel = new Map(), porNom = new Map();
  const add = (m, k, v) => { if (!k) return; if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
  for (const f of filas) { add(porDoc, f.doc_hash, f); add(porTel, f.tel_hash, f); add(porNom, f.nombre_norm, f); }
  const enCiudad = new Set(filas.filter(f => f.ciudad === ciudad).map(f => f.doc_hash));
  const cuenta = pred => [...enCiudad].filter(pred).length;
  const docsDeTel = t => new Set(porTel.get(t).map(f => f.doc_hash));
  return {
    cedula_nombre_distinto: cuenta(d => { const g = porDoc.get(d); return g.some(a => g.some(b => similitud(a.nombre, b.nombre) < 0.8)); }),
    cedula_telefono_distinto: cuenta(d => new Set(porDoc.get(d).map(f => f.tel_hash).filter(Boolean)).size > 1),
    telefono_varias_cedulas: cuenta(d => porDoc.get(d).some(f => f.tel_hash && docsDeTel(f.tel_hash).size > 1)),
    homonimo_en_revision: cuenta(d => porDoc.get(d).some(f => f.nombre_norm && new Set(porNom.get(f.nombre_norm).map(x => x.doc_hash)).size > 1)),
  };
}

const METRICAS = ['en_censo', 'unicos_tras_cruce', 'solicitudes_inclusion', ...ALERTAS.map(a => 'alertas.' + a), 'asignados', 'entregados', 'entregados_con_comprobante', 'confirmo_recibido', 'dice_no_recibido', 'consultados_por_bot'];

// Última respuesta de cada radicado al paso 5 (Verificación) del bot: 1 = la recibió, 0 = dice que no.
const ULT_CONF = `SELECT b.ref, json_extract(b.detalle, '$.recibido') recibido FROM bitacora b
  WHERE b.tipo = 'confirmacion' AND b.id = (SELECT MAX(id) FROM bitacora x WHERE x.tipo = 'confirmacion' AND x.ref = b.ref)`;

function contarCiudad(ciudad) {
  const n = (sql, ...p) => get(sql, ...p).n;
  return {
    ciudad,
    en_censo: n("SELECT COUNT(*) n FROM comerciantes WHERE ciudad = ? AND fuente != 'solicitud_whatsapp'", ciudad),
    unicos_tras_cruce: n("SELECT COUNT(DISTINCT doc_hash) n FROM comerciantes WHERE ciudad = ? AND fuente != 'solicitud_whatsapp'", ciudad),
    solicitudes_inclusion: n("SELECT COUNT(*) n FROM comerciantes WHERE ciudad = ? AND fuente = 'solicitud_whatsapp'", ciudad),
    alertas: {
      fallecido: n("SELECT COUNT(DISTINCT doc_hash) n FROM comerciantes WHERE ciudad = ? AND vigencia = 'fallecido'", ciudad),
      duplicado_mismo_municipio: n("SELECT COUNT(*) n FROM comerciantes WHERE ciudad = ? AND regla_dup = 'misma_cedula_mismo_municipio'", ciudad),
      duplicado_otro_municipio: n("SELECT COUNT(*) n FROM comerciantes WHERE ciudad = ? AND regla_dup = 'misma_cedula_otro_municipio'", ciudad),
      ...cruceInterno(ciudad),
    },
    asignados: n('SELECT COUNT(DISTINCT c.doc_hash) n FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id WHERE c.ciudad = ?', ciudad),
    entregados: n("SELECT COUNT(DISTINCT c.doc_hash) n FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id WHERE c.ciudad = ? AND a.estado = 'entregado'", ciudad),
    entregados_con_comprobante: n("SELECT COUNT(DISTINCT c.doc_hash) n FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id WHERE c.ciudad = ? AND a.estado = 'entregado' AND a.comprobante_url IS NOT NULL", ciudad),
    confirmo_recibido: n(`SELECT COUNT(DISTINCT c.doc_hash) n FROM (${ULT_CONF}) u JOIN comerciantes c ON c.radicado = u.ref WHERE c.ciudad = ? AND u.recibido = 1`, ciudad),
    dice_no_recibido: n(`SELECT COUNT(DISTINCT c.doc_hash) n FROM (${ULT_CONF}) u JOIN comerciantes c ON c.radicado = u.ref WHERE c.ciudad = ? AND u.recibido = 0`, ciudad),
    consultados_por_bot: n("SELECT COUNT(DISTINCT c.doc_hash) n FROM bitacora b JOIN comerciantes c ON c.radicado = b.ref WHERE b.tipo = 'consulta' AND b.ciudad = ?", ciudad),
  };
}

function programasCiudad(ciudad) {
  return all(`SELECT a.programa,
      COUNT(DISTINCT c.doc_hash) asignados,
      COUNT(DISTINCT CASE WHEN a.estado = 'entregado' THEN c.doc_hash END) entregados,
      COUNT(DISTINCT CASE WHEN a.estado = 'entregado' AND a.comprobante_url IS NOT NULL THEN c.doc_hash END) entregados_con_comprobante,
      COALESCE(SUM(CASE WHEN a.estado = 'entregado' THEN a.monto END), 0) monto_entregado,
      COUNT(DISTINCT CASE WHEN c.vigencia = 'fallecido' THEN c.doc_hash END) alerta_fallecido,
      COUNT(DISTINCT CASE WHEN c.regla_dup LIKE 'misma_cedula%' THEN c.id END) alerta_duplicado,
      COUNT(DISTINCT CASE WHEN a.estado = 'entregado' AND u.recibido = 0 THEN c.doc_hash END) dice_no_recibido
    FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id LEFT JOIN (${ULT_CONF}) u ON u.ref = c.radicado WHERE c.ciudad = ? GROUP BY a.programa ORDER BY asignados DESC`, ciudad);
}

function trazabilidad() {
  const crudo = CIUDADES.map(contarCiudad);
  const total = { ciudad: 'Total' };
  for (const m of METRICAS) {
    const ks = m.split('.');
    const suma = ks.length === 1 ? crudo.reduce((a, c) => a + c[m], 0) : crudo.reduce((a, c) => a + c[ks[0]][ks[1]], 0);
    if (ks.length === 1) total[m] = suma; else (total[ks[0]] ||= {})[ks[1]] = suma;
  }
  // Personas únicas en todo el registro (una persona en dos ciudades cuenta una vez).
  total.unicos_tras_cruce = get("SELECT COUNT(DISTINCT doc_hash) n FROM comerciantes WHERE fuente != 'solicitud_whatsapp'").n;
  const ciudades = crudo.map(c => ({ ...c, alertas: { ...c.alertas }, programas: programasCiudad(c.ciudad) }));
  // Supresión: entre ciudades para cada métrica (el total se publica), dentro de cada ciudad entre alertas y entre programas.
  for (const m of METRICAS) supMetrica(ciudades, m);
  for (const c of ciudades) {
    const claves = Object.keys(c.alertas);
    supGrupo(claves.map(k => c.alertas[k])).forEach((v, i) => { c.alertas[claves[i]] = v; });
    for (const m of ['asignados', 'entregados', 'entregados_con_comprobante', 'alerta_fallecido', 'alerta_duplicado', 'dice_no_recibido']) supMetrica(c.programas, m);
    for (const p of c.programas) if (typeof p.entregados !== 'number' || p.entregados < K) p.monto_entregado = null;
  }
  const t = { ...total, alertas: { ...total.alertas } };
  const claves = Object.keys(t.alertas);
  supGrupo(claves.map(k => t.alertas[k])).forEach((v, i) => { t.alertas[claves[i]] = v; });
  return {
    actualizado: new Date().toISOString(), k_min: K,
    nota: 'Conteos de personas únicas (por cédula, cruzada internamente con seudónimo). Celdas de 1 a ' + (K - 1) + ' se muestran como "<' + K + '"; "oculto" es supresión complementaria.',
    verificacion_vigencia: { modo: verificacion.MODO, fuente: verificacion.MODO === 'simulado' ? 'Registro público SIMULADO (demo)' : 'Entidad competente' },
    fuentes: all('SELECT ciudad, fuente, COUNT(*) n FROM comerciantes GROUP BY ciudad, fuente ORDER BY ciudad').map(r => ({ ...r, n: sup(r.n) })),
    ciudades, total: t, bitacora: verificarBitacora(),
  };
}

// Cadena de eventos de un radicado (y de los demás registros de la misma persona), con verificación de cada hash.
function eventosDe(ref) {
  const r = String(ref || '').trim().toUpperCase();
  const radicados = radicadosMismaPersona(r);
  if (!radicados.length) return { ref: r, encontrado: false, eventos: [] };
  const filas = all(`SELECT id, ts, tipo, ref, ciudad, detalle, hash_prev, hash FROM bitacora WHERE ref IN (${radicados.map(() => '?').join(',')}) ORDER BY id`, ...radicados);
  const eventos = filas.map(f => {
    const calc = crypto.createHash('sha256').update([f.hash_prev, f.ts, f.tipo, f.ref, f.ciudad || '', f.detalle || ''].join('|')).digest('hex');
    const det = f.detalle ? JSON.parse(f.detalle) : {};
    delete det.operador;
    return { id: f.id, ts: f.ts, tipo: f.tipo, ciudad: f.ciudad, detalle: det, hash_prev: f.hash_prev, hash: f.hash, hash_ok: calc === f.hash };
  });
  return { ref: r, encontrado: true, registros: radicados.length, eventos, todos_ok: eventos.every(e => e.hash_ok), cadena_global: verificarBitacora() };
}

function ultimosEventos(n = 30) {
  return all('SELECT id, ts, tipo, ref, ciudad, detalle, hash FROM bitacora ORDER BY id DESC LIMIT ?', Math.min(n, 200))
    .map(e => {
      // En la vista pública se ocultan los operadores y se muestra la referencia seudónima.
      const det = e.detalle ? JSON.parse(e.detalle) : {};
      delete det.operador;
      return { ...e, detalle: det, hash: e.hash.slice(0, 16) };
    });
}

// Datos abiertos: CSV agregado por ciudad, programa, tipo y mes (sin personas).
function csvAbierto() {
  const filas = all(`SELECT c.ciudad, a.programa, a.tipo, substr(a.fecha_entregado,1,7) mes, COUNT(*) apoyos, SUM(a.monto) monto
    FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id WHERE a.estado = 'entregado'
    GROUP BY 1,2,3,4 ORDER BY 4,1,2`);
  const head = 'ciudad,programa,tipo_apoyo,mes,apoyos_entregados,monto_cop';
  return [head, ...filas.map(f => [f.ciudad, `"${f.programa}"`, `"${f.tipo}"`, f.mes, f.apoyos < K ? `<${K}` : f.apoyos, f.apoyos < K ? '' : f.monto].join(','))].join('\n');
}

module.exports = { resumen, ultimosEventos, csvAbierto, trazabilidad, eventosDe, supGrupo };
