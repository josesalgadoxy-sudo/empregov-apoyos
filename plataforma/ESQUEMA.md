# Esquema de datos y API pública

Toda la API pública es agregada. **No se exportan registros individuales** (Ley 1581). CORS abierto en `/api/agregados` y `/api/publico/bitacora`.

## Endpoints públicos
- `GET /api/agregados` (alias de `/api/publico/resumen`). Ejemplo completo en `agregados-ejemplo.json`.
- `GET /api/publico/bitacora?n=30` devuelve `{ verificacion: {ok, eventos, ultimo_hash}, eventos: [{id, ts, tipo, ref, ciudad, detalle, hash}] }`. `tipo` es registro, estado, apoyo_asignado, apoyo_entregado o reporte; `ref` es el número de solicitud seudónimo o el código del reporte.
- `GET /datos-abiertos.csv` con columnas ciudad, programa, tipo_apoyo, mes, apoyos_entregados, monto_cop.
- `POST /reportar` (form-urlencoded: ciudad, tipo, descripcion) crea un reporte anónimo.

## Forma de /api/agregados
```
{ actualizado, k_min,
  porCiudad: [{ ciudad, registrados, validados, personas_con_apoyo, apoyos_entregados, monto_entregado,
               monto_pendiente, duplicados_detenidos, reportes, dias_promedio_entrega, cobertura }],
  porPrograma: [{ ciudad, programa, tipo, n, monto }],      // n puede ser "<5" y monto null
  porMes: [{ mes: "2026-09", ciudad, n, monto }],
  porSemana: [{ semana, desde, ciudad, n, monto }],
  porActividad: [{ actividad, registrados, con_apoyo }],
  porEnfoque: [{ enfoque, registrados, con_apoyo }],
  porFuente: [{ fuente, n }],
  embudo: { registrados, validados, asignados, entregados },
  reportes: [{ ciudad, tipo, n }],
  duplicadosPorRegla: { misma_cedula_otra_ciudad, misma_cedula_misma_ciudad, en_revision_por_similitud },
  monto_evitado_estimado,
  bitacora: { ok, eventos, ultimo_hash },
  contexto }                                                // cifras DANE; puede ser null
```

## Valores
- **ciudad:** Manizales, Pereira, Cali
- **estado del comerciante:** registrada, en_revision, posible_duplicado, validada, rechazada, apoyo_asignado, apoyo_entregado
- **fuente:** whatsapp, web, censo_cali_fuae, censo_manizales, censo_pereira
- **actividad:** Vendedor ambulante, Vendedor estacionario, Tienda o microcomercio, Venta de comida, Emprendimiento en casa, Otro oficio
- **perdida:** Perdí mi punto de venta, Perdí mercancía, Perdí ambos, Me tocó moverme de zona, Bajaron mis ventas
- **enfoque:** Mujer cabeza de hogar, Persona con discapacidad, Comunidad étnica, Joven (18 a 28), Persona mayor, Ninguno
- **programa:** Fondo Solidario Cali, Reapertura Manizales, Reapertura Pereira, Plan Nacional de Reactivación, Aliados privados, MinTIC Apropiación
- **tipo de apoyo:** Transferencia, Capital semilla, Kit de inventario, Formación digital (monto 0)
- **estado del apoyo:** asignado, entregado
- **tipo de reporte:** Me cobraron por inscribirme, Pagué y no me llegó, Alguien no afectado recibió, Entrega incompleta, Otro

## Duplicados
Un registro cuenta como duplicado detenido cuando, al entrar, su cédula ya existía en cualquier ciudad o fuente, aunque después un verificador lo rechace. Si coincide solo el teléfono o un nombre muy parecido, el registro queda en revisión.

## Registro único: cruce interno de cédula, teléfono y nombre (12-dic, versión 2)

