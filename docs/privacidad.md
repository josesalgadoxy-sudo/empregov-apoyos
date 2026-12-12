# Privacidad y supresión de grupos menores de 5

## Principios
- No se usa ningún dato personal real. Las personas de la demo son ficticias.
- Las APIs públicas solo devuelven conteos y sumas, nunca registros individuales.
- Cédula y teléfono se guardan con HMAC y cifrado (ver [cruce-y-alertas.md](cruce-y-alertas.md)).
- La bitácora pública no muestra nombres, cédulas ni operadores.
- El sistema no genera comprobantes. Guarda y entrega el enlace que emite la entidad competente. En la demo, `/comprobante/<código>` está marcado como SIMULADO.

## ¿Por qué se ocultan los grupos menores de 5?
Si un tablero dice "Pereira · Aliados privados · 1 persona entregada", cualquiera que conozca a un vecino beneficiario puede saber que fue él. Con grupos pequeños, un dato agregado se vuelve personal.

Por eso se aplica un umbral **k = 5**:
1. **Supresión primaria.** Una celda con 1 a 4 personas se muestra como `<5`. El cero sí se muestra, porque no identifica a nadie.
2. **Supresión complementaria.** Si en una fila o columna se ocultó una sola celda, se podría recuperar restando del total. Para evitarlo se oculta una segunda celda, que aparece como `oculto`.
3. Los montos de una celda suprimida también se ocultan.

Ejemplo ilustrativo: si una ciudad publica un total de 15 entregas repartidas en dos programas, con 12 y 3, el 3 sale como `<5`. Como el total se publica, el 3 se podría calcular restando (15 − 12), así que el 12 también se oculta y aparece como `oculto`.

La regla está en `plataforma/src/publico.js`.
