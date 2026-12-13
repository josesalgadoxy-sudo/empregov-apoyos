# Estado y pendientes

Actualizado: 12-dic-2026.

## Listo
- Tablero de tres perfiles con datos de Croma, versión 3, ajustada según el documento de Jose. Tiene control por región con un flujo de 5 pasos, 8 preguntas frecuentes con gráfico para veedores, consulta por cédula con hash y "datos por aclarar". No usa cifras de prensa.
- Bot: muestra cifras oficiales en la opción 3 y registra el paso 5 (la persona confirma por WhatsApp si recibió la ayuda; la trazabilidad cuenta quiénes confirmaron y quiénes dicen que no les llegó). Si la cédula no aparece, genera una solicitud de inclusión con los campos del RUD. Usa un banco de 14 personas inventadas. Las 15 pruebas pasan.
- Contraste con SECOP II por la API pública de datos.gov.co (conjunto `jbjy-vk9h`), línea base del DANE 2018 y cruce de totales contra fuente. Ver [fuentes-y-cruces-croma.md](fuentes-y-cruces-croma.md).
- Plataforma (bot, registro único, panel de operadores, APIs públicas), con pruebas del flujo del bot que pasan.
- Bot conectado al número de prueba de WhatsApp Cloud API.
- Tablero público con cifras reales y fuentes.
- Tablero de trazabilidad conectado a `/api/trazabilidad`, con el cruce de tres llaves.
- Infografía del flujo.


## Pendiente
- Hacer más visible el contexto del DANE en el tablero público.
- Video de pitch y demo (1 a 1,5 minutos).
- Publicación en LinkedIn o X.
- Despliegue estable (el token temporal de Meta dura unas 24 horas y la URL del túnel cambia al reiniciar).

## Limitaciones conocidas
- Las personas en la plataforma son ficticias.
- La verificación de fallecidos es simulada.
- Los comprobantes de la demo (`/comprobante/<código>`) son simulados y están marcados como tales.
