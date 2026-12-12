# Fuentes (Croma y otras) y cruces de información

Proyecto: "Apoyos que se pueden seguir", GovTech Hackathon 2026, pista de Transparencia.
Fecha de corte de este documento: 12 de diciembre de 2026.
Tablero: https://claude.ai/artifact/2iYqDy8uqrhv4kB2jyp1Uj

Regla general: ninguna cifra entra al tablero sin fuente oficial y sin verificar el total contra esa fuente. No se usa ningún dato personal: todo es agregado.

---

## 1. Qué sacamos de Croma

Croma es el conector de datos públicos de gobierno que usamos para consultar fuentes oficiales colombianas.

### 1.1 DANE: línea base 2018

Herramientas de Croma: censo municipal del DANE y pobreza multidimensional (IPM) municipal.

| Indicador | Cali (76001) | Pereira (66001) | Manizales (17001) |
|---|---|---|---|
| Hogares (censo 2018) | 611.876 | 138.945 | 136.806 |
| % de hogares con privación por trabajo informal (IPM) | 75,3 % | 75,4 % | 70,4 % |
| % de viviendas en estratos 1 y 2 | 47,0 % | 53,8 % | 40,4 % |
| Viviendas sin internet | 165.686 | 53.165 | 45.109 |
| IPM total | 11,9 % | 15,1 % | 13,9 % |

Uso en el tablero: es una **referencia de tamaño**, no un porcentaje de cobertura. Son datos de 2018, de antes del terremoto.

### 1.2 SECOP II: contratos (solo contraste)

Decisión del equipo: SECOP **no es fuente** de cifras de apoyos. Se usa solo para comparar lo que dicen los boletines con lo que se contrató, y nunca se suma a ningún indicador.

Búsqueda en Croma: contratos firmados desde el 10 de agosto de 2026 por las alcaldías de Cali (NIT 890399011), Pereira (NIT 891480030) y Manizales (NIT 890801053) que mencionan el sismo. Funcionó mejor buscando con una sola palabra ("sismo"). Se descartaron los contratos de demoliciones, obras, taludes, alimentación, alojamiento y logística general.

| Ciudad | Contrato | Contratista | Objeto | Valor | Pagado en SECOP | Firma | Estado |
|---|---|---|---|---|---|---|---|
| Pereira | CO1.PCCNTR.9915421 (6456-2026) | Apostadores de Risaralda S.A. (Apostar) | Administrar, verificar, dispersar y entregar las ayudas a vendedores informales. Urgencia manifiesta | **$0** | $0 | 2026-09-07 | Modificado |
| Manizales | CO1.PCCNTR.9960741 | Cruz Roja Colombiana, Seccional Caldas | Operación logística, administrativa y financiera de los subsidios de arrendamiento a familias y comerciantes, septiembre y octubre. Urgencia manifiesta | $3.629.262.000 | $0 | 2026-09-17 | Modificado |
| Cali | CO1.PCCNTR.10132919 | Corpovalle | Recuperación y activación productiva post sismo: fortalecimiento de unidades productivas (Secretaría de Desarrollo Económico) | $3.808.283.049 | $0 | 2026-10-30 | En ejecución |

Otros datos del registro completo:
- **Pereira:** una modificación del 26 de octubre (CO1.CTRMOD.24914357) agrega a 99 vendedores informales de Bon Ice y Vive 100. El contrato termina el 6 de diciembre de 2026.
- **Manizales:** el modificatorio 001 es del 17 de noviembre. Tiene 44 días agregados y termina el 31 de diciembre de 2026.
- **Otros contratos del sismo que se vieron y no entran al contraste porque no entregan apoyos a personas o negocios:**
  - Cali: seguridad alimentaria, $19.670 millones (CO1.PCCNTR.10163039).
  - Cali: encuesta del CNC a hogares afectados, $261 millones (CO1.PCCNTR.10203608).
  - Cali: centro de contacto con IA, $200 millones (CO1.PCCNTR.10225935).
  - Pereira: raciones de alimento, $5.000 millones (CO1.PCCNTR.9903198).
  - Manizales: demoliciones de INFI-Manizales, $5.500 millones (CO1.PCCNTR.9934669).
