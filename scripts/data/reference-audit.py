import json,hashlib,re,unicodedata
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET
root=Path('data/staging/verified/education')
def rows(file):
 with ZipFile(file) as z:
  assert not z.testzip()
  ss=[''.join(e.itertext()) for e in ET.fromstring(z.read('xl/sharedStrings.xml'))] if 'xl/sharedStrings.xml' in z.namelist() else []
  for r in ET.fromstring(z.read('xl/worksheets/sheet1.xml')).findall('.//{*}row'):
   out={}
   for c in r:
    v=c.findtext('{*}v') or ''
    out[c.get('r').rstrip('0123456789')]=ss[int(v)] if c.get('t')=='s' and v else (''.join(c.itertext()) if c.get('t')=='inlineStr' else v)
   yield out

from collections import Counter
def fold(x):
 x=unicodedata.normalize('NFD',x.casefold().replace('đ','d'))
 return ' '.join(re.sub('[^a-z0-9]+',' ',''.join(c for c in x if not unicodedata.combining(c))).split())
def name(x):
 x=fold(x or '')
 for a,b in [('trung hoc pho thong','thpt'),('trung hoc co so','thcs'),('tieu hoc','th'),('mam non','mn'),('benh vien','bv')]:
  x=x.replace(a,b)
 return re.sub('^truong ','',x)
def read(p):return json.loads(p.read_bytes())
base=Path('data/processed/verified')
def typed(x):
 return ' '.join(re.sub(r'[^\w]+',' ',unicodedata.normalize('NFC',x.casefold())).split())
wards={typed(f['properties']['name']):f['id'] for f in read(base/'wards.geojson')['features']}
pois=read(base/'poi.geojson')['features']
assert len(wards)==114
table={};summary=[]
for f in sorted(list(root.glob('*.xlsx'))+list((root.parent/'health').glob('*.xlsx'))):
 edu=f.parent==root
 a=list(rows(f))
 start=5 if edu else (1 if f.name.startswith('857') else 2)
 total=0;unassigned=0;matches=set();byward=Counter();labels=set()
 index={}
 for x in pois:
  p=x['properties']
  if p['category'] in (['school','kindergarten'] if edu else ['hospital','clinic','doctors','dentist']):
   index.setdefault((name(p.get('name')),p['ward_code']),[]).append(x['id'])
 for r in a[start:]:
  if edu:
   n=r.get('C','')
   addr=r.get('G' if f.name.startswith(('mam','tieu')) else 'H','')
   labels.add(r.get('B','').strip())
  elif f.name.startswith('5a28'):
   n=r.get('A','');addr='' # old geography cannot establish current code
  else:
   n=r.get('C','').strip() or r.get('B','');addr=r.get('E','')
  if not n.strip():continue
  total+=1
  address=' '+typed(addr)+' '
  codes=[v for k,v in wards.items() if ' '+k+' ' in address]
  if len(codes)!=1:unassigned+=1;continue
  code=codes[0];byward[code]+=1
  found=index.get((name(n),code),[])
  if len(found)==1:matches.add(found[0])
 manifest=read(f.with_suffix('' if edu else '.json'))
 record=dict(file=f.name,source=manifest[0] if edu else manifest,date='2026-12-18',rights='internal reference only',sha256=hashlib.sha256(f.read_bytes()).hexdigest(),rows=total,distinct_nonblank_school_codes=len(labels-{''}) if edu else None,unassigned=unassigned,wards=len(byward),candidate_osm_ids=sorted(matches))
 assert sum(byward.values())+unassigned==total
 summary.append(record)
 table[f.name]={code:byward[code] or None for code in wards.values()}
 print(f.name,total,unassigned,len(byward),len(matches))
(root.parent/'reference-audit.json').write_text(json.dumps(dict(method='No pooling across workbooks. Only one explicit typed current ward in address, exact folded school/health name and unique matching OSM POI. Candidates only. Null = no source row allocated. Pre-merger west list not mapped.',sources=summary,counts=table),ensure_ascii=False,indent=2),encoding='utf8')

