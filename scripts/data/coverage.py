import csv,json,hashlib
from pathlib import Path
p=Path('data/staging/verified')
read=lambda f: json.loads(f.read_bytes())
m=read(Path('data/processed/verified/manifest.json'))
old=read(Path('data/processed/local/manifest.json'))
extra=read(p/'reference-audit.json')['counts']
markets={i['ward_code']:i for i in read(p/'markets/audit.json')['wards']}
r=list(csv.DictReader((p/'roads/wards.csv').open(encoding='utf-8-sig')))
assert len(r)==len(markets)==len(set(x['ward_code'] for x in r))==114
for row in r:
 code=row['ward_code'];a=m['coverage_by_ward'][code];b=old['coverage_by_ward'][code]
 assert int(row['count'])==a['roads']
 row.update(admin=a['admin'],population=a['population'],poi=a['poi'],poi_added=a['poi']-b['poi'],companies=a['businesses'],companies_added=(a['businesses'] or 0)-(b['businesses'] or 0),markets_osm=markets[code]['v2_records'],market_reference=markets[code]['official_groups'] or None)
 for key,v in extra.items():
  if key.startswith('5a28'):continue
  row[{'611a4ffa-622d-4ff3-9ae3-0e84d2db2151':'bhyt','85785329-9b0c-4ebf-8475-6705c238a952':'kcb'}.get(key.split('.')[0],key.split('.')[0])+'_ref']=v[code]
with (p/'coverage-114.csv').open('w',newline='',encoding='utf-8-sig') as f:
 w=csv.DictWriter(f,fieldnames=r[0].keys());w.writeheader();w.writerows(r)
files=['coverage-114.csv','admin/comparison.json','amenities/qa.json','companies/audit.json','heza/summary.json','markets/https-check.json','markets/audit.json','reference-audit.json','roads/report.json','http.json']
(p/'index.json').write_text(json.dumps(dict(release=m['revision']['id'],internal_only=True,checked='2026-12-18',sha256={i:hashlib.sha256((p/i).read_bytes()).hexdigest() for i in files}),indent=2))
print(sum(i['poi_added'] for i in r),sum(i['companies_added'] for i in r))