- **Lo que no se encontró en SECOP:**
  - un contrato de Cali con el nombre "Cali Somos Todos";
  - un contrato de Manizales para los Aportes para la Recuperación Patrimonial;
  - un contrato de Pereira para los comerciantes formales.

### 1.3 Páginas oficiales leídas completas

Lectura de páginas web con Croma:

| Fuente | Qué dice |
|---|---|
| pereira.gov.co/publicaciones/11309 (10 sep. 2026) | 4.020 vendedores informales del RUVIP recibirán $1.000.000 con recursos propios. 1.400 comerciantes formales recibirán hasta $5.000.000 |
| pereira.gov.co/publicaciones/11375 (7 oct. 2026) | 5.694 familias ya recibieron $1.050.543 del Gobierno nacional; 3.098 tienen pendiente el cobro en Apostar |
| centrodeinformacion.manizales.gov.co, balance del 9 nov. 2026 | 8.511 subsidios de arrendamiento entregados (4.064 + 3.126 + 1.321), de $357.000 cada uno según el Decreto 0276 |
| centrodeinformacion.manizales.gov.co, 17 nov. 2026 | Aportes para la Recuperación Patrimonial: "más de 100 entregas" y 2.661 inmuebles que lo requieren |

### 1.4 Búsquedas en prensa (contexto, no entran a los totales)

Estas declaraciones de prensa quedaron en el tablero como "cifras que no cuadran":
- **Pereira:** el secretario de Gobierno dijo que más de 1.280 vendedores habían cobrado (17 sep.). El alcalde habló de "cerca de 5.000" (12 nov.) y de "5.100 pequeños comerciantes" (11 nov.).
- **Manizales:** el alcalde dijo que van cerca de 200 comercios con apoyo (10 dic.).
- **Fondo Milagro:** $624.656 millones aprobados frente a $7.440 millones en procesos contractuales (nov. 2026). **Sin verificar.**

### 1.5 API pública de datos.gov.co (Socrata)

Después de la búsqueda en Croma, el contraste de SECOP se pasó a la **API pública de datos.gov.co**, que no necesita clave. Se usa el conjunto "SECOP II – Contratos Electrónicos", código `jbjy-vk9h`. Los tres contratos aparecen ahí con los mismos valores que dio Croma.

- El script es `secop_contraste.ps1`. La lista de contratos está en `datos/entrada/secop_contratos.csv` y el resultado en `datos/entrada/secop_api.csv`.
- En el tablero, cada contrato tiene un enlace "Datos en la API" que repite exactamente la consulta.

---

## 2. Otras fuentes oficiales (fuera de Croma)

| Ciudad | Fuente | Cifras usadas |
|---|---|---|
| Cali | Alcaldía de Cali, informe de gestión de 4 meses (10 dic. 2026), transparenciaenlaemergencia.ia.cali.gov.co/informe | RUD de 45.140 hogares = 18.012 cobraron el 1.er y 2.º pago + 2.289 aprobados + 24.839 inscritos. 867 negocios recibieron capital semilla (Cali Somos Todos) |
| Nacional | UNGRD, Resolución 0765 de 2026 (citada por El País y La FM, 11 dic.) | $343.515 millones girados a los fondos territoriales; a Cali le corresponden $65.302 millones. Pagos a través de Gane-SuperGIROS y Movii |

---

## 3. Los cruces que hicimos

### 3.1 Cruce de totales: tablero contra fuente

Cada total del tablero se recalculó y se comparó con la fuente.

| Indicador | Cálculo | Resultado |
|---|---|---|
| Cali, RUD | 18.012 + 2.289 + 24.839 | 45.140 hogares ✓ (igual al informe) |
| Pereira, apoyo UNGRD | 5.694 + 3.098 | 8.792 hogares |
| Registrados (hogares) | 45.140 + 8.792 | **53.932 hogares** ✓ |
| Pagados (hogares) | 18.012 (Cali) + 5.694 (Pereira) | **23.706 hogares** ✓ |
| Monto aprobado | $56.737,8 M + $7.210,4 M + $3.038,4 M + $4.020 M + $5.981,8 M + $3.254,6 M | **$80.243 millones** ✓ |

