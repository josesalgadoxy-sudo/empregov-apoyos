# Arma index.html a partir de plantilla.html y los datos de ../../datos/
import json, pathlib
aqui = pathlib.Path(__file__).parent
datos = aqui.parent.parent / 'datos'
t = (aqui / 'plantilla.html').read_text()
d = json.dumps(json.load(open(datos / 'datos-reales.json')), ensure_ascii=False).replace('<', '\\u003c')
b = json.dumps(json.load(open(datos / 'banco-ficticio.json')), ensure_ascii=False).replace('<', '\\u003c')
(aqui / 'index.html').write_text(t.replace('__DATOS__', d).replace('__BANCO__', b))
