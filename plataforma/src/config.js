// Carga configuración simple (.env o configuracion.env) si existe. Lo usan el servidor, la base y los scripts,
// para que todos usen la misma HASH_SALT (si no, la búsqueda por cédula no encuentra nada).
const fs = require('node:fs');
const path = require('node:path');
for (const f of ['.env', 'configuracion.env']) {
  try {
    for (const l of fs.readFileSync(path.join(__dirname, '..', f), 'utf8').split(/\r?\n/)) {
      const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && m[2] && !(m[1] in process.env)) process.env[m[1]] = m[2];
    }
  } catch {}
}