Los montos marcados como "calculado" se obtienen multiplicando la cantidad por el valor unitario oficial:
- Cali: hogares × $3,15 millones.
- Pereira UNGRD: hogares × $1.050.543.
- Pereira vendedores: 4.020 × $1.000.000.
- Manizales: 8.511 × $357.000.

### 3.2 Cruce entre fuentes de una misma ciudad (cifras que no cuadran)

| Tema | Fuente A | Fuente B | Qué hicimos |
|---|---|---|---|
| Cali, RUD | 45.140 (informe, corte 30 nov.) | 45.138 (boletín del 27 nov.) | Se usa el informe, que es el más reciente |
| Cali, pagos | 9.025 familias y $9.476 millones (página "Apoyos económicos") | 18.012 hogares con dos pagos (informe) | Ninguna dice a qué pago ni a qué corte corresponde. Se usa solo el informe |
| Cali, RUD pendiente | — | Unas 4.000 familias esperan entrar al RUD (Procuraduría, según El Tiempo, 10 dic.) | Solo como contexto |
| Pereira, vendedores | 4.020 aprobados (boletín oficial) | Más de 1.280 cobraron / cerca de 5.000 / 5.100 (prensa) | El tablero no muestra pagados de vendedores porque no hay cifra oficial |
| Pereira, UNGRD | Último dato oficial: 7 oct. | La Gobernación abrió el 2.º y 3.er pago el 10 dic., sin cifras | Se advierte que el corte es viejo |

### 3.3 Cruce boletines contra SECOP (contraste)

| Ciudad | Boletín | SECOP | Lectura |
|---|---|---|---|
| Pereira | 4.020 vendedores × $1.000.000 = $4.020 millones (cálculo propio) | Contrato del operador Apostar con valor **$0** | El dinero anunciado no aparece en el contrato del operador. Puede pagarse por otra vía, pero no se ve en SECOP |
| Manizales | 8.511 subsidios entregados × $357.000 = $3.038 millones | Contrato con la Cruz Roja por $3.629.262.000, que alcanza **exactamente para 10.166 subsidios** (cálculo propio) | La diferencia es de 1.655 subsidios. El contrato incluye a comerciantes y el balance no los separa |
| Cali | Cali Somos Todos: $10.300 millones; ejecución inicial de $7.359 millones | Contrato con Corpovalle por $3.808 millones para reactivación | No se puede saber si el contrato hace parte de la alianza |

Ojo: que SECOP muestre $0 pagado no prueba que no se haya pagado, porque muchas entidades no actualizan ese campo.

### 3.4 Cruce con la línea base del DANE (escala)

Hogares con trabajo informal estimados = hogares de 2018 × % de privación por trabajo informal (IPM):

| Ciudad | Estimado | Informales en el registro | Por cada 1.000 hogares |
|---|---|---|---|
| Cali | 611.876 × 75,3 % = 460.743 | Sin dato (las fuentes no separan a los informales) | — |
| Pereira | 138.945 × 75,4 % = 104.765 | 4.020 | 38,4 |
| Manizales | 136.806 × 70,4 % = 96.311 | Sin dato (no se encontró un apoyo para informales) | — |

Lectura: en Pereira, el registro de vendedores equivale a unos 38 por cada 1.000 hogares con trabajo informal. Es una referencia de tamaño, no de cobertura.

### 3.5 Cruce de "pagados": qué cuenta cada ciudad

| Ciudad | Cifra | Qué cuenta | Corte |
|---|---|---|---|
| Cali | 18.012 hogares | Hogares que cobraron el **1.er y el 2.º pago** del apoyo UNGRD | 10 dic. |
| Pereira | 5.694 hogares | Hogares que cobraron el **1.er pago** del apoyo UNGRD | 7 oct. |
| Manizales | 8.511 pagos | Subsidios de arrendamiento entregados; una familia puede tener más de uno | 9 nov. |
| Cali | 867 negocios | Capital semilla en especie | 10 dic. |

