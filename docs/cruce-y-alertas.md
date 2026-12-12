# Cruce de cédula, teléfono y nombre

Se retiró el código alfanumérico por persona (decisión del 12-dic). La consulta es con la cédula, y el cruce interno usa tres llaves.

| Llave | Para qué sirve |
| --- | --- |
| **Cédula** | Llave principal. Une a la misma persona en todas las listas y ciudades |
| **Teléfono único** | Confirma que quien consulta es el titular. Un teléfono debería corresponder a una sola cédula |
| **Nombre completo** | Confirma la identidad cuando el teléfono no coincide, y detecta homónimos |

La identidad se da por confirmada solo cuando las tres cuadran.

## Alertas que genera el cruce
| Clave en `/api/trazabilidad` | Significado | ¿Frena el pago? |
| --- | --- | --- |
| `fallecido` | La cédula figura como fallecida (verificación SIMULADA en la demo) | Sí |
| `cedula_nombre_distinto` | La misma cédula aparece con nombres distintos | Sí |
| `telefono_varias_cedulas` | Un mismo teléfono está registrado con varias cédulas | Sí |
| `cedula_telefono_distinto` | La misma cédula aparece con teléfonos distintos | Sí |
| `homonimo_en_revision` | Mismo nombre completo con otra cédula | Sí, hasta que una persona lo revise |
| `duplicado_mismo_municipio` | Misma cédula dos veces en el mismo municipio o programa | Se cuenta una sola vez |
| `duplicado_otro_municipio` | Misma cédula en otro municipio | Se cuenta una sola vez |

Un nombre igual nunca une dos registros por sí solo, porque puede ser un homónimo.

## Cómo se guardan las llaves
- La cédula y el teléfono se guardan como HMAC-SHA256 con una sal secreta (`HASH_SALT`). Así se pueden comparar sin guardarlos en claro.
- El teléfono también se guarda cifrado con AES-256-GCM, solo para poder enviar los avisos por WhatsApp.
- El nombre se normaliza (sin tildes ni mayúsculas) antes de compararlo.
- Ninguna de las tres llaves sale en las APIs públicas.

## Resultado con los datos de demostración
1.001 registros que corresponden a 926 personas. 7 cédulas con otro nombre, 38 con otro teléfono, 36 personas que comparten teléfono con otra cédula y 66 posibles homónimos. Son datos ficticios.
