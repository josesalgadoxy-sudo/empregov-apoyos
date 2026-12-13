// Adaptador para WhatsApp Cloud API (Meta). Sin dependencias: usa fetch nativo.
// Variables: WA_TOKEN, WA_PHONE_NUMBER_ID, WA_VERIFY_TOKEN, WA_API_VERSION.
const API = () => `https://graph.facebook.com/${process.env.WA_API_VERSION || 'v25.0'}/${process.env.WA_PHONE_NUMBER_ID}/messages`;
const activo = () => Boolean(process.env.WA_TOKEN && process.env.WA_PHONE_NUMBER_ID);

const corta = (s, n) => (s.length <= n ? s : s.slice(0, n - 1) + '…');

// Las opciones también van numeradas en el texto: quien no sepa usar botones puede escribir el número.
function conNumeros(cuerpo, opciones) {
  return cuerpo + '\n\n' + opciones.map((o, i) => `*${i + 1}.* ${o.titulo}`).join('\n');
}

function aPayload(to, m) {
  if (m.tipo === 'documento') {
    return { messaging_product: 'whatsapp', to, type: 'document', document: { link: m.url, filename: m.nombre, caption: corta(m.cuerpo, 1024) } };
  }
  if (m.tipo === 'botones' && m.opciones.length <= 3) {
    return {
      messaging_product: 'whatsapp', to, type: 'interactive',
      interactive: {
        type: 'button',
        body: { text: corta(m.cuerpo, 1024) },
        action: { buttons: m.opciones.map(o => ({ type: 'reply', reply: { id: o.id, title: corta(o.titulo, 20) } })) },
      },
    };
  }
  if (m.tipo === 'lista' || m.tipo === 'botones') {
    return {
      messaging_product: 'whatsapp', to, type: 'interactive',
      interactive: {
        type: 'list',
        body: { text: corta(conNumeros(m.cuerpo, m.opciones), 4096) },
        action: {
          button: corta(m.boton || 'Ver opciones', 20),
          sections: [{
            title: 'Opciones',
            rows: m.opciones.slice(0, 10).map((o, i) => {
              const t = `${i + 1}. ${o.titulo}`;
              return t.length > 24 ? { id: o.id, title: corta(t, 24), description: corta(o.titulo, 72) } : { id: o.id, title: t };
            }),
          }],
        },
      },
    };
  }
  return { messaging_product: 'whatsapp', to, type: 'text', text: { body: corta(m.cuerpo, 4096) } };
}

async function enviar(to, mensajes) {
  if (!activo()) return;
  for (const m of mensajes) {
    const res = await fetch(API(), {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.WA_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(aPayload(to, m)),
    });
    if (!res.ok) console.error('[whatsapp] envío falló', res.status, await res.text());
  }
}

// Extrae los mensajes entrantes del webhook. Devuelve [{ telefono, texto }].
function leerWebhook(body) {
  const out = [];
  for (const e of body?.entry || []) {
    for (const ch of e.changes || []) {
      for (const msg of ch.value?.messages || []) {
        let texto = '';
        if (msg.type === 'text') texto = msg.text?.body;
        else if (msg.type === 'interactive') texto = msg.interactive?.button_reply?.id || msg.interactive?.list_reply?.id;
        else if (msg.type === 'button') texto = msg.button?.payload || msg.button?.text;
        else texto = 'menu'; // audios, fotos, etc.: se responde con el menú
        out.push({ telefono: msg.from, texto });
      }
    }
  }
  return out;
}

module.exports = { activo, enviar, leerWebhook, aPayload, conNumeros };
