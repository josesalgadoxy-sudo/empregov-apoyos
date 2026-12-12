// Contraste con SECOP II por la API pública de datos.gov.co (conjunto jbjy-vk9h, sin clave).
// Compara valor, pagado y estado con lo que trajo Croma (src/datos/datos-reales.json) y guarda src/datos/secop-api.json.
const fs = require('node:fs');
const path = require('node:path');
const { datos } = require('../src/fuentes');
(async () => {
  const D = datos();
  const ids = D.secop.contratos.map(c => `'${c.id}'`).join(',');
  const url = 'https://www.datos.gov.co/resource/jbjy-vk9h.json?$select=id_contrato,valor_del_contrato,valor_pagado,estado_contrato,ultima_actualizacion&$where=' + encodeURIComponent(`id_contrato in(${ids})`);
  const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('datos.gov.co respondió ' + r.status);
  const filas = await r.json();
  const out = D.secop.contratos.map(c => {
    const f = filas.find(x => x.id_contrato === c.id);
    if (!f) return { id: c.id, encontrado: false };
    const valor = Number(f.valor_del_contrato), pagado = Number(f.valor_pagado);
    return { id: c.id, encontrado: true, valor, pagado, estado: f.estado_contrato, coincide: valor === c.valor && pagado === c.pagado && f.estado_contrato === c.estado };
  });
  fs.writeFileSync(path.join(__dirname, '..', 'src', 'datos', 'secop-api.json'), JSON.stringify({ consultado: new Date().toISOString(), url, contratos: out }, null, 1));
  for (const o of out) console.log(o.id, o.encontrado ? (o.coincide ? 'coincide con Croma' : `CAMBIÓ: valor ${o.valor}, pagado ${o.pagado}, estado ${o.estado}`) : 'no aparece en la API');
})().catch(e => { console.error('Falló la consulta a datos.gov.co:', e.message); process.exit(1); });
