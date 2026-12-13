// Bot NO conversacional: máquina de estados con menús numerados y botones.
// Independiente del canal: recibe { usuario, telefono, texto } y devuelve una lista de mensajes
// { tipo: 'texto' | 'botones' | 'lista', cuerpo, opciones: [{ id, titulo }] }.
// La persona siempre puede responder con el número de la opción o tocando el botón.
const store = require('../db');
const fuentes = require('../fuentes');

// Foco del reto: personas YA registradas en los censos de las alcaldías consultan si su apoyo fue entregado.
const MENU = [
  { id: 'm_consulta', titulo: '¿Ya me entregaron el apoyo?' },
  { id: 'm_reporte', titulo: 'Reportar un problema' },
  { id: 'm_cifras', titulo: 'Ver cifras de mi ciudad' },
  { id: 'm_registro', titulo: 'No aparezco en el censo' }, // genera una solicitud de inclusión a la alcaldía
];
const CIUDADES = store.CIUDADES.map(c => ({ id: 'c_' + c, titulo: c }));
const ACTIVIDADES = [
  'Vendedor ambulante', 'Vendedor estacionario', 'Tienda o microcomercio', 'Venta de comida', 'Emprendimiento en casa', 'Otro oficio',
].map((t, i) => ({ id: 'a_' + i, titulo: t }));
// Campos de la solicitud de inclusión, parametrizados con base en el censo de damnificados (RUD de la UNGRD).
const AFECTACION = ['Vivienda', 'Negocio o puesto', 'Vivienda y negocio'].map((t, i) => ({ id: 'af_' + i, titulo: t }));
const TENENCIA = ['Propia', 'Arriendo', 'Familiar o prestada', 'Otra'].map((t, i) => ({ id: 't_' + i, titulo: t }));
const NO_ENCONTRADO = [{ id: 'solicitar', titulo: 'Enviar solicitud' }, { id: 'volver', titulo: 'Volver al menú' }];
const ENTIDAD = ciudad => `Alcaldía de ${ciudad} · Gestión del Riesgo de Desastres`;
const PERDIDAS = [
  'Perdí mi punto de venta', 'Perdí mercancía', 'Perdí ambos', 'Me tocó moverme de zona', 'Bajaron mis ventas',
].map((t, i) => ({ id: 'p_' + i, titulo: t }));
const ENFOQUES = [
  'Mujer cabeza de hogar', 'Persona con discapacidad', 'Comunidad étnica', 'Joven (18 a 28)', 'Persona mayor', 'Ninguno',
].map((t, i) => ({ id: 'e_' + i, titulo: t }));
const TIPOS_REPORTE = [
  'Me cobraron por inscribirme', 'Pagué y no me llegó', 'Alguien no afectado recibió', 'Entrega incompleta', 'Otro',
].map((t, i) => ({ id: 'r_' + i, titulo: t }));
const SI_NO = [{ id: 'si', titulo: 'Sí, acepto' }, { id: 'no', titulo: 'No acepto' }];
const CONFIRMAR = [{ id: 'ok', titulo: 'Sí, está bien' }, { id: 'corregir', titulo: 'Empezar de nuevo' }];

const ESTADOS_TXT = {
  registrada: '📝 Registrada. Estamos verificando sus datos.',
  en_revision: '🔎 En revisión. Un funcionario está revisando su caso.',
  posible_duplicado: '🔎 En revisión. Encontramos otro registro con su cédula y lo estamos revisando.',
  validada: '✅ Validada. Usted está en la lista para recibir apoyo.',
  rechazada: '❌ No aprobada. Puede pedir revisión en la oficina de su alcaldía.',
  apoyo_asignado: '📦 Apoyo asignado. Pronto le avisamos dónde y cuándo recibirlo.',
  apoyo_entregado: '🎉 Apoyo entregado.',
};

const BASE_URL = () => (process.env.BASE_URL || 'http://localhost:' + (process.env.PORT || 3000)).replace(/\/$/, '');
const enlace = u => (/^https?:/.test(u) ? u : BASE_URL() + u);
const txt = cuerpo => ({ tipo: 'texto', cuerpo });
const botones = (cuerpo, opciones) => ({ tipo: 'botones', cuerpo, opciones });
const lista = (cuerpo, opciones, boton = 'Ver opciones') => ({ tipo: 'lista', cuerpo, opciones, boton });

