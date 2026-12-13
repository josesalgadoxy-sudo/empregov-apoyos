import json,hashlib,secrets
t=open('tableros/boceto/plantilla.html').read()
d=json.load(open('datos/datos-reales.json'))
bk=json.load(open('datos/banco-ficticio.json'))
geo=json.load(open('tableros/boceto/geo.json'))
sal=secrets.token_hex(8)
import base64,os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
def cifra(p):
    # El nombre solo se descifra con la cédula: clave = SHA-256('k|sal|cédula'), AES-GCM.
    k=hashlib.sha256(('k|'+sal+'|'+p['cedula']).encode()).digest();iv=os.urandom(12)
    return {'iv':base64.b64encode(iv).decode(),'nc':base64.b64encode(AESGCM(k).encrypt(iv,p['nombre'].encode(),None)).decode()}
regs=[{'h':hashlib.sha256((sal+'|'+p['cedula']).encode()).hexdigest(),**cifra(p),'ciudad':p['ciudad'],'censo':p['censo'],'programa':p['programa'],'monto':p['monto'],'estado':p['estado'],'fecha':p['fecha'],'canal':p['canal'],'enlace':p['enlace_oficial'],'alertas':p['alertas'],'nota_alerta':p.get('nota_alerta')} for p in bk['personas']]
b={'aviso':bk['AVISO'],'sal':sal,'registros':regs}
# Contratos consultados en SECOP II con Croma (secop_contract, cache=false) el 13-dic-2026
con=[
 {'id':'CO1.PCCNTR.9915421','ciudad':'Pereira','estado':'Modificado','contratista':'Apostadores de Risaralda S.A. (Apostar)','objeto':'Administrar, verificar, dispersar y entregar las ayudas económicas a los vendedores informales identificados. Urgencia manifiesta.','valor':0,'pagado':0,'firma':'2026-09-07','fin':'2026-12-06','dias':0,'modif':'26-oct: se agregan 99 vendedores informales de Bon Ice y Vive 100 (CO1.CTRMOD.24914357).','url':'https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.10853593&isFromPublicArea=True&isModal=true&asPopupView=true'},
 {'id':'CO1.PCCNTR.9960741','ciudad':'Manizales','estado':'Modificado','contratista':'Cruz Roja Colombiana, Seccional Caldas','objeto':'Operación logística, administrativa y financiera de los subsidios de arriendo a familias y comerciantes, septiembre y octubre. Urgencia manifiesta.','valor':3629262000,'pagado':0,'firma':'2026-09-17','fin':'2026-12-31','dias':44,'modif':'17-nov: modificatorio 001 (CO1.CTRMOD.25188561). Liquidación hasta el 30-abr-2027.','url':'https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.10916435&isFromPublicArea=True&isModal=true&asPopupView=true'},
 {'id':'CO1.PCCNTR.10132919','ciudad':'Cali','estado':'En ejecución','contratista':'Corpovalle','objeto':'Recuperación y activación productiva post sismo: fortalecimiento de unidades productivas (Secretaría de Desarrollo Económico).','valor':3808283049,'pagado':0,'firma':'2026-10-30','fin':'2026-12-31','dias':0,'modif':'Sin modificaciones. Liquidación hasta el 30-abr-2027.','url':'https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.11152432&isFromPublicArea=True&isModal=true&asPopupView=true'}]
J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
out=t.replace('__DATOS__',J(d)).replace('__BANCO__',J(b)).replace('__GEO__',J(geo)).replace('__CONTRATOS__',J(con))
open('tableros/boceto/index.html','w').write(out);print(len(out))
