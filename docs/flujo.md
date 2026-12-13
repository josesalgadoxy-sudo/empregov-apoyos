# Flujo de la solución

La infografía está en [`tableros/infografia.html`](../tableros/infografia.html).

![Infografía](capturas/infografia.png)

## 1. Juntar las listas que ya existen
Se cargan los censos de afectados de cada alcaldía y la lista RUVIP de vendedores informales de Pereira. En la demo son listas ficticias con la misma forma que tendrían las reales: Cali (Formulario Único), Manizales, Pereira y RUVIP Pereira. No se inscriben personas nuevas.

## 2. Cruzar a cada persona
Cada registro se compara por dentro con tres llaves: cédula, teléfono y nombre completo (ver [cruce-y-alertas.md](cruce-y-alertas.md)). La misma cédula en dos listas es la misma persona. Si una llave no cuadra, se genera una alerta y el pago se detiene hasta que una persona la revisa. También se verifica si la cédula figura como fallecida; en la demo esa consulta es simulada.

## 3. Tablero de trazabilidad
`/trazabilidad` muestra el embudo por ciudad y programa:

1. En los censos
2. Únicas tras el cruce
3. Sin alertas que frenen el pago
4. Con auxilio asignado
5. Entregado (la entidad registró el pago)
6. Con comprobante oficial enlazado
7. Confirmado por la persona en WhatsApp

Debajo del embudo aparecen las alertas del cruce, el origen de los registros y una tabla por ciudad y programa. Fuera del servidor la página se ve vacía a propósito, para no mostrar cifras inventadas.

## 4. El bot de WhatsApp
Funciona con menús numerados, sin conversación libre ni notas de voz.
- La persona escribe su cédula. Si escribe desde el teléfono registrado para esa cédula, el bot responde de una vez. Si escribe desde otro número, le pide su nombre completo y solo responde si coincide (2 intentos).
- Le dice si su auxilio fue asignado o entregado, y le da el enlace al comprobante que emitió la entidad.
- Le envía un aviso cada vez que cambia su estado.
- Si no aparece en el censo, el bot le arma un derecho de petición en Word y le dice dónde radicarlo. La persona lo envía; no se guardan sus datos.

## 5. La ciudadanía verifica
- Tablero público con las cifras reales que publicaron las alcaldías, cada una con su fuente.
- Datos abiertos agregados en `/datos-abiertos.csv`.
- Bitácora pública encadenada por hash: si alguien altera un evento, la cadena deja de cuadrar.
- Reporte anónimo de irregularidades en `/reportar`.
