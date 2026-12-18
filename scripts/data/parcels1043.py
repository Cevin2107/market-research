import ast, sys, json, hashlib, zipfile
from pathlib import Path
sys.path.insert(0,str(Path('data/staging/business/qa-tools').resolve()))
from pyproj import Transformer
from shapely.geometry import Point,Polygon
d=Path('data/staging/sites1043')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
inputs={}
for i,(file,expected) in enumerate(zip(map(Path,sys.argv[1:]),[
 '4eb9caacf06e2a4a23dd37424c371128dc8b8146a9906a3b403e61ccf2e68067',
 '4829231630e7de10cf0521a553fea32d815a5edd5acf444fa263497454df663e',
 '4bc650d522d8799ae494376809c4c05391bb9900a3230d2f0e2b19b1070e8217'],strict=True)):
 assert sha(file)==expected
 inputs[file.name]=expected
 if i<2:
  with zipfile.ZipFile(file) as z:
   for n in z.namelist():assert z.read(n)==(d/str(i)/n).read_bytes()
 else:assert sha(d/file.name)==expected
tree=ast.parse((d/'0/reproject.py').read_text('utf8'))
rings=ast.literal_eval(next(t.value for t in tree.body if isinstance(t,ast.Assign) and getattr(t.targets[0],'id',None)=='sets'))
wgs=Transformer.from_crs(9209,4326,always_xy=True)
from_wgs=Transformer.from_crs(4326,9209,always_xy=True)
audit={}
for key,f in zip(['Dainty','United','AnPhat'],json.loads((d/'0/additions.geojson').read_bytes())['features'],strict=True):
 poly=Polygon([(e,n) for n,e in rings[key]])
 xy=f['geometry']['coordinates']
 pt=Point(*from_wgs.transform(*xy))
 area=f['properties']['reported_parcel_area_m2']
 assert poly.is_valid and poly.contains(pt) and abs(poly.area/area-1)<.005
 audit[f['id']]={'reported':area,'projected':poly.area,'inside':True,'margin_m':poly.boundary.distance(pt)}
 if key=='Dainty':
  po=next(g for g in json.loads(Path('data/processed/coverage1011/businesses.geojson').read_bytes())['features'] if g['id']=='way/919395268')
  assert not poly.covers(Point(*from_wgs.transform(*po['geometry']['coordinates'])))
print(audit)
(d/'parcels.json').write_text(json.dumps(dict(sha256=inputs,crs='EPSG:9209',audit=audit),indent=2))
