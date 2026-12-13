# Borradores para redes

Borradores. No se han publicado. Antes de publicar: poner el enlace del video, etiquetar a los organizadores (@GovTech, MinTIC, Croma, Universidad del Rosario) con sus cuentas reales y, si el repositorio sigue privado, quitar ese enlace.

## LinkedIn (unas 220 palabras)

El 10 de agosto un sismo golpeó a Manizales, Pereira y Cali. Cuatro meses después, un vendedor informal que quedó en el censo de su alcaldía todavía no tiene dónde preguntar algo muy simple: ¿ya me entregaron el apoyo?

En el #GovTechHackathon 2026 trabajamos el reto "Apoyos que se pueden seguir" de MinTIC y construimos EmpreGov:

📲 Un bot de WhatsApp por menús. La persona escribe su cédula y sabe si su apoyo fue entregado, cuándo y dónde, con el enlace al comprobante de la entidad. Si no aparece en el censo, el bot arma una solicitud de inclusión para su alcaldía.

🔎 Un tablero con tres miradas (ciudadano veedor, entidad de control y damnificado) que sigue cada ayuda en cinco pasos: anuncio, lista, contrato, dinero entregado y confirmación.

🔐 Cruce de cédula, teléfono y nombre para detectar duplicados, sin publicar un solo dato personal (Ley 1581).

Con las cifras oficiales que reunimos (la mayoría con Croma) encontramos que al menos 23.706 hogares damnificados de Cali y Pereira ya cobraron el apoyo de la UNGRD. Pero de los 4.020 vendedores informales del RUVIP de Pereira nadie ha publicado cuántos cobraron, y el contrato del operador figura por $0 en SECOP II (puede ser un problema de registro, por eso lo marcamos como dato por aclarar). Eso es justo lo que este sistema hace visible.

La demo usa personas inventadas; las cifras públicas son reales y llevan su fuente.

🎥 Video: [enlace]
💻 Código: github.com/josesalgadoxy-sudo/empregov-apoyos

#GovTech #Transparencia #DatosAbiertos #Colombia #WhatsApp

## X (menos de 280 caracteres)

Sismo del 10-ago: ¿al vendedor informal ya le llegó el apoyo? Hicimos EmpreGov en el #GovTechHackathon: bot de WhatsApp que responde con la cédula y tablero que sigue cada peso en 5 pasos. Sin datos personales. 🎥 [enlace]

## X, hilo opcional (3 trinos)

1/ De 4.020 vendedores informales del RUVIP de Pereira, nadie ha publicado cuántos cobraron el apoyo del sismo. En el #GovTechHackathon construimos EmpreGov para que eso se pueda seguir. 🎥 [enlace]

2/ El damnificado escribe su cédula en WhatsApp y sabe si su apoyo fue entregado, con el enlace al comprobante oficial. Si no está en el censo, el bot arma la solicitud de inclusión a su alcaldía.

3/ Veedores y entes de control ven cada ayuda en 5 pasos: anuncio, lista, contrato, entrega y confirmación. Cifras oficiales vía Croma, todo agregado (Ley 1581).

## Fuentes de las cifras citadas

- 23.706 hogares: Cali 18.012 al 30-nov-2026 y Pereira 5.694 al 7-oct-2026, según `datos/datos-reales.json` (Alcaldía de Cali, informe de gestión de 4 meses; Alcaldía de Pereira, publicación 11375). Es un piso: Cali solo cuenta a quienes cobraron los dos pagos, y es el apoyo UNGRD para hogares damnificados en general, no solo comerciantes.
- 4.020 vendedores del RUVIP y $1.000.000 c/u: Alcaldía de Pereira, publicación 11309.
- Contrato del operador por $0: SECOP II, contrato CO1.PCCNTR.9915421 (Apostar), ver "Datos por aclarar" en `datos/datos-reales.json`.
