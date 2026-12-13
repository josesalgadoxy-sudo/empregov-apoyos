# Guion del video: pitch y demo (1 min 20 s)

Reto "Apoyos que se pueden seguir" · GovTech Hackathon 2026 · equipo EmpreGov

**Formato:** horizontal 16:9, voz en off de Jose, subtítulos quemados (mucha gente ve sin sonido). Unas 200 palabras de narración a ritmo tranquilo dan entre 75 y 85 segundos.

**Regla de honestidad:** cada vez que salga una persona o el tablero de trazabilidad, en pantalla va el rótulo **"Datos de demostración: persona inventada"**. Las cifras del tablero de perfiles son reales y se dice la fuente.

| # | Tiempo | Qué se ve (toma) | Qué se dice (voz en off) | Rótulo en pantalla |
| --- | --- | --- | --- | --- |
| 1 | 0:00–0:10 | Primer plano del celular con WhatsApp abierto. Fondo: un puesto callejero (foto propia o de banco libre, sin caras). | "El 10 de agosto un sismo golpeó a Manizales, Pereira y Cali. Luz Marina vende en el centro de Pereira y quedó en el censo de vendedores informales. Su pregunta es simple: ¿ya me pagaron?" | "Luz Marina es un personaje de demostración" |
| 2 | 0:10–0:22 | Tablero de perfiles, pestaña "Quiero vigilar el dinero" (captura 05). Zoom al titular. | "Hoy esa respuesta no existe en ningún lado. Juntamos las cifras oficiales, la mayoría con Croma: al menos 23.706 hogares damnificados ya cobraron el apoyo nacional. Pero de los 4.020 vendedores informales de Pereira, nadie ha publicado cuántos cobraron." | "Fuentes: Alcaldía de Cali (30-nov), Alcaldía de Pereira (7-oct y 10-sep)" |
| 3 | 0:22–0:40 | Grabación de pantalla del bot (capturas 01 y 02): escribe "hola", toca 1, escribe la cédula, el bot pide nombre, responde "Apoyos ENTREGADOS" con el enlace al comprobante. | "Por eso hicimos un bot de WhatsApp por menús, sin apps ni contraseñas. Luz Marina escribe su cédula y el bot le dice si su apoyo fue entregado, cuándo y dónde, con el enlace al comprobante oficial. Nosotros no generamos recibos: los emite la entidad." | "WhatsApp: +1 555 630 2013 (número de prueba de Meta)" |
| 4 | 0:40–0:50 | Bot con cédula que no aparece (capturas 04 y 04b): "Enviar solicitud". | "Si no aparece en el censo, el bot no la deja sola: arma una solicitud de inclusión con los campos del Registro Único de Damnificados y la dirige a su alcaldía." | "Solicitud, no inscripción" |
| 5 | 0:50–1:03 | Tablero de trazabilidad (captura 09) y luego perfil "Entidad de control", Pereira (captura 06), con el paso 3 "Por aclarar" resaltado. | "Detrás, cruzamos cédula, teléfono y nombre para detectar duplicados y fallecidos, y seguimos cada apoyo en cinco pasos: anuncio, lista, contrato, dinero entregado y confirmación del damnificado. Así salen cosas como un contrato del operador que figura por cero pesos en SECOP." | Sobre la trazabilidad: "Datos de demostración". Sobre control: "Dato real: SECOP II" |
| 6 | 1:03–1:12 | Perfil "Quiero saber de mi ayuda" (captura 07) en un celular y una laptop lado a lado. | "Tres miradas, un mismo dato: el ciudadano veedor, la entidad de control y el damnificado. Todo agregado, sin datos personales, conforme a la Ley 1581." | "Cédula convertida en hash · grupos menores de 5 suprimidos" |
| 7 | 1:12–1:20 | Pantalla final: logo/nombre EmpreGov, enlace al repositorio y número de WhatsApp. | "EmpreGov: apoyos que se pueden seguir. Que cada peso del sismo llegue, y que se pueda ver." | "github.com/josesalgadoxy-sudo/empregov-apoyos" |

## Cómo grabarlo rápido

1. **Grabación de pantalla:** en Windows, `Win + Alt + R` (Xbox Game Bar) graba la ventana activa. En el celular, la grabación de pantalla nativa.
2. **Bot:** lo más confiable es grabar el WhatsApp real desde un número autorizado. Si el túnel o el token fallan, use el simulador en `/simulador` con el teléfono `3005550101` y la cédula `1088000001` (nombre "Luz Ospina"); para la cédula que no aparece, teléfono `3009998877` y cédula `1088999999`.
3. **Si no hay nada en vivo:** arme el video solo con las capturas de `docs/capturas/respaldo/` y un zoom lento (efecto Ken Burns) en Clipchamp, que viene gratis en Windows.
4. **Voz:** grábela aparte con el celular en un cuarto sin eco y péguela encima. Lea el texto de la columna central; si pasa de 1:30, quite la toma 6.
5. **Subtítulos:** Clipchamp los genera solos en español (Subtítulos automáticos). Revise "RUVIP", "Croma" y "SECOP".

## Respaldo para el jurado

Si el túnel se cae durante la evaluación, todas las pantallas están en [docs/capturas/respaldo/](../capturas/respaldo/), tomadas el 13-dic-2026 con la plataforma corriendo y los datos de demostración cargados.

| Archivo | Qué muestra |
| --- | --- |
| `01-bot-menu.png` | Menú del bot |
| `02-bot-luz-marina-entregado.png` | Consulta de Luz Marina (persona inventada): apoyo entregado con enlace al comprobante simulado |
| `03-bot-cifras-oficiales.png` | Opción 3: cifras oficiales de la ciudad |
| `04-bot-cedula-no-encontrada.png` | Cédula que no está en los censos |
| `04b-bot-solicitud-inclusion.png` | Inicio de la solicitud de inclusión (autorización Ley 1581) |
| `05-tablero-veeduria.png` | Perfil veedor: 8 preguntas frecuentes con gráfico y fuente (cifras reales) |
| `06-tablero-control-pereira.png` | Perfil entidad de control, Pereira: flujo de 5 pasos (cifras reales) |
| `07-tablero-cedula-encontrada.png` | Perfil damnificado: cédula encontrada (banco inventado) |
| `08-tablero-cedula-no-encontrada.png` | Perfil damnificado: cédula no encontrada, salida al bot |
| `09-trazabilidad.png` | Trazabilidad del registro único (datos de demostración, ~1.000 personas ficticias) |
| `10-tablero-publico.png` | Tablero público con cifras reales y fuentes |
