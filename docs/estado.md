# Estado y pendientes

Actualizado: 12-dic-2026.

## Listo
- Contraste con SECOP II por la API pública de datos.gov.co (conjunto `jbjy-vk9h`), línea base del DANE 2018 y cruce de totales contra fuente. Ver [fuentes-y-cruces-croma.md](fuentes-y-cruces-croma.md).
- Plataforma (bot, registro único, panel de operadores, APIs públicas), con 9 pruebas del flujo del bot que pasan.
- Bot conectado al número de prueba de WhatsApp Cloud API.
- Tablero público con cifras reales y fuentes.
- Tablero de trazabilidad conectado a `/api/trazabilidad`, con el cruce de tres llaves.
- Infografía del flujo.

## En curso
- Conectar Croma al tablero y al bot: datos oficiales en vivo, consulta en lenguaje natural para veedores ciudadanos y tres perfiles en el tablero (entidad de control, ciudadano veedor y damnificado que consulta su cédula). Los datos que se inventen para probar la consulta por WhatsApp quedarán marcados como ficticios.

## Pendiente
- Hacer más visible el contexto del DANE en el tablero público.
- Video de pitch y demo (1 a 1,5 minutos).
- Publicación en LinkedIn o X.
- Despliegue estable (el token temporal de Meta dura unas 24 horas y la URL del túnel cambia al reiniciar).

## Limitaciones conocidas
- Las personas en la plataforma son ficticias.
- La verificación de fallecidos es simulada.
- Los comprobantes de la demo (`/comprobante/<código>`) son simulados y están marcados como tales.
