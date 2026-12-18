"""Use the existing geofabrik/py311 interpreter and local QA tools."""
from pathlib import Path
import sys, os, json, hashlib
sys.path.insert(0,'data/staging/business/qa-tools')
from shapely.geometry import Point, Polygon, shape
from pyproj import Transformer
from pyproj.network import set_network_enabled
set_network_enabled(False)
if not __debug__: raise RuntimeError("Assertions required")
d=Path('data/processed/sites1043')
g=Path.home()/'Atlas-Gap-Screen-1050'
s=Path('data/staging/sites1136')
def data(path): return json.loads(path.read_bytes())
def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
osm=g/'proposal-crosschecked-sites.geojson'
meta=Path(os.environ['TEMP'])/'atlas-huazhong-doson-campus-review.geojson'
audit=data(g/'evidence-audit.json')
assert sha(d/'manifest.json')==audit['baseline_sites1043_hash']=='cc3f016046ac5cef0edd7e128a64a1e3aa9b583ae2a1856d5b3baaf53c100075'
assert sha(osm)==audit['final_hash']=='96bad01f5e73a0de7d0e1ea12f34495c6c85d174d926da35ee6e844f908f98ed'
assert sha(meta)=='e79f40dcef2ba002600b63bfcd929828494db068e0fc2b6745649bcf8a606ef4'
raw={i['id']:i['coordinates'] for i in data(g/'internal-shortlist.json')}
poi={i['id']:i['geometry']['coordinates'] for i in data(d/'poi.geojson')['features']}
wards={i['id']:shape(i['geometry']) for i in data(d/'wards.geojson')['features']}
city=shape(data(d/'province.geojson')['features'][0]['geometry'])
sites=data(osm)['features']
assert len(sites)==4
for f in sites:
    assert f['id'] not in audit['internal_hold']
    assert f['geometry']['coordinates']==(poi if f['properties']['related_poi_id'] else raw)[f['id']]
h,=data(meta)['features']
for f in sites+[h]:
    pt=shape(f['geometry'])
    assert pt.is_valid and city.contains(pt)
    assert [k for k,v in wards.items() if v.contains(pt)]==[f['properties']['ward_code']]
qa=h['properties']['qa']
ring=Polygon([(x,y) for y,x in qa['vertices_northing_easting']])
xy=Point(Transformer.from_crs(4326,qa['source_crs'],always_xy=True).transform(*pt.coords[0]))
assert ring.is_valid and ring.contains(xy) and abs(ring.area-qa['published_owner_area_m2'])<0.1
assert abs(ring.boundary.distance(xy)-60.78)<0.01
s.mkdir(exist_ok=True)
for path in (osm,meta):
    dest=s/path.name
    if not dest.exists(): dest.write_bytes(path.read_bytes())
    assert sha(dest)==sha(path)
report=dict(osm=sha(osm),meta=sha(meta),held=audit['internal_hold'],area=ring.area,edge=ring.boundary.distance(xy))
(s/'spatial.json').write_text(json.dumps(report,indent=2),'utf8')
print('Strict city and ward QA passed',ring.area,report['edge'])