function menuPrincipal(saludo) {
  return lista(
    (saludo ? saludo + '\n\n' : '') + '¿Qué quiere hacer? Toque una opción o escriba el número.',
    MENU, 'Ver opciones');
}

// Acepta el id del botón, el número de la opción o el texto exacto.
function elegir(entrada, opciones) {
  const t = String(entrada || '').trim();
  const byId = opciones.find(o => o.id === t);
  if (byId) return byId;
  const n = parseInt(t, 10);
  if (String(n) === t && n >= 1 && n <= opciones.length) return opciones[n - 1];
  const norm = store.normalizarNombre(t);
  return opciones.find(o => store.normalizarNombre(o.titulo) === norm) || null;
}

function cargarSesion(usuario) {
  const s = store.db.prepare('SELECT estado, datos FROM sesiones_bot WHERE usuario = ?').get(usuario);
  return s ? { estado: s.estado, datos: JSON.parse(s.datos) } : { estado: 'inicio', datos: {} };
}
function guardarSesion(usuario, estado, datos) {
  store.db.prepare(`INSERT INTO sesiones_bot (usuario, estado, datos, actualizado) VALUES (?,?,?,datetime('now'))
    ON CONFLICT(usuario) DO UPDATE SET estado = excluded.estado, datos = excluded.datos, actualizado = excluded.actualizado`)
    .run(usuario, estado, JSON.stringify(datos || {}));
}

