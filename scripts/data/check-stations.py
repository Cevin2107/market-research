"""Verify locally extracted fields against the published PDF. Never plot a monitor as a company."""
from pathlib import Path
import sys, json, hashlib, re, unicodedata
root = Path('data/staging')
sys.path.insert(0,str(root/'pdf'))
from pypdf import PdfReader
path=root/'stations.pdf'
assert hashlib.sha256(path.read_bytes()).hexdigest()=='cd12065aed2b7a72a335404b87903f8e73c8f5c5a93546f843a6b9391118dd00'
data=json.loads((root/'monitoring.json').read_bytes())
def clean(s):
    return re.sub(r'\s+', '', unicodedata.normalize('NFC',s).casefold()).replace(',','.')
texts=[clean(p.extract_text()) for p in PdfReader(path).pages]
checks=[]
for n,name,old,ward,*coords in data['rows']:
    page=3+sum(n>=k for k in [5,10,16,20,24,29,33,40,46,53,59,65,70,76,81])
    s=texts[page-1]
    issues=[x for x in [name,ward,*coords] if clean(x) not in s and x!='-']
    checks.append(dict(row=n,page=page,missing=issues))
    if issues:print(n,issues)
assert len(checks)==88
assert not [r for r in checks if str(r['row']) in data['gem'] and r['missing']]
(root/'business/stations-check.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),encoding='utf8')
print('PDF pages',len(texts),'rows',len(checks),'checked plant records',len(data['gem']))
