# Web «Colombia Solidaria» (según el boceto)

Versión 2 (13-dic): combina la lógica de los tableros anteriores (3 perfiles) con el diseño del boceto. En la web: Panel (KPIs, trazabilidad por cédula, mapa, contratos), Veeduría (8 preguntas que cambian el gráfico y «Explore los datos» con filtros), Entidad de control (flujo de 5 pasos por ciudad, SECOP, cómo llevar la trazabilidad) y Fuentes. La consulta del damnificado solo aparece al entrar desde el celular (o con `#movil`). El selector de ciudad filtra todas las vistas.

Página única que replica el boceto: encabezado, vista móvil del damnificado, panel institucional con 4 indicadores, trazabilidad por beneficiario (búsqueda por cédula o ID y línea de tiempo de 5 pasos), mapa de cobertura y franja «¿Cómo funciona?». Debajo: contratos de los operadores (SECOP II vía Croma), lo que no cuadra y fuentes.

- Cifras: solo oficiales, de `datos-reales.json` (consultadas con Croma). «Sin duplicidades» muestra «Sin cruce» porque las alcaldías no han entregado listas.
- Personas: ficticias (`banco-ficticio.json`), rotuladas en pantalla. La página guarda solo SHA-256(sal|cédula), los 4 últimos dígitos y el nombre inventado.
- Recibo: siempre enlace a la entidad oficial.
- Contratos: Apostar (CO1.PCCNTR.9915421), Cruz Roja Caldas (CO1.PCCNTR.9960741), Corpovalle (CO1.PCCNTR.10132919), releídos con `secop_contract` de Croma el 13-dic-2026.

Regenerar: `python3 tableros/boceto/build.py` desde la raíz (necesita los JSON en las rutas del script). `index.html` es autocontenido.