Conclusiones que quedaron escritas en el tablero:
- Los 23.706 hogares son un **piso**, porque Cali solo cuenta a quienes ya cobraron dos pagos.
- Los cortes están hasta dos meses separados.
- El apoyo UNGRD es para hogares damnificados en general, **no exclusivo de comerciantes informales**.
- No hay forma pública de comprobar que el dinero llegó. Para validarlo harían falta los conteos de cobros del operador de pagos (Apostar, Gane-SuperGIROS, Movii) por cada corte.

### 3.6 Cruce de duplicados entre ciudades (diseñado, sin datos reales)

- **Método:** cada alcaldía calcula en su propio equipo un HMAC-SHA256 de `TIPO|NUMERO` del documento con **una clave secreta compartida** (`hashear_ids.ps1`). Solo entrega `id_hash`, municipio y tipo de apoyo.
- **El cruce:** lo hace un custodio neutral, que publica solo **conteos**. Los conteos de 1 a 4 se publican como "<5". Los hashes nunca se publican.
- **Qué cuenta como duplicado:** la misma persona **en el mismo tipo de apoyo** en dos ciudades. Recibir dos apoyos distintos es legítimo.
- **Estado:** el script está probado con datos de ejemplo. **No se ha corrido con listas reales**, porque las alcaldías no las han entregado. Por eso el tablero dice "Sin cruce cargado".
- **Ajuste a la regla original:** pedía "sal en cada ciudad", pero una sal distinta por ciudad impide cruzar, porque la misma cédula daría hashes distintos. Por eso se usa una clave común en custodia.

### 3.7 Cruce del lector con IA contra el tablero

El lector propone filas a partir de un boletín pegado. Luego la página las revisa sin IA:
- la frase citada debe estar en el texto;
- la cifra debe aparecer escrita en esa frase;
- se compara con el tablero por ciudad, tipo de apoyo y estado.

| Prueba | Resultado |
|---|---|
| Texto de ejemplo | 4.020 coincide con el tablero. 1.280 se marca como aproximada, de prensa y dato nuevo. 1.400 se marcó como "personas" en vez de "negocios"; se corrigió el prompt y ahora el lector avisa "Unidad distinta" |
| Boletín oficial de Pereira del 7 oct. | 5.694 pagados y 3.098 aprobados **coinciden con el tablero**. La IA señaló sola que el boletín no da fecha de corte y que no queda claro si las 3.098 familias están dentro de las 5.694 |
| Cita inventada o cifra calculada | Bloqueadas |
| Texto con cédulas | Rechazado antes de enviarse a la IA |

---

## 4. Lo que falta para validar mejor

1. Conteos de cobros por corte de los operadores de pago (Apostar, Gane-SuperGIROS, Movii), solo agregados.
2. Cifras de la UNGRD por municipio, para compararlas con las de cada alcaldía.
3. Listas reales hasheadas de las tres alcaldías, para correr el cruce de duplicados.
4. Un dato oficial de Pereira posterior al 7 de octubre, y de cuántos vendedores informales cobraron.
5. Que Cali separe en el informe a los comerciantes formales y a los informales.

## 5. Archivos

| Archivo | Qué es |
|---|---|
| `datos/entrada/bases_*.csv` | Cifras oficiales por ciudad en el formato común |
| `datos/entrada/secop_contratos.csv`, `secop_api.csv` | Contratos elegidos y su consulta a la API de datos.gov.co |
| `datos/salida/totales_para_verificar.csv` | Totales que recalcula el script para revisarlos contra la fuente |
| `datos/salida/escala_dane.csv` | Cruce con el DANE |
| `FORMATO.md` | Reglas del formato y de las sumas |
| `unir_bases.ps1`, `hashear_ids.ps1`, `secop_contraste.ps1` | Scripts |
