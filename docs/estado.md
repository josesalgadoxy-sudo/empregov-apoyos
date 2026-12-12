# Estado y pendientes

Actualizado: 12-dic-2026.

## Listo
- Croma conectado al tablero y al bot: tablero de tres perfiles (institución, veedor ciudadano con preguntas en lenguaje natural, damnificado por cédula), cifras oficiales en la opción 3 del bot y banco de 14 personas inventadas para probar. 14 pruebas pasan.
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
