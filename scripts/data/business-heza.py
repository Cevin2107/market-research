"""Private HEZA 2025 screening. No distribution or storage of contact, owner, or finance fields."""
import json,unicodedata,re,hashlib
from collections import Counter
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET
p=Path('data/staging/business')
file=p/'heza-internal.xlsx'
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(file)=='5d70bda66e758a9e7c8230e0593a9a36d9a9b036bb595008fe6ec31d26f54290'
def clean(s):return ' '.join(unicodedata.normalize('NFC',s).split())
with ZipFile(file) as z:
 assert z.testzip() is None
 assert [e.get('name') for e in ET.fromstring(z.read('xl/workbook.xml')).findall('.//{*}sheet')]==['Sheet1']
 s=[''.join(si.itertext()) for si in ET.fromstring(z.read('xl/sharedStrings.xml'))]
 rows=ET.fromstring(z.read('xl/worksheets/sheet1.xml')).findall('.//{*}row')
 def cols(r):
  out={}
  for c in r:
   k=c.get('r','').rstrip('0123456789')
   if k not in ('A','B','D','W','X','Z'):continue
   v=c.findtext('{*}v') or ''
   out[k]=clean(s[int(v)] if c.get('t')=='s' and v else v)
  return out
 assert cols(rows[1])['B']=='TÊN TỔ CHỨC KINH TẾ/ TÊN DN' and cols(rows[1])['W']=='ĐỊA ĐIỂM/ LÔ ĐẤT'
 data={int(r.get('r')):cols(r) for r in rows[2:]}

def val(v):
 return None if v.casefold() in ('','null','n/a','-') else v
def key(v):
 return (v or '').casefold()
def write(name,value):
 target=p/name
 target.write_bytes((json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode())
 return {'file':name,'sha256':sha(target)}
def safe(v):return not re.search(r'@|\d{9}|\b(?:ông|bà|sđt|điện thoại|liên hệ)\b',v or '',re.I)
groups={}
flags=Counter()
rejected={}
for i,row in data.items():
 zone,name,project,plot,legacy=[val(row[k])for k in 'ABDWX']
 flags['with_organization_text']+=name is not None
 flags['with_project_text']+=project is not None
 flags['with_plot_text']+=plot is not None
 flags['with_legacy_district']+=legacy is not None
 reason=None
 if not name:reason='missing_organization'
 elif not re.match(r'^(?:công ty|tổng công ty|chi nhánh|tập đoàn)\b',name,re.I):reason='other_organization_review'
 elif not all(map(safe,[zone,name,plot,legacy])):reason='review_sensitive_text'
 if reason:
  rejected.setdefault(reason,[]).append(i)
  continue
 match=tuple(map(key,[name,zone,plot,legacy]))
 groups.setdefault(match,dict(organization_label=name,zone=zone,plot=plot,legacy_district=legacy,source_rows=[],status='unlocated',coordinates=None))['source_rows'].append(i)
assert len(data)==715 and sum(map(len,rejected.values()))+sum(len(g['source_rows'])for g in groups.values())==len(data)
assert len(set(i for g in groups.values() for i in g['source_rows']))==sum(len(g['source_rows'])for g in groups.values())
labels=set(key(val(r['B'])) for r in data.values())-{''}
summary=dict(url='https://data.haiphong.gov.vn/dataset/0ad561cc-c4d5-4fa2-ad43-5f39832baeaa/resource/59eb6e4b-1e7b-419c-ba77-92b194b445b3/download/cac-doanh-nghip-d-an-trong-khu-cn-khu-kinh-t-hi-phong-2025.xlsx',metadata='https://data.haiphong.gov.vn/km/dataset/cac-doanh-nghiep-du-an-trong-khu-cong-nghiep-khu-kinh-te-hp-2025/resource/59eb6e4b-1e7b-419c-ba77-92b194b445b3',
 downloaded='2026-12-18',method='HTTPS GET Node fetch, 200',updated='2026-01-12',reference_year=2025,bytes_downloaded=file.stat().st_size,sha256=sha(file),
 license='No License Provided',distribution='internal_only',datastore=False,prior_errors=['curl (7) :443 HTTP 000 for XLSX, resource_show, heza.gov.vn/kcn/, hezaworks.vn/doanh_nghiep/dscty and cdn.haiphong.gov.vn industry PDF','Second XLSX attempt with Windows curl (35) SEC_E_NO_CREDENTIALS. Node fetch succeeded.'],
 rows=len(data),sheet='Sheet1',range='3:717',fields=flags,distinct_organization_labels=len(labels),groups=len(groups),groups_with_plot=sum(bool(g['plot'])for g in groups.values()),
 grouping='NFC, collapsed spaces, casefold on B+A+W+X. Empty/NULL mapped to null. Grouped references are not counts of legal entities or distinct sites. D used for presence count only. Only organization prefixes, no investor or contact fields.',
 rejected_by_reason={k:len(v)for k,v in rejected.items()},zone_labels=Counter(r['A'] for r in data.values()),coverage='Legacy eastern districts only identifiable from X. No coordinate fields. No spatial coverage implied. No point emitted from this workbook.',
 mapped_from_workbook=0,
 internal_queue=write('heza-pending.json',dict(groups=list(groups.values()),review_by_source_row=rejected)))
print({k:v for k,v in summary.items() if k in ('fields','groups','groups_with_plot','distinct_organization_labels','rejected_by_reason','sha256','rows')})
write('heza-summary.json',summary)