- **No hay código alfanumérico.** La persona consulta con su cédula. Por dentro, la cédula y el teléfono se guardan como seudónimos (HMAC) y el nombre completo normalizado, y se cruzan las tres llaves.
- En el bot, la consulta por cédula responde de inmediato si el número de WhatsApp coincide con el teléfono registrado para esa cédula. Si no coincide, pide el nombre completo (2 intentos).
- Alertas del cruce: `cedula_nombre_distinto` (misma cédula con nombres distintos), `cedula_telefono_distinto` (misma cédula con teléfonos distintos), `telefono_varias_cedulas` (un teléfono asociado a varias cédulas: posible tramitador o fraude), `homonimo_en_revision` (mismo nombre completo con otra cédula). Se mantienen `fallecido` (registro público, **SIMULADO** en la demo; adaptador en `src/verificacion.js`), `duplicado_mismo_municipio` y `duplicado_otro_municipio`. Nada se une de forma automática: todo va a revisión.

### GET /api/trazabilidad
```
{ actualizado, k_min: 5, nota,
  verificacion_vigencia: { modo: "simulado"|"entidad", fuente },
  fuentes: [ { ciudad, fuente, n } ],
  ciudades: [ { ciudad, en_censo, unicos_tras_cruce,
      alertas: { fallecido, duplicado_mismo_municipio, duplicado_otro_municipio, cedula_nombre_distinto, cedula_telefono_distinto, telefono_varias_cedulas, homonimo_en_revision },
      asignados, entregados, entregados_con_comprobante, consultados_por_bot,
      programas: [ { programa, asignados, entregados, entregados_con_comprobante, monto_entregado, alerta_fallecido, alerta_duplicado } ] } ],
  total: { mismos campos sin programas; unicos_tras_cruce cuenta una vez a quien está en dos ciudades },
  bitacora: { ok, eventos, ultimo_hash } }
```
Personas contadas por cédula (seudónimo). Celdas de 1 a 4 salen como `"<5"` y `"oculto"` es supresión complementaria. Las alertas del total suman las de cada ciudad.

### GET /api/publico/bitacora?ref=<radicado>
Devuelve los eventos de ese radicado y de los demás registros de la misma persona (cruce interno por cédula), cada uno con `hash_prev`, `hash` y `hash_ok`, más `todos_ok` y `cadena_global`. Si no lo encuentra: `encontrado: false`.

## Solicitudes de inclusión (v3, 13-dic)

Si la cédula no está en ningún censo, el bot ofrece enviar una **solicitud de inclusión** a la alcaldía del municipio. También se abre escribiendo "No aparezco en el censo", que es el texto del enlace wa.me de la página de consulta. Las 8 preguntas siguen los campos del censo de damnificados (RUD): municipio, nombre, cédula, afectación (vivienda, negocio o ambos), tenencia, personas en el hogar, actividad y barrio o comuna.

- Queda en `comerciantes` con `fuente = 'solicitud_whatsapp'`. Las columnas nuevas son `afectacion`, `tenencia` y `entidad_destino` ("Alcaldía de X · Gestión del Riesgo de Desastres"); las bases ya creadas las reciben por migración automática.
- Pasa por el mismo cruce interno (cédula, teléfono, nombre y fallecido). Si hay alerta, queda en `en_revision`. El funcionario la valida o la rechaza en `/operador`, con el filtro "Solo solicitudes de inclusión".
- `/api/trazabilidad` no las cuenta en `en_censo` ni en `unicos_tras_cruce`. Van aparte en `solicitudes_inclusion`, con supresión de grupos menores de 5.

## Paso 5, Verificación (13-dic)

Si una ayuda figura como entregada, el bot le pregunta a la persona si ya la recibió. Su respuesta queda en la bitácora como evento `confirmacion` con `{recibido: true|false, canal: 'whatsapp'}`. Si responde que no, además se crea un reporte del tipo "Figura entregado y no lo recibí".

`/api/trazabilidad` cuenta la última respuesta de cada persona, por ciudad y en el total:
- `confirmo_recibido`: personas que dijeron que sí la recibieron.
- `dice_no_recibido`: personas que dijeron que no, aunque la entidad la registró como entregada.

En cada programa aparece `dice_no_recibido`. Todo lleva supresión de grupos menores de 5.
