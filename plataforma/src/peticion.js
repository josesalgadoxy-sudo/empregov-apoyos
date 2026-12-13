// Derecho de petición (Ley 1755 de 2015) que la persona radica ella misma ante su alcaldía.
// El sistema NO envía nada a la entidad ni guarda los datos personales: arma el Word en memoria,
// lo deja descargar con un enlace aleatorio que vence en 24 horas y luego lo borra.
const crypto = require('node:crypto');
const { crearDocx } = require('./docx');
const R = require('./datos/radicar.json');

const VENCE_MS = 24 * 3600 * 1000;
const archivos = new Map(); // token -> { buf, nombreArchivo, vence }

function limpiar() { const t = Date.now(); for (const [k, v] of archivos) if (v.vence < t) archivos.delete(k); }

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function fechaLarga(d = new Date()) {
  const co = new Date(d.getTime() - 5 * 3600 * 1000); // hora de Colombia
  return `${co.getUTCDate()} de ${MESES[co.getUTCMonth()]} de ${co.getUTCFullYear()}`;
}

function parrafos({ ciudad, nombre, cedula, barrio }, fecha = new Date()) {
  const P = (texto, o = {}) => ({ texto, ...o });
  return [
    P(`${ciudad}, ${fechaLarga(fecha)}`), P(''),
    P('Señores'), P(R.destinatario[ciudad] || `Alcaldía de ${ciudad}`, { negrita: true }), P('Ventanilla Única de Atención al Ciudadano'), P(''),
    P('Asunto: Derecho de petición — apoyos por el sismo del 10 de agosto de 2026', { negrita: true }), P(''),
    P(`Yo, ${nombre}, identificado(a) con cédula de ciudadanía No. ${cedula}, residente en el barrio ${barrio} de ${ciudad}, en ejercicio del derecho de petición (artículo 23 de la Constitución Política y Ley 1755 de 2015), respetuosamente solicito:`), P(''),
    ...R.pide.map((t, i) => P(`${i + 1}. ${t}`)), P(''),
    P(`Motivo: Soy afectado(a) por el sismo del 10 de agosto de 2026 en ${ciudad}. Al consultar con mi cédula no aparezco en los censos de damnificados publicados. [Si quiere, cuente aquí cómo lo afectó el sismo: su vivienda, su negocio o su puesto de venta].`), P(''),
    P('Recibiré respuesta en: [escriba su dirección, correo electrónico o teléfono].'), P(''),
    P('Le recuerdo que, según el artículo 14 de la Ley 1755 de 2015, la entidad debe responder dentro de los 15 días hábiles siguientes a la recepción de esta petición.'), P(''),
    P('Atentamente,'), P(''), P(''), P('______________________________'), P(nombre), P(`C.C. ${cedula}`),
  ];
}

// Devuelve { token, nombreArchivo }. Los datos solo viven en el Word en memoria.
function generar(datos) {
  limpiar();
  const token = crypto.randomBytes(18).toString('base64url');
  const nombreArchivo = `derecho-de-peticion-${datos.ciudad.toLowerCase()}.docx`;
  archivos.set(token, { buf: crearDocx(parrafos(datos)), nombreArchivo, vence: Date.now() + VENCE_MS });
  return { token, nombreArchivo };
}
function obtener(token) { limpiar(); return archivos.get(token) || null; }

function instrucciones(ciudad) {
  const c = R.ciudades[ciudad];
  const lineas = [`*Dónde radicarlo en ${ciudad}:*`];
  for (const [t, d, u] of c.canales) lineas.push(`• *${t}:* ${d}${u ? ' ' + u : ''}`);
  lineas.push('\nAntes de radicarlo: complete dónde quiere recibir la respuesta y fírmelo. Pida siempre el *número de radicado*: con él puede reclamar si no le responden en 15 días hábiles.');
  lineas.push(`Fuente: página oficial de la Alcaldía de ${ciudad}, consultada el 13-dic-2026.`);
  return lineas.join('\n');
}

module.exports = { generar, obtener, instrucciones, parrafos, VENCE_MS };
