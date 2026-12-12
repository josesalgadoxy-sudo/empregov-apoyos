// Cruce de cada cédula con registros públicos de vigencia (fallecidos).
//
// Modo "simulado" (por defecto, para la demo): usa una lista fija de cédulas FICTICIAS en
// data/registro_publico_simulado.json. Nunca consulta cédulas reales ni inventadas que podrían ser de alguien.
//
// Modo "entidad": lo activa la entidad competente, con su propio acceso al servicio de vigencia de la
// Registraduría (por ejemplo, la herramienta registraduria_vital_status de Croma: cédula -> ALIVE / DECEASED / found:false).
// Este prototipo no lo trae conectado: la entidad agrega aquí su llamada y el resultado se guarda igual.
const fs = require('node:fs');
const path = require('node:path');

const MODO = process.env.VERIFICACION_MODO || 'simulado';
const archivo = () => process.env.REGISTRO_PUBLICO_SIMULADO ||
  path.join(path.dirname(process.env.DB_PATH || path.join(__dirname, '..', 'data', 'apoyos.db')), 'registro_publico_simulado.json');

let lista = null;
function cargar() {
  if (lista) return lista;
  try {
    const j = JSON.parse(fs.readFileSync(archivo(), 'utf8'));
    lista = new Set((j.fallecidos || []).map(c => String(c).replace(/\D/g, '')));
  } catch { lista = new Set(); }
  return lista;
}
function recargar() { lista = null; }

function verificarVigencia(cedula) {
  const limpio = String(cedula || '').replace(/\D/g, '');
  if (!limpio) return { estado: 'no_verificado', fuente: null };
  if (MODO === 'simulado') {
    return { estado: cargar().has(limpio) ? 'fallecido' : 'vigente', fuente: 'Registro público SIMULADO' };
  }
  // Modo entidad: sin conexión configurada, queda pendiente de verificar.
  return { estado: 'no_verificado', fuente: null };
}

module.exports = { verificarVigencia, recargar, MODO };
