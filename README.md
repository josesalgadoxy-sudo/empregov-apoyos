# EmpreGov · Apoyos que se pueden seguir

Prototipo para el reto **"Apoyos que se pueden seguir"** del GovTech Hackathon 2026 (Universidad del Rosario, Bogotá, 12 y 13 de diciembre de 2026). El reto es del track de Transparencia y lo propone MinTIC (Dirección de Apropiación TIC).

**La pregunta que responde:** de los comerciantes afectados por el sismo del 10 de agosto de 2026 que **ya están registrados** en los censos de Manizales, Pereira y Cali, ¿a cuántos ya les entregaron el auxilio y a cuántos no?

No inscribe personas nuevas. Toma las listas que ya existen, las cruza, y permite seguir cada auxilio de principio a fin. Todo lo que publica es agregado y no contiene datos personales (Ley 1581 de 2012).

## Pruébelo

- **Web (punto de entrada):** https://claude.ai/artifact/HCnmL5oFudVCDH7w9CX4vA. Abrirla desde el computador muestra la versión web (panel, veeduría, entidad de control y fuentes); desde el celular muestra la consulta del damnificado. En el computador, el botón «Ver lo que esta persona ve en su celular» abre esa vista. Cédulas de prueba (personas ficticias): 1088000001, 1144000006, 1053000002. Código en [`tableros/boceto/`](tableros/boceto/).
- **Bot de WhatsApp:** +1 555 630 2013 (número de prueba de Meta; solo responde a números autorizados).

> **Datos:** las cifras de las páginas públicas son reales y cada una lleva su fuente. Las personas que se cargan en la plataforma son **ficticias** (`npm run seed`). La verificación de vigencia de cédulas es **simulada**; la entidad competente activaría el adaptador real.

![Trazabilidad con datos de demostración](docs/capturas/trazabilidad-demo.png)

## Demo en vivo

Corre en un PC con un túnel gratuito de cloudflared, así que la dirección cambia cada vez que se reinicia. Dirección actual (13-dic-2026):

- Tablero de perfiles: https://surveys-michel-indices-suited.trycloudflare.com/tablero-croma
- Trazabilidad: https://surveys-michel-indices-suited.trycloudflare.com/trazabilidad
- Simulador del bot: https://surveys-michel-indices-suited.trycloudflare.com/simulador

## El flujo en cinco pasos

| Paso | Qué pasa | Dónde está |
| --- | --- | --- |
| 1. Listas existentes | Se juntan los censos de afectados de las 3 ciudades y la lista RUVIP de Pereira | `plataforma/scripts/seed.js`, `/api/op/importar` |
| 2. Cruce interno | Cada registro se compara con tres llaves: **cédula, teléfono único y nombre completo**. Se marcan duplicados, homónimos, fallecidos y llaves que no cuadran | `plataforma/src/db.js`, `plataforma/src/verificacion.js` |
| 3. Tablero de trazabilidad | Muestra en qué etapa se queda cada grupo: censo, únicas, sin alertas, asignado, entregado, con comprobante y confirmado por la persona | `tableros/trazabilidad.html` (servido en `/trazabilidad`) |
| 4. Bot de WhatsApp | El comerciante consulta con su cédula, por menús numerados. Recibe avisos cuando cambia su estado y el enlace al comprobante oficial | `plataforma/src/bot/flujo.js` |
| 5. Verificación ciudadana | Tablero público con cifras reales, datos abiertos en CSV, bitácora encadenada por hash y reporte anónimo de irregularidades | `tableros/tablero-publico.html`, `/datos-abiertos.csv`, `/reportar` |

Más detalle en [docs/flujo.md](docs/flujo.md).

## Contenido del repositorio

```
plataforma/   Servidor Node 22 + SQLite (sin dependencias): bot, registro único, API pública, panel de operadores
tableros/     Páginas HTML autocontenidas: tablero de 3 perfiles conectado a Croma, tablero público, trazabilidad e infografía
datos/        Cifras oficiales extraídas con Croma (reales) y banco de personas para pruebas (INVENTADO)
docs/         Documentación del reto, decisiones, privacidad, cruce, fuentes y capturas
```

## Tablero de tres perfiles (con datos de Croma)

