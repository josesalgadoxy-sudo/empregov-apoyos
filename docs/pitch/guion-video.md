# Guion del video: pitch y demo (1 min 20 s)

Reto "Apoyos que se pueden seguir" · GovTech Hackathon 2026 · equipo EmpreGov · producto: **Colombia Solidaria**

**Base lista:** [demo-colombia-solidaria.mp4](demo-colombia-solidaria.mp4) (1 min 20 s, sin audio, 1440×900). Es la grabación de la web pública con rótulos ya puestos. Falta grabar la voz encima y, si se quiere, intercalar el bot de WhatsApp (toma 4).

**Regla de honestidad:** las cifras de ayudas y los contratos son reales y tienen fuente. **Las personas que se consultan por cédula son ficticias** (Luz Marina, cédula 1088000001). El video lo dice en voz y en rótulo.

| # | Tiempo | Qué se ve | Voz en off | Rótulo |
| --- | --- | --- | --- | --- |
| 1 | 0:00–0:08 | Panel institucional: 53.932 registrados, al menos 23.706 entregadas (44 %). | "Después del sismo del 10 de agosto, Cali y Pereira tienen 53.932 hogares en sus listas de damnificados. Según las propias alcaldías, al menos 23.706 ya cobraron. ¿Y los demás?" | "Cifras oficiales con fuente · Alcaldías de Cali y Pereira" |
| 2 | 0:08–0:20 | Se escribe la cédula 1088000001 y aparece la línea de tiempo de 5 pasos. | "Colombia Solidaria sigue cada ayuda en cinco pasos: registro, validación, asignación, entrega y verificación. Se consulta solo con la cédula, una a la vez. Luz Marina, una persona ficticia de la demo, ya recibió su millón de pesos; falta que ella lo confirme." | "Demostración: personas ficticias" → "Luz Marina (persona ficticia): 4 de 5 pasos" |
| 3 | 0:20–0:27 | Vista "Así lo ve el damnificado en su celular". | "Y ella ve exactamente lo mismo en su celular." | (ninguno) |
| 4 | opcional, 5 s | Bot de WhatsApp (capturas `b02-cinco-pasos.png` y `b03-confirma.png`, o grabación del WhatsApp real). | "O por WhatsApp, donde el bot le muestra los mismos cinco pasos y le pregunta: ¿ya la recibió?" | "WhatsApp +1 555 630 2013 (número de prueba)" |
| 5 | 0:27–0:34 | Ruta del dinero: contratos de los operadores en SECOP II. | "Con Croma seguimos la ruta del dinero: los contratos de los operadores en SECOP II. El de Pereira para vendedores informales figura por cero pesos. No prueba nada malo, pero alguien lo tiene que aclarar." | "Contratos reales en SECOP II, consultados con Croma" |
| 6 | 0:34–0:53 | Veeduría (preguntas con gráfico) y Entidad de control, Pereira, con los 5 pasos por ayuda. | "El ciudadano veedor tiene preguntas frecuentes con su gráfico y su fuente. La entidad de control ve, ciudad por ciudad, en qué paso se queda cada ayuda." | "Veeduría" · "Entidad de control: cada ayuda en 5 pasos" |
| 7 | 0:53–1:12 | Celular: Mi ayuda, ¿Puedo recibir un apoyo? y Derecho de petición. | "Y si alguien no aparece en el censo, no lo dejamos solo: le decimos qué apoyos hay en su ciudad y le armamos un derecho de petición para su alcaldía, que radica él mismo. En WhatsApp se lo entregamos en Word, con los canales para radicarlo." | (ninguno) |
| 8 | 1:12–1:20 | Cierre sobre el celular o tarjeta final con el enlace. | "Colombia Solidaria, de EmpreGov: ayudas que se pueden seguir, de la lista a la entrega, sin publicar un solo dato personal." | "github.com/josesalgadoxy-sudo/empregov-apoyos" |

Son unas 210 palabras: a ritmo tranquilo caben en 1 min 20 s. Si se agrega la toma 4, el video queda en 1 min 25 s, dentro del límite de 1,5 min.

## Cómo terminarlo

1. Abrir `demo-colombia-solidaria.mp4` en Clipchamp (viene gratis con Windows).
2. Grabar la voz con el celular en un cuarto sin eco, leyendo la columna "Voz en off", e importarla.
3. Opcional: intercalar en 0:27 las capturas del bot (`docs/capturas/respaldo/b02-cinco-pasos.png` y `b03-confirma.png`), 2,5 s cada una.
4. Agregar una tarjeta final de 3 s con el enlace al repositorio.
5. Subtítulos automáticos en español; revisar "Croma", "SECOP", "RUVIP".
6. Exportar en 1080p.

## Respaldo si el túnel se cae

La web pública no depende del PC: https://claude.ai/artifact/HCnmL5oFudVCDH7w9CX4vA. El bot sí. Todas las pantallas están en [docs/capturas/respaldo/](../capturas/respaldo/), tomadas el 13-dic-2026:

| Archivo | Qué muestra |
| --- | --- |
| `w01-panel.png` | Panel institucional con cifras oficiales |
| `w02-traza-luz.png`, `w03-timeline.png` | Consulta por cédula de Luz Marina (ficticia) y línea de tiempo de 5 pasos |
| `w04-celular-modal.png` | Lo que ve el damnificado en su celular |
| `w05-traza-1144.png` | Otra persona ficticia (1144000006) |
| `w06-no-encontrada.png` | Cédula que no está en los censos: salida al bot y derecho de petición |
| `w07-secop.png` | Contratos de los operadores en SECOP II |
| `w08-veeduria.png` | Veeduría: preguntas frecuentes con gráfico |
| `w09-control.png` | Entidad de control, Pereira |
| `w10-fuentes.png` | Fuentes |
| `m01-inicio.png` a `m04-carta.png` | Vista del celular: Mi ayuda, ¿Puedo recibir un apoyo? y Derecho de petición |
| `b01-menu.png` | Bot: menú |
| `b02-cinco-pasos.png` | Bot: los mismos 5 pasos de Luz Marina |
| `b03-confirma.png` | Bot: la persona confirma que recibió la ayuda (paso 5) |
| `b04-peticion-inicio.png`, `b05-peticion-word.png` | Bot: quien no está en el censo recibe el derecho de petición en Word y dónde radicarlo |
