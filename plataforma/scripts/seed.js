// Genera datos 100 % FICTICIOS para la demo (ninguna persona real).
// Uso: npm run seed   (borra data/apoyos.db y la vuelve a crear)
const fs = require('node:fs');
const path = require('node:path');
require('../src/config');
const DB = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'apoyos.db');
for (const f of [DB, DB + '-wal', DB + '-shm']) { try { fs.unlinkSync(f); } catch {} }
const store = require('../src/db');

// Generador pseudoaleatorio reproducible
// mulberry32: generador reproducible sin ciclos cortos
let semilla = 20260810;
const rnd = () => { semilla |= 0; semilla = (semilla + 0x6D2B79F5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const de = a => a[Math.floor(rnd() * a.length)];
const entre = (a, b) => a + Math.floor(rnd() * (b - a + 1));

const NOMBRES = ['María', 'Luz', 'Ana', 'Carmen', 'Rosa', 'Gloria', 'Marta', 'Diana', 'Paola', 'Sandra', 'Yolanda', 'Claudia', 'Johana', 'Leidy', 'Erika',
  'José', 'Luis', 'Carlos', 'Jorge', 'Juan', 'Andrés', 'Diego', 'Jhon', 'Fabio', 'Óscar', 'Wilson', 'Hernán', 'Édgar', 'Fredy', 'Alexánder'];
const APELLIDOS = ['Gómez', 'Rodríguez', 'López', 'Martínez', 'García', 'Hernández', 'Ramírez', 'Muñoz', 'Rojas', 'Díaz', 'Moreno', 'Valencia', 'Cardona',
  'Ospina', 'Giraldo', 'Arango', 'Restrepo', 'Castaño', 'Mosquera', 'Rentería', 'Quintero', 'Zapata', 'Henao', 'Londoño', 'Caicedo', 'Banguero'];
const BARRIOS = {
  Manizales: ['Comuna Cumanday', 'Comuna San José', 'Comuna Atardeceres', 'Comuna Ciudadela del Norte', 'Comuna La Fuente', 'Galerías'],
  Pereira: ['Comuna Centro', 'Comuna Cuba', 'Comuna Villavicencio', 'Comuna Río Otún', 'Comuna Boston', 'Lago Uribe'],
  Cali: ['Comuna 3 (Centro)', 'Comuna 13', 'Comuna 15', 'Comuna 20 (Siloé)', 'Comuna 6', 'Comuna 9 (Alameda)', 'Comuna 21'],
};
const PESO_CIUDAD = [['Cali', 0.5], ['Pereira', 0.27], ['Manizales', 0.23]];
// Fuentes: censos ya existentes de cada alcaldía (y el RUVIP de vendedores informales en Pereira)
const FUENTES = { Cali: ['censo_cali_fuae'], Pereira: ['censo_pereira', 'ruvip_pereira'], Manizales: ['censo_manizales'] };
const fuenteDe = c => de(FUENTES[c]);
const ACT = ['Vendedor ambulante', 'Vendedor ambulante', 'Vendedor estacionario', 'Vendedor estacionario', 'Tienda o microcomercio', 'Venta de comida', 'Venta de comida', 'Emprendimiento en casa', 'Otro oficio'];
const PERD = ['Perdí mi punto de venta', 'Perdí mercancía', 'Perdí ambos', 'Me tocó moverme de zona', 'Bajaron mis ventas'];
const ENF = ['Mujer cabeza de hogar', 'Mujer cabeza de hogar', 'Ninguno', 'Ninguno', 'Ninguno', 'Joven (18 a 28)', 'Persona mayor', 'Comunidad étnica', 'Persona con discapacidad'];
const PROGRAMAS = {
  Cali: [['Cali Somos Todos', 'Capital semilla', 2000000], ['Fondo Solidario Cali', 'Transferencia', 800000]],
  Pereira: [['Bono vendedores RUVIP Pereira', 'Transferencia', 1000000], ['Bono vendedores RUVIP Pereira', 'Transferencia', 1000000]],
  Manizales: [['ARP Manizales', 'Capital semilla', 5000000], ['Auxilio de arriendo Manizales', 'Transferencia', 357000]],
  _nac: [['Plan Nacional de Reactivación', 'Transferencia', 1000000], ['Aliados privados', 'Kit de inventario', 600000], ['MinTIC Apropiación', 'Formación digital', 0]],
};
const REPORTES = ['Me cobraron por inscribirme', 'Pagué y no me llegó', 'Alguien no afectado recibió', 'Entrega incompleta', 'Otro'];

const INICIO = Date.parse('2026-08-14T13:00:00Z');
const FIN = Date.parse('2026-12-11T22:00:00Z');
const iso = ms => new Date(ms).toISOString();
const sql = ms => iso(ms).replace('T', ' ').slice(0, 19);
const horaHabil = ms => { const d = new Date(ms); d.setUTCHours(entre(13, 22), entre(0, 59), entre(0, 59)); return d.getTime(); };

const ciudadAzar = () => { let r = rnd(), acc = 0; for (const [c, p] of PESO_CIUDAD) { acc += p; if (r < acc) return c; } return 'Cali'; };

// 1) Personas ficticias (datos de PRUEBA; la plataforma arranca vacía con npm start)
const METAS = { Cali: 450, Pereira: 250, Manizales: 200 }; // solo datos de prueba, no son estimaciones
const ESCALA = Number(process.env.SEED_ESCALA || 1);
const nuevaPersona = (ciudad) => ({
  ciudad,
  // Más registros en las primeras semanas tras el sismo
  t: horaHabil(INICIO + Math.pow(rnd(), 1.8) * (FIN - INICIO - 6 * 864e5)),
  nombre: `${de(NOMBRES)} ${de(APELLIDOS)} ${de(APELLIDOS)}`,
  cedula: String(entre(10000000, 1199999999)),
  telefono: '3' + String(entre(100000000, 249999999)),
  actividad: de(ACT), perdida: de(PERD), barrio: de(BARRIOS[ciudad]), personas_cargo: entre(1, 7), enfoque: de(ENF),
  fuente: fuenteDe(ciudad),
});
const personas = [];
const dups = [];
for (const [ciudad, meta] of Object.entries(METAS)) {
  const n = Math.round(meta * ESCALA);
  const nDup = Math.round(n * (0.07 + rnd() * 0.03));       // 7 a 10 % de duplicados
  const nSim = Math.round(n * 0.015);                         // nombres casi iguales (quedan en revisión)
  const propias = [];
  for (let i = 0; i < n; i++) propias.push(nuevaPersona(ciudad));
  personas.push(...propias);
  // Duplicados de cédula: la misma persona aparece en otra fuente (censo vs WhatsApp) o en otra ciudad
  for (let i = 0; i < nDup; i++) {
    const o = de(propias);
    const otraCiudad = rnd() < 0.3;
    const c2 = otraCiudad ? de(store.CIUDADES.filter(c => c !== o.ciudad)) : o.ciudad;
    dups.push({ ...o, nombre: rnd() < 0.12 ? `${de(NOMBRES)} ${de(APELLIDOS)} ${de(APELLIDOS)}` : o.nombre, ciudad: c2, barrio: de(BARRIOS[c2]), t: o.t + entre(2, 40) * 864e5, fuente: c2 === o.ciudad && FUENTES[c2].length > 1 ? FUENTES[c2].find(f => f !== o.fuente) : fuenteDe(c2), telefono: rnd() < 0.5 ? o.telefono : '3' + String(entre(100000000, 249999999)) });
  }
  // Un mismo teléfono para varias cédulas (por ejemplo, un tramitador que inscribe a otros): 2 grupos de 5 a 7.
  for (let g = 0; g < 2; g++) {
    const tel = '3' + String(entre(100000000, 249999999));
    for (let i = 0, k = entre(5, 7); i < k; i++) de(propias).telefono = tel;
  }
  // Homónimos: mismo nombre completo con otra cédula.
  for (let i = 0; i < Math.round(n * 0.01); i++) {
    const o = de(propias);
    dups.push({ ...o, cedula: String(entre(10000000, 1199999999)), telefono: '3' + String(entre(100000000, 249999999)), t: o.t + entre(3, 30) * 864e5, barrio: de(BARRIOS[o.ciudad]) });
  }
  for (let i = 0; i < nSim; i++) {
    const o = de(propias);
    const partes = o.nombre.split(' ');
    dups.push({ ...o, nombre: `${partes[0]} ${partes[1]}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '') + ' ' + partes[2].slice(0, -1),
      cedula: String(entre(10000000, 1199999999)), telefono: '3' + String(entre(100000000, 249999999)), t: o.t + entre(3, 30) * 864e5, fuente: fuenteDe(o.ciudad) });
  }
}
const todos = [...personas, ...dups].filter(p => p.t < FIN).sort((a, b) => a.t - b.t);

// 2) Registro público de vigencia SIMULADO: cerca del 1 % de las cédulas ficticias figuran como fallecidas.
const fallecidos = [...new Set(store.CIUDADES.flatMap(c => {
  const deCiudad = personas.filter(p => p.ciudad === c);
  return Array.from({ length: Math.round(deCiudad.length * 0.015) }, () => de(deCiudad).cedula);
}))];
fs.writeFileSync(path.join(path.dirname(DB), 'registro_publico_simulado.json'), JSON.stringify({
  aviso: 'SIMULADO. Cédulas ficticias para la demo; no corresponden a personas reales ni a la Registraduría.',
  fallecidos,
}, null, 1));
process.env.REGISTRO_PUBLICO_SIMULADO = path.join(path.dirname(DB), 'registro_publico_simulado.json');
require('../src/verificacion').recargar();
const FALLECIDOS = new Set(fallecidos);

// 3) Plan de acciones con fechas, ejecutado en orden cronológico para que la bitácora quede coherente
const acciones = [];
for (const p of todos) acciones.push({ t: p.t, f: () => { const r = store.crearComerciante({ ...p, consentimiento: true }, { ts: sql(p.t) }); p.id = r.id; p.estado = r.estado; } });
const ciclo = p => {
  // Reportada como fallecida: casi siempre se frena; algunas se cuelan (el tablero lo muestra como alerta).
  if (FALLECIDOS.has(p.cedula) && rnd() < 0.75) {
    acciones.push({ t: p.t + entre(1, 5) * 864e5, f: () => store.cambiarEstado(p.id, 'rechazada', 'verificador', iso(p.t + 3 * 864e5)) });
    return;
  }
  if (p.estado === 'posible_duplicado') {
    if (rnd() < 0.85) acciones.push({ t: p.t + entre(1, 4) * 864e5, f: () => store.cambiarEstado(p.id, 'rechazada', 'verificador', iso(p.t + 2 * 864e5)) });
    return;
  }
  const tVal = horaHabil(p.t + entre(2, 14) * 864e5);
  const ritmo = { Cali: 0.72, Pereira: 0.8, Manizales: 0.66 }[p.ciudad];
  if (tVal > FIN) return;
  if (rnd() > ritmo + 0.12) { acciones.push({ t: tVal, f: () => store.cambiarEstado(p.id, rnd() < 0.5 ? 'rechazada' : 'en_revision', 'verificador', iso(tVal)) }); return; }
  acciones.push({ t: tVal, f: () => store.cambiarEstado(p.id, 'validada', 'verificador', iso(tVal)) });
  if (rnd() > ritmo) return;
  const tAsig = horaHabil(tVal + entre(3, 20) * 864e5);
  if (tAsig > FIN) return;
  const opciones = [...PROGRAMAS[p.ciudad], ...PROGRAMAS._nac];
  const [programa, tipo, montoBase] = rnd() < 0.7 ? de(PROGRAMAS[p.ciudad]) : de(opciones);
  const monto = montoBase;
  const ref = {};
  acciones.push({ t: tAsig, f: () => { ref.id = store.asignarApoyo(p.id, { programa, tipo, monto, lugar: `Punto de entrega ${p.barrio}`, operador: 'operador' }, iso(tAsig)).id; } });
  const tEnt = horaHabil(tAsig + entre(2, 25) * 864e5);
  if (tEnt < FIN && rnd() < 0.86) acciones.push({ t: tEnt, f: () => store.entregarApoyo(ref.id, 'operador', iso(tEnt)) });
  // Segundo apoyo: formación digital MinTIC para una parte
  if (rnd() < 0.18) {
    const t2 = horaHabil(tEnt + entre(5, 20) * 864e5);
    const r2 = {};
    if (t2 < FIN) {
      acciones.push({ t: t2, f: () => { r2.id = store.asignarApoyo(p.id, { programa: 'MinTIC Apropiación', tipo: 'Formación digital', monto: 0, lugar: `Punto Vive Digital ${p.ciudad}` }, iso(t2)).id; } });
      const t3 = horaHabil(t2 + entre(3, 15) * 864e5);
      if (t3 < FIN) acciones.push({ t: t3, f: () => store.entregarApoyo(r2.id, 'operador', iso(t3)) });
    }
  }
};
// Las acciones de ciclo dependen del estado inicial, así que se planean tras crear cada persona.
acciones.sort((a, b) => a.t - b.t);
const db = store.db;
db.exec('BEGIN');
for (const a of acciones) a.f();
db.exec('COMMIT');

const segunda = [];
for (const p of todos) { const antes = acciones.length; ciclo(p); segunda.push(...acciones.splice(antes)); }
for (let i = 0; i < Math.round(70 * ESCALA); i++) {
  const t = horaHabil(INICIO + rnd() * (FIN - INICIO));
  const ciudad = ciudadAzar();
  segunda.push({ t, f: () => store.crearReporte({ ciudad, tipo: de(REPORTES), descripcion: 'Reporte ficticio de prueba' }, iso(t)) });
}
// Consultas por WhatsApp: una parte de las personas pregunta por su apoyo.
for (const p of todos) {
  if (rnd() < 0.35) {
    const t = horaHabil(p.t + entre(5, 60) * 864e5);
    if (t < FIN) segunda.push({ t, f: () => store.registrarConsulta(p.id, 'whatsapp', iso(t)) });
  }
}
segunda.sort((a, b) => a.t - b.t);
db.exec('BEGIN');
for (const a of segunda) a.f();
db.exec('COMMIT');

// Persona de demostración (ficticia) para probar el bot: cédula 1088000001, nombre Luz Marina Ospina.
const demo = store.crearComerciante({ ciudad: 'Pereira', nombre: 'Luz Marina Ospina Cardona', cedula: '1088000001', actividad: 'Vendedor ambulante', perdida: 'Perdí mi punto de venta', barrio: 'Comuna Centro', personas_cargo: 3, enfoque: 'Mujer cabeza de hogar', fuente: 'ruvip_pereira', consentimiento: true }, { ts: '2026-08-20 15:00:00' });
store.cambiarEstado(demo.id, 'validada', 'verificador', '2026-09-02T15:00:00Z');
const apDemo = store.asignarApoyo(demo.id, { programa: 'Bono vendedores RUVIP Pereira', tipo: 'Transferencia', monto: 1000000, lugar: 'Pago por billetera digital' }, '2026-09-10T15:00:00Z');
store.entregarApoyo(apDemo.id, 'operador', '2026-09-17T15:00:00Z');
// Y una persona registrada en el censo que todavía no ha recibido nada: cédula 1053000002, Carlos Henao.
const demo2 = store.crearComerciante({ ciudad: 'Manizales', nombre: 'Carlos Andrés Henao Giraldo', cedula: '1053000002', actividad: 'Venta de comida', perdida: 'Perdí ambos', barrio: 'Galerías', personas_cargo: 4, enfoque: 'Ninguno', fuente: 'censo_manizales', consentimiento: true }, { ts: '2026-08-22 15:00:00' });
store.cambiarEstado(demo2.id, 'validada', 'verificador', '2026-09-05T15:00:00Z');
console.log('Demo: cédula 1088000001 (Luz Marina Ospina, con apoyo entregado) y 1053000002 (Carlos Henao, sin apoyo aún)');

require('./cargar-banco');

const q = s => db.prepare(s).all();
console.log('Comerciantes por estado:', q('SELECT estado, COUNT(*) n FROM comerciantes GROUP BY estado'));
console.log('Apoyos:', q('SELECT estado, COUNT(*) n, SUM(monto) monto FROM apoyos GROUP BY estado'));
console.log('Bitácora:', store.verificarBitacora());
