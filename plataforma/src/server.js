// Servidor único: webhook de WhatsApp, simulador, consulta liviana, tablero público y panel de operadores.
// Sin dependencias externas (Node >= 22.5).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

require('./config');

const store = require('./db');
const bot = require('./bot/flujo');
const wa = require('./channels/whatsapp');
const publico = require('./publico');

const PORT = Number(process.env.PORT || 3000);
// Sin ADMIN_PASSWORD no hay clave conocida: se genera una aleatoria en cada arranque (se avisa en consola, sin mostrarla).
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD !== 'cambie-esta-clave'
  ? process.env.ADMIN_PASSWORD
  : (console.warn('ADMIN_PASSWORD no definida: /operador queda cerrado hasta que la ponga en configuracion.env'), require('node:crypto').randomBytes(24).toString('hex'));
const PUB = path.join(__dirname, 'public');

// Notificaciones pendientes para el simulador (por teléfono).
const bandejaSim = new Map();

// ---------- utilidades HTTP ----------
function enviar(res, status, cuerpo, tipo = 'application/json; charset=utf-8', extra = {}) {
  const data = typeof cuerpo === 'string' || Buffer.isBuffer(cuerpo) ? cuerpo : JSON.stringify(cuerpo);
  res.writeHead(status, { 'Content-Type': tipo, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra });
  res.end(data);
}
function leerCuerpo(req, limite = 2e6) {
  return new Promise((ok, mal) => {
    let b = '';
    req.on('data', c => { b += c; if (b.length > limite) { mal(new Error('Cuerpo muy grande')); req.destroy(); } });
    req.on('end', () => ok(b));
    req.on('error', mal);
  });
}
async function leerJSON(req) { const b = await leerCuerpo(req); return b ? JSON.parse(b) : {}; }
function leerForm(b) { return Object.fromEntries(new URLSearchParams(b)); }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function autorizado(req) {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Basic ')) return false;
  const [, pass] = Buffer.from(h.slice(6), 'base64').toString().split(':');
  const a = Buffer.from(pass || ''), b = Buffer.from(ADMIN_PASSWORD);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function pedirClave(res) {
  res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Operadores"', 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Acceso solo para operadores');
}
function estatico(res, archivo, tipo) {
  fs.readFile(path.join(PUB, archivo), (e, d) => (e ? enviar(res, 404, 'No encontrado', 'text/plain') : enviar(res, 200, d, tipo, { 'Cache-Control': 'public, max-age=60' })));
}

// ---------- bot ----------
const usuarioDe = tel => 'u_' + store.seudonimo(tel).slice(0, 32);
async function atenderMensaje(telefono, texto) {
  return bot.procesar({ usuario: usuarioDe(telefono), telefono, texto });
}
// Aviso proactivo cuando un operador cambia el estado o entrega el apoyo.
async function avisar(comerciante_id) {
  const c = store.db.prepare('SELECT radicado, tel_cifrado FROM comerciantes WHERE id = ?').get(comerciante_id);
  const tel = c && store.descifrar(c.tel_cifrado);
  if (!tel) return;
  const msgs = bot.notificacionEstado(c.radicado);
  if (!bandejaSim.has(tel)) bandejaSim.set(tel, []);
  bandejaSim.get(tel).push(...msgs);
  // Nota: fuera de la ventana de 24 h, Meta exige una plantilla aprobada (template) para avisos.
  wa.enviar(tel, msgs).catch(e => console.error('[aviso]', e.message));
}

// ---------- consulta web liviana (sin JavaScript, para celulares de gama baja) ----------
function paginaLiviana(titulo, cuerpo) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)}</title><style>
body{font:17px/1.5 system-ui,sans-serif;margin:0;background:#f6f7f9;color:#14181f}main{max-width:480px;margin:auto;padding:16px}
h1{font-size:1.3em;margin:.2em 0}label{display:block;margin:.8em 0 .2em;font-weight:600}
input,select,textarea{width:100%;font:inherit;padding:12px;border:1px solid #9aa3af;border-radius:8px;box-sizing:border-box;background:#fff}
button{margin-top:1em;width:100%;padding:14px;font:inherit;font-weight:700;border:0;border-radius:8px;background:#0b5cad;color:#fff}
.caja{background:#fff;border-radius:10px;padding:14px;margin:12px 0;border:1px solid #dde1e6}.ok{border-left:6px solid #1a7f37}.mal{border-left:6px solid #b42318}
a{color:#0b5cad}small{color:#5b6472}</style></head><body><main>${cuerpo}
<p><small>Prototipo de hackathon, no es un canal oficial de ninguna entidad. Es gratis: nadie le puede cobrar por inscribirse ni por recibir el apoyo. <a href="/">Tablero público</a> · <a href="/reportar">Reportar irregularidad</a></small></p></main></body></html>`;
}
const ESTADO_WEB = {
  registrada: 'Registrada: estamos verificando sus datos.',
  en_revision: 'En revisión por un funcionario.',
  posible_duplicado: 'En revisión: hay otro registro con su cédula.',
  validada: 'Validada: está en la lista para recibir apoyo.',
  rechazada: 'No aprobada. Puede pedir revisión en su alcaldía.',
  apoyo_asignado: 'Apoyo asignado, pendiente de entrega.',
  apoyo_entregado: 'Apoyo entregado.',
};
function formConsulta(msg = '', rad = '') {
  return paginaLiviana('Consultar mi solicitud', `<h1>Consultar mi solicitud</h1>${msg}
<form method="get" action="/consulta"><label for="r">Número de solicitud</label><input id="r" name="radicado" placeholder="CLO-4K2P9" value="${esc(rad)}" required autocapitalize="characters">
<label for="u">Últimos 4 números de su cédula</label><input id="u" name="ult4" inputmode="numeric" maxlength="4" required>
<button>Consultar</button></form><p>¿No tiene número? Escríbanos por WhatsApp y toque <b>1. Registrarme</b>.</p>`);
}

// ---------- rutas ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  try {
    // --- WhatsApp Cloud API webhook ---
    if (p === '/webhook' && req.method === 'GET') {
      const ok = url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === (process.env.WA_VERIFY_TOKEN || 'apoyos-verify');
      return ok ? enviar(res, 200, url.searchParams.get('hub.challenge') || '', 'text/plain') : enviar(res, 403, 'token inválido', 'text/plain');
    }
    if (p === '/webhook' && req.method === 'POST') {
      const body = await leerJSON(req);
      enviar(res, 200, { ok: true }); // Meta espera 200 rápido
      for (const m of wa.leerWebhook(body)) {
        const respuestas = await atenderMensaje(m.telefono, m.texto);
        await wa.enviar(m.telefono, respuestas);
      }
      return;
    }

    // --- Simulador de WhatsApp (para demo sin número real) ---
    if (p === '/simulador') return estatico(res, 'simulador.html', 'text/html; charset=utf-8');
    if (p === '/api/sim/mensaje' && req.method === 'POST') {
      const { telefono, texto } = await leerJSON(req);
      const tel = String(telefono || '').replace(/\D/g, '');
      if (tel.length < 7) return enviar(res, 400, { error: 'teléfono inválido' });
      return enviar(res, 200, { respuestas: await atenderMensaje(tel, texto) });
    }
    if (p === '/api/sim/avisos') {
      const tel = String(url.searchParams.get('telefono') || '').replace(/\D/g, '');
      const pend = bandejaSim.get(tel) || [];
      bandejaSim.delete(tel);
      return enviar(res, 200, { avisos: pend });
    }

    // --- Consulta y reporte livianos ---
    if (p === '/consulta') {
      const rad = (url.searchParams.get('radicado') || '').trim().toUpperCase();
      const u4 = (url.searchParams.get('ult4') || '').replace(/\D/g, '');
      if (!rad) return enviar(res, 200, formConsulta(), 'text/html; charset=utf-8');
      const r = store.consultarPorRadicado(rad);
      if (!r || r.c.doc_ult4 !== u4) return enviar(res, 200, formConsulta('<div class="caja mal">No encontramos una solicitud con esos datos. Revíselos e intente de nuevo.</div>', rad), 'text/html; charset=utf-8');
      const apoyos = r.apoyos.map(a => `<li><b>${esc(a.tipo)}</b> de ${esc(a.programa)}${a.monto ? ` por $${a.monto.toLocaleString('es-CO')}` : ''}: ${a.estado === 'entregado' ? `entregado el ${esc(a.fecha_entregado.slice(0, 10))} en ${esc(a.lugar || '')}${a.comprobante_url ? `<br><a href="${esc(a.comprobante_url)}">📄 Descargar comprobante oficial ${esc(a.comprobante_codigo)}</a>` : ''}` : 'pendiente de entrega'}</li>`).join('');
      return enviar(res, 200, paginaLiviana('Mi solicitud', `<h1>Solicitud ${esc(r.c.radicado)}</h1>
<div class="caja ${r.c.estado === 'rechazada' ? 'mal' : 'ok'}"><b>${esc(ESTADO_WEB[r.c.estado] || r.c.estado)}</b><br><small>Ciudad: ${esc(r.c.ciudad)} · Registrada el ${esc(r.c.creado.slice(0, 10))}</small></div>
${apoyos ? `<div class="caja"><b>Apoyos</b><ul>${apoyos}</ul></div>` : ''}<p><a href="/consulta">Consultar otra</a></p>`), 'text/html; charset=utf-8');
    }
    if (p === '/reportar' && req.method === 'GET') {
      const ops = ['Me cobraron por inscribirme', 'Pagué y no me llegó', 'Alguien no afectado recibió', 'Entrega incompleta', 'Otro'];
      return enviar(res, 200, paginaLiviana('Reportar irregularidad', `<h1>Reportar una irregularidad</h1><p>Su reporte es <b>anónimo</b>.</p>
<form method="post" action="/reportar"><label>Ciudad</label><select name="ciudad">${store.CIUDADES.map(c => `<option>${c}</option>`).join('')}</select>
<label>¿Qué pasó?</label><select name="tipo">${ops.map(o => `<option>${o}</option>`).join('')}</select>
<label>Cuéntenos (sin nombres ni teléfonos)</label><textarea name="descripcion" rows="4" maxlength="500"></textarea>
<button>Enviar reporte</button></form>`), 'text/html; charset=utf-8');
    }
    if (p === '/reportar' && req.method === 'POST') {
      const f = leerForm(await leerCuerpo(req, 5000));
      if (!store.CIUDADES.includes(f.ciudad)) return enviar(res, 400, 'Ciudad inválida', 'text/plain');
      const codigo = store.crearReporte({ ciudad: f.ciudad, tipo: String(f.tipo || 'Otro').slice(0, 60), descripcion: String(f.descripcion || '').slice(0, 500) });
      return enviar(res, 200, paginaLiviana('Reporte recibido', `<h1>Gracias</h1><div class="caja ok">Su reporte quedó con el código <b>${esc(codigo)}</b>. Aparecerá contado en el tablero público.</div>`), 'text/html; charset=utf-8');
    }

    // --- Repositorio SIMULADO de comprobantes de la entidad competente ---
    // En producción el enlace apunta al sistema oficial del programa; este sistema solo lo busca y lo entrega.
    let mc;
    // Derecho de petición en Word: enlace aleatorio que vence en 24 h; no se guarda en disco.
    if ((mc = p.match(/^\/peticion\/([A-Za-z0-9_-]{20,40})\.docx$/))) {
      const f = require('./peticion').obtener(mc[1]);
      if (!f) return enviar(res, 404, 'El enlace venció o no existe. Pida la carta de nuevo por WhatsApp.', 'text/plain; charset=utf-8');
      return enviar(res, 200, f.buf, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', { 'Content-Disposition': `attachment; filename="${f.nombreArchivo}"`, 'Cache-Control': 'no-store' });
    }
    if ((mc = p.match(/^\/comprobante\/([A-Z0-9-]{3,40})$/i))) {
      const a = store.db.prepare(`SELECT a.*, c.radicado, c.ciudad FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id WHERE a.comprobante_codigo = ?`).get(mc[1]);
      if (!a) return enviar(res, 404, paginaLiviana('Comprobante', '<h1>Comprobante no encontrado</h1>'), 'text/html; charset=utf-8');
      return enviar(res, 200, paginaLiviana('Comprobante ' + a.comprobante_codigo, `<div class="caja" style="background:#fff8e1"><b>DOCUMENTO SIMULADO PARA LA DEMO.</b> En producción este enlace lleva al comprobante que emite la entidad responsable del programa.</div>
<h1>Comprobante de entrega ${esc(a.comprobante_codigo)}</h1><div class="caja ok">
<b>Entidad que emite:</b> ${esc(a.programa)}<br><b>Solicitud:</b> ${esc(a.radicado)} (${esc(a.ciudad)})<br><b>Apoyo:</b> ${esc(a.tipo)}${a.monto ? ` por $${a.monto.toLocaleString('es-CO')}` : ''}<br>
<b>Fecha de entrega:</b> ${esc(a.fecha_entregado)}<br><b>Lugar:</b> ${esc(a.lugar || '')}</div><p><button onclick="print()">Imprimir o guardar PDF</button></p>`), 'text/html; charset=utf-8');
    }

    // --- Tablero público y datos abiertos ---
    if (p === '/tablero-croma') return estatico(res, 'tablero-croma.html', 'text/html; charset=utf-8');
    if (p === '/api/fuentes') return enviar(res, 200, require('./fuentes').datos(), 'application/json; charset=utf-8', { 'Access-Control-Allow-Origin': '*' });
    if (p === '/trazabilidad') return estatico(res, 'trazabilidad.html', 'text/html; charset=utf-8');
    if (p === '/' || p === '/tablero') return estatico(res, 'tablero.html', 'text/html; charset=utf-8');
    if (p === '/api/publico/resumen' || p === '/api/agregados') return enviar(res, 200, publico.resumen(), 'application/json; charset=utf-8', { 'Access-Control-Allow-Origin': '*' });
    if (p === '/api/trazabilidad') return enviar(res, 200, publico.trazabilidad(), 'application/json; charset=utf-8', { 'Access-Control-Allow-Origin': '*' });
    if (p === '/api/publico/bitacora' && url.searchParams.get('ref')) return enviar(res, 200, publico.eventosDe(url.searchParams.get('ref')), 'application/json; charset=utf-8', { 'Access-Control-Allow-Origin': '*' });
    if (p === '/api/publico/bitacora') return enviar(res, 200, { verificacion: store.verificarBitacora(), eventos: publico.ultimosEventos(Number(url.searchParams.get('n') || 30)) }, 'application/json; charset=utf-8', { 'Access-Control-Allow-Origin': '*' });
    if (p === '/datos-abiertos.csv') return enviar(res, 200, publico.csvAbierto(), 'text/csv; charset=utf-8', { 'Content-Disposition': 'attachment; filename="apoyos_entregados_agregado.csv"' });

    // --- Panel de operadores (clave) ---
    if (p === '/operador' || p.startsWith('/api/op/')) {
      if (!autorizado(req)) return pedirClave(res);
      if (p === '/operador') return estatico(res, 'operador.html', 'text/html; charset=utf-8');

      if (p === '/api/op/comerciantes' && req.method === 'GET') {
        const where = [], args = [];
        const ciudad = url.searchParams.get('ciudad'), estado = url.searchParams.get('estado'), q = url.searchParams.get('q');
        if (ciudad) { where.push('c.ciudad = ?'); args.push(ciudad); }
        if (estado) { where.push('c.estado = ?'); args.push(estado); }
        const fuente = url.searchParams.get('fuente');
        if (fuente) { where.push('c.fuente = ?'); args.push(fuente); }
        if (q) { where.push('(c.radicado LIKE ? OR c.nombre LIKE ? OR c.barrio LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
        const filas = store.db.prepare(`SELECT c.id, c.radicado, c.vigencia, c.regla_dup, c.fuente, c.ciudad, c.nombre, c.doc_ult4, c.actividad, c.perdida, c.barrio,
            c.personas_cargo, c.enfoque, c.afectacion, c.tenencia, c.entidad_destino, c.estado, c.alerta, c.creado, d.radicado duplicado_de_radicado,
            (SELECT COUNT(*) FROM apoyos a WHERE a.comerciante_id = c.id) n_apoyos
          FROM comerciantes c LEFT JOIN comerciantes d ON d.id = c.duplicado_de
          ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY c.id DESC LIMIT 300`).all(...args);
        const conteo = store.db.prepare('SELECT estado, COUNT(*) n FROM comerciantes GROUP BY estado').all();
        return enviar(res, 200, { filas, conteo });
      }
      let m;
      if ((m = p.match(/^\/api\/op\/comerciantes\/(\d+)$/)) && req.method === 'GET') {
        const c = store.db.prepare('SELECT id, radicado, vigencia, vigencia_fuente, regla_dup, fuente, ciudad, nombre, doc_ult4, actividad, perdida, barrio, personas_cargo, enfoque, afectacion, tenencia, entidad_destino, estado, alerta, creado, duplicado_de FROM comerciantes WHERE id = ?').get(Number(m[1]));
        if (!c) return enviar(res, 404, { error: 'no existe' });
        const apoyos = store.db.prepare('SELECT * FROM apoyos WHERE comerciante_id = ? ORDER BY id').all(c.id);
        const eventos = store.db.prepare('SELECT ts, tipo, detalle, hash FROM bitacora WHERE ref = ? ORDER BY id').all(c.radicado);
        const full = store.db.prepare('SELECT doc_hash, tel_hash FROM comerciantes WHERE id = ?').get(c.id);
        const posibles = store.buscarDuplicados({ ...full, nombre: c.nombre, ciudad: c.ciudad, actividad: c.actividad }, c.id);
        return enviar(res, 200, { c, apoyos, eventos, posibles });
      }
      if ((m = p.match(/^\/api\/op\/comerciantes\/(\d+)\/estado$/)) && req.method === 'POST') {
        const { estado } = await leerJSON(req);
        if (!['validada', 'rechazada', 'en_revision', 'posible_duplicado', 'registrada'].includes(estado)) return enviar(res, 400, { error: 'estado inválido' });
        const r = store.cambiarEstado(Number(m[1]), estado, 'operador');
        if (!r) return enviar(res, 404, { error: 'no existe' });
        avisar(r.id);
        return enviar(res, 200, { ok: true });
      }
      if ((m = p.match(/^\/api\/op\/comerciantes\/(\d+)\/apoyo$/)) && req.method === 'POST') {
        const b = await leerJSON(req);
        if (!b.programa || !b.tipo) return enviar(res, 400, { error: 'programa y tipo son obligatorios' });
        const r = store.asignarApoyo(Number(m[1]), { programa: String(b.programa).slice(0, 80), tipo: String(b.tipo).slice(0, 60), monto: Math.max(0, parseInt(b.monto, 10) || 0), lugar: b.lugar ? String(b.lugar).slice(0, 80) : null, operador: 'operador' });
        avisar(Number(m[1]));
        return enviar(res, 200, r);
      }
      if ((m = p.match(/^\/api\/op\/apoyos\/(\d+)\/entregar$/)) && req.method === 'POST') {
        const b = await leerJSON(req);
        const url2 = b.comprobante_url && /^https:\/\//.test(b.comprobante_url) ? String(b.comprobante_url).slice(0, 300) : null;
        const a = store.entregarApoyo(Number(m[1]), 'operador', undefined, { codigo: b.comprobante_codigo ? String(b.comprobante_codigo).slice(0, 40) : null, url: url2 });
        avisar(a.comerciante_id);
        return enviar(res, 200, { ok: true });
      }
      if (p === '/api/op/reportes') return enviar(res, 200, store.db.prepare('SELECT * FROM reportes ORDER BY id DESC LIMIT 200').all());
      // Importar censos de otras fuentes (CSV: ciudad,nombre,cedula,telefono,actividad,perdida,barrio)
      if (p === '/api/op/importar' && req.method === 'POST') {
        const fuente = (url.searchParams.get('fuente') || 'censo').replace(/[^a-z0-9_]/gi, '').slice(0, 40);
        const lineas = (await leerCuerpo(req, 5e6)).split(/\r?\n/).filter(Boolean);
        const cab = lineas.shift().split(',').map(s => s.trim().toLowerCase());
        const out = { importados: 0, duplicados: 0, en_revision: 0, errores: 0 };
        for (const l of lineas) {
          const v = l.split(','); const o = Object.fromEntries(cab.map((k, i) => [k, (v[i] || '').trim()]));
          if (!store.CIUDADES.includes(o.ciudad) || !o.cedula || !o.nombre) { out.errores++; continue; }
          const r = store.crearComerciante({ ...o, fuente, actividad: o.actividad || 'Otro oficio', perdida: o.perdida || 'No informado', consentimiento: true });
          out.importados++;
          if (r.estado === 'posible_duplicado') out.duplicados++;
          if (r.estado === 'en_revision') out.en_revision++;
        }
        return enviar(res, 200, out);
      }
      return enviar(res, 404, { error: 'ruta no encontrada' });
    }

    if (p === '/privacidad') {
      return enviar(res, 200, paginaLiviana('Política de privacidad', `<h1>Política de tratamiento de datos</h1>
<p><b>Apoyos que se pueden seguir</b> es un prototipo del GovTech Hackathon 2026 (reto de MinTIC), operado por baraja.agencia. No es un canal oficial de ninguna entidad pública.</p>
<p><b>Qué datos tratamos.</b> Cuando usted consulta por WhatsApp, usamos su cédula solo para buscarla en los registros de afectados; no se guarda en claro sino como una huella cifrada (HMAC-SHA256). Si deja su caso porque no aparece en el censo, guardamos el nombre, la ciudad, el barrio o la comuna, la actividad y la situación que usted indique; la cédula y el teléfono se guardan cifrados.</p>
<p><b>Para qué.</b> Únicamente para informarle el estado de su apoyo y avisarle de novedades. Nunca publicamos datos personales: el tablero público solo muestra cifras agregadas.</p>
<p><b>Sus derechos (Ley 1581 de 2012).</b> Puede conocer, actualizar, rectificar o pedir que borremos sus datos, y revocar su autorización, escribiendo "borrar mis datos" a este mismo canal.</p>
<p><b>Datos de la demostración.</b> Durante el hackathon el sistema solo contiene datos de prueba ficticios.</p>`), 'text/html; charset=utf-8');
    }
    if (p === '/salud') return enviar(res, 200, { ok: true, whatsapp: wa.activo() });
    return enviar(res, 404, 'No encontrado', 'text/plain; charset=utf-8');
  } catch (e) {
    console.error(e);
    if (!res.headersSent) enviar(res, 500, { error: 'Error interno' });
  }
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Apoyos que se pueden seguir en http://localhost:${PORT}`);
    console.log(`  Tablero público:  /    Simulador WhatsApp: /simulador    Consulta: /consulta    Operadores: /operador`);
    console.log(`  WhatsApp Cloud API: ${wa.activo() ? 'activo' : 'inactivo (configure WA_TOKEN y WA_PHONE_NUMBER_ID)'}`);
  });
}
module.exports = server;