`tableros/perfiles/index.html` es una página autocontenida. Se arma desde `plantilla.html` y `datos/datos-reales.json` con `python3 tableros/perfiles/build.py`. En la plataforma se sirve en `/tablero-croma`. Solo usa cifras oficiales con fuente, sin cifras de prensa.

| Perfil | Para quién | Qué ve |
| --- | --- | --- |
| Entidad de control | Contraloría, Procuraduría, alcaldías | Flujo de 5 pasos por región (registrados, aprobados, pagados, contratos en SECOP II y datos por aclarar) |
| Ciudadano veedor | Cualquier persona, sin conocer los datos | 8 preguntas frecuentes, cada una respondida con un gráfico y su fuente |
| Damnificado | La persona afectada | Consulta solo con su cédula, que se convierte en hash antes de buscarla. Si no aparece, lo lleva al bot de WhatsApp |

**Datos por aclarar** (`por_aclarar` en `datos-reales.json`): son las diferencias entre fuentes que alguien tiene que explicar. Por ejemplo, el contrato del operador de la ayuda a vendedores de Pereira figura por $0 en SECOP II. Reemplazan a las antiguas "alertas".

**Si la cédula no aparece en el censo:** el bot pregunta municipio, nombre, cédula y barrio, le arma a la persona un derecho de petición en Word y le dice dónde radicarlo, en línea o en persona. Ella misma lo envía. La plataforma no guarda sus datos; solo cuenta cuántas peticiones se generaron por ciudad.

La consulta por cédula usa `datos/banco-ficticio.json`. Ese banco es **inventado** (14 personas) y la página muestra solo las iniciales.

| Entidad de control | Veeduría | Cédula no encontrada |
| --- | --- | --- |
| ![](docs/capturas/perfil-control.png) | ![](docs/capturas/perfil-veeduria.png) | ![](docs/capturas/perfil-cedula.png) |

## Documentación

- [El reto](docs/reto.md): qué pide, criterios de evaluación y entregables
- [Flujo de la solución](docs/flujo.md)
- [Cruce de cédula, teléfono y nombre](docs/cruce-y-alertas.md)
- [Privacidad y supresión de grupos menores de 5](docs/privacidad.md)
- [Cifras reales y fuentes](docs/fuentes.md)
- [Fuentes de Croma y cruces de información](docs/fuentes-y-cruces-croma.md): método del equipo con DANE, SECOP II, datos.gov.co y páginas oficiales
- [Decisiones del equipo](docs/decisiones.md)
- [Estado y pendientes](docs/estado.md)
- [Esquema de datos y API](plataforma/ESQUEMA.md)

## Entregables del reto

| Entregable | Estado |
| --- | --- |
| Video de pitch y demo (1 a 1,5 min) | Pendiente |
| Publicación en LinkedIn o X | Pendiente |
| Repositorio en GitHub (opcional) | Este repositorio |

## Cómo correrlo

Requiere Node.js 22.5 o más reciente.

```bash
cd plataforma
cp .env.example .env   # opcional; cambie HASH_SALT y ADMIN_PASSWORD
npm run seed           # carga ~1.000 registros FICTICIOS
npm start              # http://localhost:3000
npm test               # pruebas del flujo del bot
```

| Ruta | Para qué |
| --- | --- |
| `/` | Tablero público con cifras reales y fuentes |
| `/trazabilidad` | Tablero de trazabilidad del registro único |
| `/tablero-croma` | Tablero de tres perfiles con cifras oficiales de Croma |
| `/simulador` | Simulador de WhatsApp para la demo |
| `/consulta`, `/reportar` | Páginas livianas, sin JavaScript, para celulares de gama baja |
| `/operador` | Panel de operadores (usuario `operador`, clave `ADMIN_PASSWORD`) |
| `/api/agregados`, `/api/trazabilidad`, `/api/publico/bitacora`, `/datos-abiertos.csv` | Datos públicos agregados |

Para conectar WhatsApp con el número de prueba gratuito de Meta, siga [plataforma/README.md](plataforma/README.md).

## Licencia y aviso

Código bajo licencia MIT (ver `LICENSE`).

Prototipo de hackathon. No es un sitio oficial de ninguna entidad pública. Los comprobantes no los genera el sistema: solo se enlazan los que emite la entidad competente.
