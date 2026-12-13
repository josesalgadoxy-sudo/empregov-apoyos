// Cifras oficiales REALES por ciudad (traídas con el conector Croma y páginas oficiales; ver src/datos/datos-reales.json).
// Reemplaza en el bot las cifras de la base de prueba: en público solo se muestran datos reales con fuente.
const fs = require('node:fs');
const path = require('node:path');
const ARCH = path.join(__dirname, 'datos', 'datos-reales.json');
let cache = null, mtime = 0;
function datos() {
  const st = fs.statSync(ARCH);
  if (!cache || st.mtimeMs !== mtime) { cache = JSON.parse(fs.readFileSync(ARCH, 'utf8')); mtime = st.mtimeMs; }
  return cache;
}
const n = x => Number(x).toLocaleString('es-CO');
const M = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fecha = s => { const [y, m, d] = String(s).split('-'); return d ? `${+d}-${M[m - 1]}` : `${M[m - 1]}-${y}`; };

function cifrasOficiales(ciudad) {
  const D = datos();
  const lineas = [`📊 *${ciudad}*: cifras oficiales publicadas`];
  for (const p of D.programas.filter(x => x.ciudad === ciudad)) {
    let t = `• ${p.programa}: `;
    if (p.pagados != null && p.registrados) t += `${n(p.pagados)} de ${n(p.registrados)} ${p.unidad} ya cobraron`;
    else if (p.pagados != null) t += `${n(p.pagados)} ${p.unidad} entregados`;
    else if (p.pagados_texto) t += `${p.pagados_texto} de ${n(p.registrados)} ${p.unidad}`;
    else t += `${n(p.registrados)} ${p.unidad} aprobados; no hay cifra oficial de cuántos cobraron`;
    t += ` (corte ${fecha(p.corte)}; fuente: ${p.fuente})`;
    lineas.push(t);
  }
  const al = (D.por_aclarar || []).filter(a => a.ciudad === ciudad);
  if (al.length) lineas.push('', '🔎 Datos por aclarar con ' + al[0].entidad + ': ' + al.map(a => a.titulo).join('. ') + '.');
  lineas.push('', 'Son cifras agregadas de la alcaldía; no son datos personales. El detalle y las fuentes están en el tablero público.');
  return lineas.join('\n');
}

module.exports = { datos, cifrasOficiales, ARCH };
