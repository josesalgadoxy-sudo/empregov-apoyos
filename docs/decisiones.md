# Decisiones del equipo

Registro de lo que se decidió durante el hackathon y por qué.

| Fecha | Decisión | Por qué |
| --- | --- | --- |
| 12-dic | Bot de WhatsApp por menús numerados, sin conversación libre ni notas de voz | Funciona en celulares básicos y es predecible |
| 12-dic | No hay registro asistido de personas nuevas | Se sale del reto: el foco son los afectados ya registrados |
| 12-dic | Avisos proactivos cuando cambia el estado | La persona no tiene que estar preguntando |
| 12-dic | El sistema no genera comprobantes; enlaza los de la entidad | No somos la autoridad competente |
| 12-dic | Plataforma gratuita y lista el mismo día: número de prueba de WhatsApp Cloud API y túnel cloudflared; Render como respaldo | Pocos permisos y costo cero |
| 12-dic | No inventar escenarios ni datos de prueba en las vistas públicas; solo cifras reales con fuente | Credibilidad ante el jurado y la ciudadanía |
| 12-dic | Se quitan los datos de desempleo | El reto es sobre trazabilidad de auxilios, no sobre el mercado laboral |
| 12-dic | Foco: cruzar a los afectados ya registrados con quienes ya recibieron auxilio | Es la pregunta central del reto |
| 12-dic | La vigencia de la cédula (fallecidos) es simulada en la demo | Consultar la Registraduría con cédulas reales exige el permiso de la entidad |
| 12-dic | Se retira el código alfanumérico por persona; la consulta es con la cédula y el cruce interno usa cédula, teléfono y nombre completo | Más simple para el comerciante y más robusto contra suplantación |
| 12-dic | El tablero de perfiles no usa prensa; el texto libre se cambia por 8 preguntas frecuentes con gráfico; las alertas pasan a "datos por aclarar" | Ajustes del documento de Jose: lenguaje sencillo y solo fuentes oficiales |
| 13-dic | Quien no aparece en el censo recibe del bot un derecho de petición en Word y los canales para radicarlo; lo envía la persona (reemplaza la solicitud de inclusión del 12-dic) | No se registran usuarios nuevos ni se guardan sus datos; el trámite lo hace la persona ante la autoridad |
