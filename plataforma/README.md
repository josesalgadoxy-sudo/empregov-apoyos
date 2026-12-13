# Apoyos que se pueden seguir

Prototipo para el reto **"Apoyos que se pueden seguir"** del GovTech Hackathon 2026 (MinTIC). Sirve para seguir, de principio a fin, los apoyos de reactivación que reciben los comerciantes informales afectados por el sismo del 10 de agosto de 2026 en Manizales, Pereira y Cali.

**Todos los datos son ficticios.** No se usa ningún dato personal real (Ley 1581 de 2012).

## Qué hace

El recorrido completo (listas existentes, cruce de cédula, teléfono y nombre, trazabilidad, bot y verificación ciudadana) está en el [README principal](../README.md) y en [docs/flujo.md](../docs/flujo.md).

### Privacidad por diseño
- La cédula y el teléfono **nunca se guardan en claro**: se guarda un HMAC-SHA256 con sal, que sirve para detectar duplicados sin exponer el dato.
- El teléfono también se guarda cifrado con AES-256-GCM, solo para poder enviar avisos por WhatsApp.
- Para consultar se pide la cédula. Si el WhatsApp no es el teléfono registrado para esa cédula, el bot pide el nombre completo (2 intentos).
- El tablero público solo recibe agregados, y suprime las celdas con menos de 5 personas.
- La bitácora pública no muestra datos personales y oculta a los operadores.

### Comprobantes
El sistema **no genera comprobantes**, porque no es la autoridad competente. Cuando la entidad registra una entrega, el sistema guarda el código y el enlace oficial que esa entidad emite, y el bot se lo entrega al comerciante. En la demo, `/comprobante/<código>` simula el repositorio de la entidad y está marcado como SIMULADO.

## Cómo correrlo

Requiere Node.js 22.5 o más reciente. No tiene dependencias.

```bash
cp .env.example .env     # opcional
npm run seed             # OPCIONAL: carga datos de PRUEBA (unos 1.000 comerciantes ficticios). Sin esto la plataforma arranca vacía
npm start                # http://localhost:3000
npm test                 # pruebas del flujo del bot
```

- `/` tablero público con cifras reales y fuentes
- `/trazabilidad` tablero de trazabilidad del registro único
- `/tablero-croma` tablero de tres perfiles con cifras oficiales traídas con Croma
- `/api/fuentes` cifras oficiales (`src/datos/datos-reales.json`); el bot las muestra en la opción 3

`scripts/cargar-banco.js` carga `src/datos/banco-ficticio.json`, un banco de **personas inventadas** para probar la consulta por cédula. `scripts/actualizar-secop.js` refresca el contraste con SECOP II.
- `/simulador` simulador de WhatsApp para la demo
- `/consulta` y `/reportar` páginas livianas para celulares de gama baja
- `/operador` panel de operadores (usuario `operador`, clave `ADMIN_PASSWORD`, defínala en `configuracion.env`; si falta, se genera una aleatoria y el panel queda cerrado)
- `/api/agregados`, `/api/publico/bitacora`, `/datos-abiertos.csv` datos públicos agregados

## Conectar WhatsApp gratis (número de prueba de Meta)

1. Entre a https://developers.facebook.com con su cuenta de Facebook y regístrese como desarrollador.
2. Cree una app con el caso de uso **"Conectarse con clientes a través de WhatsApp"**.
3. En **WhatsApp > Configuración de la API**, genere el token temporal y copie el **Phone number ID** del número de prueba.
4. En "Para", agregue los números de WhatsApp que van a probar el bot (el número de prueba solo le escribe a números autorizados).
5. Ponga los valores en `.env`: `WA_TOKEN`, `WA_PHONE_NUMBER_ID` y `WA_VERIFY_TOKEN` (una palabra que usted elige). Ponga también `BASE_URL` con la URL pública, para que los enlaces de comprobantes funcionen.
6. Exponga el servidor con un túnel gratuito, que no pide cuenta:
   ```bash
   npm start
   cloudflared tunnel --url http://localhost:3000   # le da una URL https://xxxx.trycloudflare.com
   ```
7. En **WhatsApp > Configuración > Webhook**: URL `https://xxxx.trycloudflare.com/webhook`, token de verificación igual a `WA_VERIFY_TOKEN`. Suscríbase al campo **messages**.
8. Escriba "hola" al número de prueba desde un teléfono autorizado.

> El token temporal dura unas 24 horas. Para la demo basta; si se vence, genere otro y reinicie.
> Los avisos proactivos funcionan dentro de la ventana de 24 horas desde el último mensaje del comerciante. Fuera de esa ventana, Meta exige una plantilla aprobada.

### Desplegar en Render (respaldo)
Web Service gratuito, start command `npm run demo`. Render borra el disco al dormirse, así que este comando vuelve a cargar los datos ficticios en cada arranque.

## Estructura

```
src/server.js            rutas HTTP (webhook, simulador, consulta, operador, datos públicos)
src/db.js                registro único, seudonimización, duplicados, bitácora encadenada
src/bot/flujo.js         máquina de estados del bot (menús numerados)
src/channels/whatsapp.js adaptador para WhatsApp Cloud API
src/publico.js           agregados para el tablero, con supresión de celdas pequeñas
scripts/seed.js          datos ficticios reproducibles
```