function textoEstado(r) {
  const { c, apoyos } = r;
  const lineas = [`Solicitud *${c.radicado}* (${c.ciudad})`, ESTADOS_TXT[c.estado] || c.estado];
  for (const a of apoyos) {
    const monto = a.monto ? ` por $${a.monto.toLocaleString('es-CO')}` : '';
    if (a.estado === 'entregado') {
      lineas.push(`• ${a.tipo}${monto} de ${a.programa}: entregado el ${a.fecha_entregado.slice(0, 10)} en ${a.lugar || 'su ciudad'}.`);
      if (a.comprobante_url) lineas.push(`  📄 Comprobante oficial ${a.comprobante_codigo}: ${enlace(a.comprobante_url)}`);
    }
    else lineas.push(`• ${a.tipo}${monto} de ${a.programa}: asignado, pendiente de entrega.`);
  }
  if (apoyos.some(a => a.estado === 'entregado')) lineas.push('\nSi algo no coincide con lo que recibió, elija 2 en el menú para reportarlo.');
  return lineas.join('\n');
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fec = f => { const [y, m, d] = String(f).slice(0, 10).split('-'); return `${+d}-${MESES[+m - 1]}-${y}`; };
const pesos = n => '$' + Number(n).toLocaleString('es-CO');
const censoDe = r => (r.fuente || '').startsWith('banco_ficticio:') ? r.fuente.slice(15) : (FUENTE_TXT[r.fuente] || r.fuente);
const confirmo = radicado => store.db.prepare("SELECT detalle FROM bitacora WHERE tipo = 'confirmacion' AND ref = ? ORDER BY id DESC LIMIT 1").get(radicado);

// Los mismos 5 pasos que muestra la página web: Registro, Validación, Asignación, Entrega y Verificación.
function pasos(regs, entregados, pendientes) {
  const ok = '✅', cur = '⏳', no = '❌', alerta = '⚠️', nada = '⚪';
  const P = [[ok, 'Registro', regs.map(censoDe).join(', ')], [ok, 'Validación', 'sus datos coinciden con el censo'], [nada, 'Asignación', ''], [nada, 'Entrega', ''], [nada, 'Verificación', 'usted confirma por WhatsApp que la recibió']];
  const estados = regs.map(r => r.estado);
  if (entregados.length) {
    const a = entregados[0];
    P[2] = [ok, 'Asignación', a.programa + (a.monto ? ' · ' + pesos(a.monto) : '')];
    P[3] = [ok, 'Entrega', fec(a.fecha_entregado) + (a.lugar ? ' · ' + a.lugar : '')];
    const c = regs.map(r => confirmo(r.radicado)).find(Boolean);
    P[4] = c ? (JSON.parse(c.detalle).recibido ? [ok, 'Verificación', 'usted confirmó que la recibió'] : [alerta, 'Verificación', 'usted reportó que no la recibió; la alcaldía debe revisarlo'])
      : [cur, 'Verificación', 'falta que usted confirme que la recibió'];
  } else if (pendientes.length) {
    const a = pendientes[0];
    P[2] = [ok, 'Asignación', a.programa + (a.monto ? ' · ' + pesos(a.monto) : '') + ' · aprobado el ' + fec(a.fecha_asignado)];
    P[3] = [cur, 'Entrega', 'pendiente de cobro' + (a.lugar ? ' en ' + a.lugar : '')];
  } else if (estados.includes('rechazada')) {
    P[1] = [no, 'Validación', 'no aprobada; puede pedir revisión en su alcaldía'];
  } else if (estados.some(e => ['registrada', 'en_revision', 'posible_duplicado'].includes(e))) {
    P[1] = [alerta, 'Validación', 'en revisión: hay un dato que la alcaldía debe confirmar'];
  } else {
    P[2] = [no, 'Asignación', 'está en el censo, sin apoyo asignado a la fecha'];
  }
  return P.map(([i, t, d], k) => `${i} ${k + 1}. ${t}${d ? ': ' + d : ''}`).join('\n');
}

// Une lo que aparece de una misma persona en los distintos censos y programas.
function textoConsolidado(regs) {
  const lineas = [];
  const entregados = [], pendientes = [];
  for (const reg of regs) {
    for (const a of store.consultarPorRadicado(reg.radicado).apoyos) {
      (a.estado === 'entregado' ? entregados : pendientes).push({ ...a, ciudad: reg.ciudad });
    }
  }
  const donde = [...new Set(regs.map(r => `${r.ciudad} (${censoDe(r)}) · ID ${r.radicado}`))].join('\n');
  lineas.push(`Lo encontramos en:\n${donde}`);
  for (const r of regs) store.registrarConsulta(r.id, 'whatsapp');
  if (regs.length > 1) lineas.push('ℹ️ Aparece en más de un censo. Lo unimos para que no reciba ni pierda apoyos por error.');
  lineas.push('\n*En qué va su ayuda:*\n' + pasos(regs, entregados, pendientes));
  for (const a of entregados) {
    if (!a.comprobante_url) continue;
    lineas.push(a.comprobante_codigo === 'ENLACE-OFICIAL'
      ? `\n📄 El recibo lo da la entidad. Consúltelo aquí: ${enlace(a.comprobante_url)}`
      : `\n📄 Comprobante ${a.comprobante_codigo}: ${enlace(a.comprobante_url)}`);
  }
  lineas.push('\nLe avisaremos por aquí cuando haya novedades.');
  return lineas.join('\n');
}
// Paso 5 (Verificación): si figura una entrega sin confirmar, se le pregunta a la persona si la recibió.
const RECIBIO = [{ id: 'recibi', titulo: 'Sí, la recibí' }, { id: 'no_recibi', titulo: 'No la he recibido' }, { id: 'luego', titulo: 'Volver al menú' }];
function resultadoConsulta(ir, regs) {
  const msg = txt(textoConsolidado(regs));
  const sinConfirmar = regs.filter(r => store.consultarPorRadicado(r.radicado).apoyos.some(a => a.estado === 'entregado') && !confirmo(r.radicado));
  if (sinConfirmar.length) return ir('con_confirmar', { radicados: sinConfirmar.map(r => r.radicado) }, msg, botones('La alcaldía reporta su ayuda como *entregada*. ¿Usted ya la recibió?', RECIBIO));
  return ir('menu', {}, msg, menuPrincipal());
}
const FUENTE_TXT = { censo_cali_fuae: 'Formulario Único de Afectación, Cali', censo_manizales: 'censo Alcaldía de Manizales', censo_pereira: 'censo Alcaldía de Pereira', ruvip_pereira: 'RUVIP Pereira', whatsapp: 'reportado por WhatsApp', web: 'reportado en la web', solicitud_whatsapp: 'solicitud de inclusión por WhatsApp' };

function cifrasCiudad(ciudad) {
  const q = (sql, ...p) => store.db.prepare(sql).get(...p);
  const reg = q("SELECT COUNT(*) n FROM comerciantes WHERE ciudad = ? AND COALESCE(alerta,'') NOT LIKE 'Misma cédula%'", ciudad).n;
  const ent = q("SELECT COUNT(DISTINCT a.comerciante_id) n, COALESCE(SUM(a.monto),0) m FROM apoyos a JOIN comerciantes c ON c.id = a.comerciante_id WHERE c.ciudad = ? AND a.estado = 'entregado'", ciudad);
  const dup = q("SELECT COUNT(*) n FROM comerciantes WHERE ciudad = ? AND alerta LIKE 'Misma cédula%'", ciudad).n;
  const rep = q('SELECT COUNT(*) n FROM reportes WHERE ciudad = ?', ciudad).n;
  return `📊 *${ciudad}* hoy:\n• ${reg} comerciantes registrados\n• ${ent.n} ya recibieron apoyo\n• $${Number(ent.m).toLocaleString('es-CO')} entregados en total\n• ${dup} registros duplicados detenidos\n• ${rep} reportes ciudadanos\n\nVea el tablero completo en la web pública. No mostramos datos personales.`;
}

/**
 * Procesa un mensaje entrante.
 * @param {{usuario: string, telefono?: string, texto: string}} m
 * @returns {Array} mensajes a enviar
 */
function iniciarSolicitud(ir) {
  return ir('reg_consentimiento', {},
    botones('Si el sismo lo afectó y no aparece en el censo, podemos enviar una *solicitud de inclusión* a la alcaldía de su municipio para que la revise y valide. Son 8 preguntas cortas.\nUsamos sus datos *solo* para esa solicitud, según la Ley 1581 de 2012. Su cédula y su teléfono se guardan cifrados y nunca se publican. Puede pedir que los borremos cuando quiera.\n\n¿Acepta?', SI_NO));
}

function procesar({ usuario, telefono, texto }) {
  const entrada = String(texto || '').trim();
  const s = cargarSesion(usuario);
  const d = s.datos;
  const ir = (estado, datos, ...msgs) => { guardarSesion(usuario, estado, datos); return msgs; };
  const low = store.normalizarNombre(entrada);

  // Enlace directo desde la página de consulta (wa.me/...?text=No aparezco en el censo).
  if (/^(no aparezco|solicitud|solicitar inclusion)/.test(low)) return iniciarSolicitud(ir);
  // Botón "Consultar por WhatsApp" de la página web.
  if (/consultar mi ayuda/.test(low)) return ir('con_cedula', {}, txt('Escriba su número de *cédula*, solo los números. La usamos solo para buscarlo en los censos de las alcaldías; no queda guardada.'));

  // Palabras de escape en cualquier momento.
  if (['menu', 'inicio', 'hola', 'buenas', 'buenos dias', 'buenas tardes', 'cancelar', '0'].includes(low) || s.estado === 'inicio') {
    return ir('menu', {}, menuPrincipal('👋 Hola. Este es el WhatsApp de *Colombia Solidaria*, para seguir las ayudas por el sismo del 10 de agosto en Manizales, Pereira y Cali. Si usted está en el censo de su alcaldía, aquí puede saber en qué va su ayuda.\nEs gratis. Nadie le puede cobrar por esto.'));
  }

  switch (s.estado) {
    case 'menu': {
      const o = elegir(entrada, MENU);
      if (!o) return ir('menu', d, txt('No entendí. Responda con un número del 1 al 4.'), menuPrincipal());
      if (o.id === 'm_registro') return iniciarSolicitud(ir);
      if (o.id === 'm_consulta') {
        return ir('con_cedula', {}, txt('Escriba su número de *cédula*, solo los números. La usamos solo para buscarlo en los censos de las alcaldías; no queda guardada.'));
      }
      if (o.id === 'm_reporte') {
        return ir('rep_ciudad', {}, botones('Su reporte es *anónimo*. ¿En qué ciudad pasó?', CIUDADES));
      }
      return ir('cif_ciudad', {}, botones('¿De qué ciudad quiere ver las cifras?', CIUDADES));
    }

    // ---------- Solicitud de inclusión en el censo (va a la alcaldía del municipio) ----------
    case 'reg_consentimiento': {
      const o = elegir(entrada, SI_NO);
      if (!o) return ir(s.estado, d, botones('Toque una opción: 1 Sí, acepto · 2 No acepto', SI_NO));
      if (o.id === 'no') return ir('menu', {}, txt('Entendido, no guardamos nada. Si cambia de opinión, escriba *menu*.'), menuPrincipal());
      return ir('reg_ciudad', { consentimiento: true }, botones('1/8 · ¿En qué municipio lo afectó el sismo?', CIUDADES));
    }
    case 'reg_ciudad': {
      const o = elegir(entrada, CIUDADES);
      if (!o) return ir(s.estado, d, botones('Elija 1 Manizales, 2 Pereira o 3 Cali.', CIUDADES));
      return ir('reg_nombre', { ...d, ciudad: o.titulo }, txt('2/8 · Escriba su *nombre completo*, como aparece en su cédula.'));
    }
    case 'reg_nombre': {
      if (entrada.length < 5 || !/[a-záéíóúñ]{2,}\s+[a-záéíóúñ]{2,}/i.test(entrada)) return ir(s.estado, d, txt('Escriba nombre y apellido, por ejemplo: *María Pérez*.'));
      return ir('reg_cedula', { ...d, nombre: entrada.replace(/\s+/g, ' ') }, txt('3/8 · Escriba su número de *cédula*, solo los números.'));
    }
    case 'reg_cedula': {
      const ced = entrada.replace(/\D/g, '');
      if (ced.length < 6 || ced.length > 10) return ir(s.estado, d, txt('La cédula debe tener entre 6 y 10 números. Intente de nuevo.'));
      // Si ya está en un censo o ya pidió inclusión, no se crea otra solicitud.
      const previo = store.db.prepare('SELECT radicado, ciudad FROM comerciantes WHERE doc_hash = ? ORDER BY id LIMIT 1').get(store.seudonimo(ced));
      if (previo) {
        return ir('menu', {}, txt(`Esa cédula ya está registrada con la solicitud *${previo.radicado}* (${previo.ciudad}). No necesita registrarse otra vez. Use la opción 1 para consultarla.`), menuPrincipal());
      }
      return ir('reg_afectacion', { ...d, cedula: ced }, botones('4/8 · ¿Qué afectó el sismo?', AFECTACION));
    }
    case 'reg_afectacion': {
      const o = elegir(entrada, AFECTACION);
      if (!o) return ir(s.estado, d, botones('Elija 1 Vivienda, 2 Negocio o 3 Vivienda y negocio.', AFECTACION));
      return ir('reg_tenencia', { ...d, afectacion: o.titulo }, botones('5/8 · El lugar afectado es…', TENENCIA));
    }
    case 'reg_tenencia': {
      const o = elegir(entrada, TENENCIA);
      if (!o) return ir(s.estado, d, lista('Elija un número de la lista.', TENENCIA));
      return ir('reg_cargo', { ...d, tenencia: o.titulo }, txt('6/8 · ¿Cuántas personas viven en su hogar, contándose usted? Escriba un número.'));
    }
    case 'reg_cargo': {
      const n = parseInt(entrada, 10);
      if (!(n >= 1 && n <= 20)) return ir(s.estado, d, txt('Escriba un número entre 1 y 20.'));
      return ir('reg_actividad', { ...d, personas_cargo: n }, lista('7/8 · ¿A qué se dedica?', ACTIVIDADES));
    }
    case 'reg_actividad': {
      const o = elegir(entrada, ACTIVIDADES);
      if (!o) return ir(s.estado, d, lista('Elija un número de la lista.', ACTIVIDADES));
      return ir('reg_barrio', { ...d, actividad: o.titulo }, txt('8/8 · ¿En qué *barrio o comuna* fue la afectación? (no ponga su dirección)'));
    }
    case 'reg_barrio': {
      if (entrada.length < 2) return ir(s.estado, d, txt('Escriba el nombre del barrio o la comuna.'));
      const nd = { ...d, barrio: entrada.slice(0, 60) };
      const resumen = `Revise su solicitud para la *${ENTIDAD(nd.ciudad)}*:\n• Municipio: ${nd.ciudad}\n• Nombre: ${nd.nombre}\n• Cédula: terminada en ${nd.cedula.slice(-4)}\n• Afectación: ${nd.afectacion}\n• Tenencia: ${nd.tenencia}\n• Personas en el hogar: ${nd.personas_cargo}\n• Actividad: ${nd.actividad}\n• Barrio o comuna: ${nd.barrio}\n\n¿La enviamos?`;
      return ir('reg_confirmar', nd, botones(resumen, CONFIRMAR));
    }
    case 'reg_confirmar': {
      const o = elegir(entrada, CONFIRMAR);
      if (!o) return ir(s.estado, d, botones('Toque 1 para enviarla o 2 para empezar de nuevo.', CONFIRMAR));
      if (o.id === 'corregir') return ir('reg_ciudad', { consentimiento: true }, botones('Empecemos de nuevo. ¿En qué municipio lo afectó el sismo?', CIUDADES));
      const entidad = ENTIDAD(d.ciudad);
      const r = store.crearComerciante({ ...d, telefono, perdida: d.afectacion, enfoque: 'No informado', entidad_destino: entidad, fuente: 'solicitud_whatsapp' });
      return ir('menu', {},
        txt(`✅ Solicitud enviada a la *${entidad}*.\nSu número de solicitud es:\n\n*${r.radicado}*\n\nGuárdelo. Un funcionario revisará sus datos y decidirá si lo incluye en el censo de damnificados. Esto todavía *no* es una inscripción ni le asigna un apoyo.\nLe avisaremos por este chat cuando cambie el estado. Puede consultarlo con la opción 1.`),
        menuPrincipal());
    }

    // ---------- Consulta por cédula en los censos existentes ----------
    case 'con_cedula': {
      const ced = entrada.replace(/\D/g, '');
      if (ced.length < 6 || ced.length > 10) return ir(s.estado, d, txt('La cédula debe tener entre 6 y 10 números. Intente de nuevo, o escriba *menu*.'));
      const regs = store.registrosPorCedula(ced);
      if (!regs.length) {
        return ir('con_no_encontrado', {}, botones('No encontramos esa cédula en los censos de Manizales, Pereira ni Cali.\nSi el sismo lo afectó, podemos enviar una *solicitud de inclusión* a la alcaldía de su municipio para que la revisen. ¿Quiere enviarla?', NO_ENCONTRADO));
      }
      // Verificación: el número de WhatsApp coincide con el del censo, o la persona confirma su nombre.
      const tel = telefono ? store.seudonimo(telefono) : null;
      if (tel && regs.some(r => r.tel_hash === tel)) {
        return resultadoConsulta(ir, regs);
      }
      return ir('con_nombre', { ced, intentos: 0 }, txt('Para proteger sus datos, escriba su *primer nombre y primer apellido*, como aparecen en su cédula.'));
    }
    case 'con_confirmar': {
      const o = elegir(entrada, RECIBIO);
      if (!o) return ir(s.estado, d, botones('Toque 1 si ya la recibió, 2 si no la ha recibido o 3 para volver.', RECIBIO));
      if (o.id === 'luego') return ir('menu', {}, menuPrincipal());
      const recibido = o.id === 'recibi';
      for (const rad of d.radicados || []) {
        const c = store.consultarPorRadicado(rad).c;
        store.registrarEvento('confirmacion', rad, c.ciudad, { recibido, canal: 'whatsapp' });
        if (!recibido) store.crearReporte({ ciudad: c.ciudad, tipo: 'Figura entregado y no lo recibí', descripcion: null, radicado_ref: rad });
      }
      return ir('menu', {}, txt(recibido
        ? '✅ Gracias. Quedó confirmado que la recibió (paso 5, Verificación). Esto ayuda a que todos puedan seguir las ayudas.'
        : '⚠️ Gracias por avisar. Quedó un reporte para que la alcaldía revise esa entrega. No tiene que hacer nada más por ahora; le avisaremos por aquí.'), menuPrincipal());
    }
    case 'con_no_encontrado': {
      const o = elegir(entrada, NO_ENCONTRADO);
      if (o && o.id === 'solicitar') return iniciarSolicitud(ir);
      return ir('menu', {}, menuPrincipal());
    }
    case 'con_nombre': {
      const regs = store.registrosPorCedula(d.ced);
      // Coincide si al menos dos palabras escritas (nombre y apellido) están en el nombre registrado, tolerando tildes y errores leves.
      const escritas = store.normalizarNombre(entrada).split(' ').filter(w => w.length > 1);
      const ok = escritas.length >= 2 && regs.some(r => {
        const reg = store.normalizarNombre(r.nombre).split(' ');
        return escritas.filter(w => reg.some(x => x === w || store.similitud(x, w) >= 0.8)).length >= 2;
      });
      if (!ok) {
        const intentos = (d.intentos || 0) + 1;
        if (intentos >= 2) return ir('menu', {}, txt('Los datos no coinciden. Por seguridad volvemos al menú. Si cree que hay un error, elija la opción 2 para reportarlo.'), menuPrincipal());
        return ir(s.estado, { ...d, intentos }, txt('El nombre no coincide. Intente de nuevo, por ejemplo: *María Pérez*.'));
      }
      return resultadoConsulta(ir, regs);
    }

    // ---------- Consulta por número de solicitud ----------
    case 'con_radicado': {
      const r = store.consultarPorRadicado(entrada);
      if (!r) return ir(s.estado, d, txt('No encontramos ese número. Revíselo e intente de nuevo, o escriba *menu* para volver.'));
      return ir('con_ult4', { radicado: r.c.radicado }, txt('Para proteger sus datos, escriba los *últimos 4 números* de su cédula.'));
    }
    case 'con_ult4': {
      const r = store.consultarPorRadicado(d.radicado);
      if (!r || entrada.replace(/\D/g, '') !== r.c.doc_ult4) {
        const intentos = (d.intentos || 0) + 1;
        if (intentos >= 3) return ir('menu', {}, txt('Los números no coinciden. Por seguridad volvemos al menú.'), menuPrincipal());
        return ir(s.estado, { ...d, intentos }, txt('Los números no coinciden. Intente de nuevo.'));
      }
      return ir('menu', {}, txt(textoEstado(r)), menuPrincipal());
    }

    // ---------- Reporte de irregularidades ----------
    case 'rep_ciudad': {
      const o = elegir(entrada, CIUDADES);
      if (!o) return ir(s.estado, d, botones('Elija 1 Manizales, 2 Pereira o 3 Cali.', CIUDADES));
      return ir('rep_tipo', { ciudad: o.titulo }, lista('¿Qué pasó?', TIPOS_REPORTE));
    }
    case 'rep_tipo': {
      const o = elegir(entrada, TIPOS_REPORTE);
      if (!o) return ir(s.estado, d, lista('Elija un número de la lista.', TIPOS_REPORTE));
      return ir('rep_desc', { ...d, tipo: o.titulo }, txt('Cuéntenos en pocas palabras qué pasó (sin nombres ni teléfonos). Si no quiere escribir, envíe *1*.'));
    }
    case 'rep_desc': {
      const desc = entrada === '1' ? null : entrada.slice(0, 500);
      const codigo = store.crearReporte({ ciudad: d.ciudad, tipo: d.tipo, descripcion: desc });
      return ir('menu', {}, txt(`Gracias. Su reporte anónimo quedó con el código *${codigo}*. Aparecerá contado en el tablero público.`), menuPrincipal());
    }

    // ---------- Cifras ----------
    case 'cif_ciudad': {
      const o = elegir(entrada, CIUDADES);
      if (!o) return ir(s.estado, d, botones('Elija 1 Manizales, 2 Pereira o 3 Cali.', CIUDADES));
      return ir('menu', {}, txt(fuentes.cifrasOficiales(o.titulo)), menuPrincipal());
    }
  }
  return ir('menu', {}, menuPrincipal());
}

// Mensaje proactivo cuando cambia el estado (se envía por el canal disponible).
function notificacionEstado(radicado) {
  const r = store.consultarPorRadicado(radicado);
  return r ? [txt('🔔 Novedad en su solicitud\n\n' + textoEstado(r))] : [];
}

module.exports = { procesar, notificacionEstado, elegir, MENU, textoConsolidado };
