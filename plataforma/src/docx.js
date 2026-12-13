// Genera un .docx mínimo (Word) sin dependencias: tres archivos XML dentro de un ZIP sin compresión.
const zlib = require('node:zlib');

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// parrafos: [{ texto, negrita?, centrado?, tam? (puntos) }]
function documentXml(parrafos) {
  const body = parrafos.map(p => {
    const ppr = p.centrado ? '<w:pPr><w:jc w:val="center"/></w:pPr>' : '';
    const rpr = `<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>${p.negrita ? '<w:b/>' : ''}<w:sz w:val="${(p.tam || 11) * 2}"/></w:rPr>`;
    return `<w:p>${ppr}<w:r>${rpr}<w:t xml:space="preserve">${esc(p.texto || '')}</w:t></w:r></w:p>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}

function zip(archivos) { // [{ nombre, datos: Buffer }]
  const locales = [], centrales = [];
  let offset = 0;
  for (const a of archivos) {
    const nombre = Buffer.from(a.nombre), crc = zlib.crc32(a.datos) >>> 0, n = a.datos.length;
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0, 8);
    h.writeUInt32LE(0, 10); h.writeUInt32LE(crc, 14); h.writeUInt32LE(n, 18); h.writeUInt32LE(n, 22);
    h.writeUInt16LE(nombre.length, 26); h.writeUInt16LE(0, 28);
    locales.push(h, nombre, a.datos);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(0, 10);
    c.writeUInt32LE(0, 12); c.writeUInt32LE(crc, 16); c.writeUInt32LE(n, 20); c.writeUInt32LE(n, 24);
    c.writeUInt16LE(nombre.length, 28); c.writeUInt32LE(offset, 42);
    centrales.push(c, nombre);
    offset += 30 + nombre.length + n;
  }
  const dir = Buffer.concat(centrales);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(archivos.length, 8); fin.writeUInt16LE(archivos.length, 10);
  fin.writeUInt32LE(dir.length, 12); fin.writeUInt32LE(offset, 16);
  return Buffer.concat([...locales, dir, fin]);
}

function crearDocx(parrafos) {
  const B = s => Buffer.from(s, 'utf8');
  return zip([
    { nombre: '[Content_Types].xml', datos: B('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>') },
    { nombre: '_rels/.rels', datos: B('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>') },
    { nombre: 'word/document.xml', datos: B(documentXml(parrafos)) },
  ]);
}

module.exports = { crearDocx };
