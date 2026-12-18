import argparse,csv,hashlib,json,re
from pathlib import Path
from collections import Counter
from xml.etree import ElementTree as ET
from osgeo import ogr
p=argparse.ArgumentParser()
p.add_argument('--raw',type=Path,required=True)
p.add_argument('--population',type=Path,required=True)
p.add_argument('--osm',type=Path,nargs='+',required=True)
p.add_argument('--out',type=Path)
p.add_argument('--source-date',default='2026-12-18')
a=p.parse_args()
def load(name): return json.loads((a.raw/name).read_text(encoding='utf-8'))
def g(obj): return ogr.CreateGeometryFromJson(json.dumps(obj))
def f(id,geom,**props): return dict(type='Feature',id=id,geometry=geom,properties=props)
def fc(features): return dict(type='FeatureCollection',features=features)
def geom(ogrgeom): return json.loads(ogrgeom.ExportToJson())
city_src=[r for r in load('geovn-provinces.geojson')['features'] if r['properties']['code']=='31']
assert len(city_src)==1
city=g(city_src[0]['geometry'])
assert city.IsValid()
province=[f('31',city_src[0]['geometry'],province_code='31',name='Thành phố Hải Phòng',area_km2=3194.72)]
with a.population.open(encoding='utf-8-sig',newline='') as stream:
 rows=[r for r in csv.DictReader(stream) if r['ma_tinh']=='31']
d={r['ma_xa']:r for r in rows}
assert len(d)==len(rows)
w=load('geovn-wards.geojson')['features']
assert len(w)==len(d)==114 and set(d)=={r['properties']['code'] for r in w}
assert Counter(r['loai'] for r in d.values())=={'Xã':67,'Phường':45,'Đặc khu':2}
wards=[]; pops=[]; wg=[]
for r in sorted(w,key=lambda r:r['properties']['code']):
 code=r['properties']['code']
 row=d[code]
 shape=g(r['geometry'])
 assert re.fullmatch(r'\d{5}',code) and shape.IsValid() and row['quy_mo_dan_so']
 attrs=dict(ward_code=code,province_code='31',name=row['ten'],kind=row['loai'],area_km2=float(row['dien_tich_km2']))
 wards.append(f(code,r['geometry'],**attrs))
 pop=int(row['quy_mo_dan_so'])
 pops.append(f(code,r['geometry'],**attrs,population=pop,density_km2=round(pop/attrs['area_km2'],2),reference_year=2025,metric='quy_mo_dan_so_sap_xep'))
 wg.append((code,shape))
assert sum(r['properties']['population'] for r in pops)==4664124
ROAD=set('motorway trunk primary secondary tertiary unclassified residential living_street service track pedestrian footway path cycleway steps motorway_link trunk_link primary_link secondary_link tertiary_link'.split())
POI={'amenity':set('marketplace school hospital clinic pharmacy bank restaurant cafe'.split()),'shop':set('supermarket mall convenience'.split()),'tourism':set('hotel museum attraction'.split())}
BIZ={'node/14081298554':('Vietfracht Hải Phòng',None,None),'way/743224594':('Công ty Cổ phần ô tô xe máy Hồng Phát','94 Trần Phú','https://cdn.haiphong.gov.vn/gov-hpg/6326/tintuc/2025/2/ke-hoach-gtclqg-13-2-2025-_7_.signed638753801075371761.pdf#page=11'),'way/1448533864':('Công ty Cổ phần Đá mài Hải Dương',None,None)}
roads={}; pois={}; firms={}; masks=[]
for path in a.osm:
 root=ET.parse(path).getroot()
 b=root.find('bounds').attrib
 x,y,X,Y=[float(b[k]) for k in ('minlon','minlat','maxlon','maxlat')]
 mask=g(dict(type='Polygon',coordinates=[[(x,y),(X,y),(X,Y),(x,Y),(x,y)]]))
 masks.append([x,y,X,Y])
 nodes={e.get('id'):(float(e.get('lon')),float(e.get('lat')))for e in root.findall('node')}
 for e in list(root.findall('node'))+list(root.findall('way')):
  tags={t.get('k'):t.get('v')for t in e.findall('tag')}
  if not tags: continue
  uid=e.tag+'/'+e.get('id')
  category=next((tags[k] for k in POI if tags.get(k) in POI[k]),None)
  highway=tags.get('highway') if e.tag=='way' else None
  if highway not in ROAD and not category and uid not in BIZ:continue
  pts=[nodes.get(n.get('ref'))for n in e.findall('nd')]
  if highway in ROAD and len(pts)>1 and None not in pts:
   line=g(dict(type='LineString',coordinates=pts)).Intersection(mask).Intersection(city)
   if not line.IsEmpty() and line.GetGeometryName() in ('LINESTRING','MULTILINESTRING'):
    if uid in roads:line=line.Union(g(roads[uid]['geometry']))
    roads[uid]=f(uid,geom(line),name=tags.get('name'),highway=highway,service=tags.get('service'),access=tags.get('access'),is_tagged_alley=tags.get('service')=='alley',source='OpenStreetMap',coverage='sample',osm_url='https://www.openstreetmap.org/'+uid)
  if not category and uid not in BIZ:continue
  if e.tag=='node': pt=g(dict(type='Point',coordinates=nodes[e.get('id')]))
  elif len(pts)>=4 and None not in pts and pts[0]==pts[-1]:
   pg=g(dict(type='Polygon',coordinates=[pts]))
   if not pg.IsValid():continue
   pt=pg.PointOnSurface()
  else:continue
  if pt is None or pt.IsEmpty() or not(city.Intersects(pt) and (mask.Intersects(pt) or uid in BIZ)):continue
  matches=[code for code,shape in wg if shape.Intersects(pt)]
  attrs=dict(ward_code=matches[0] if len(matches)==1 else None,source='OpenStreetMap',coverage='sample',osm_url='https://www.openstreetmap.org/'+uid)
  if category:pois[uid]=f(uid,geom(pt),name=tags.get('name'),category=category,**attrs)
  if uid in BIZ:
   name,address,evidence=BIZ[uid]
   firms[uid]=f(uid,geom(pt),name=name,address=address,address_source_url=evidence,verification='address_corroborated' if evidence else 'candidate',coordinate_method='osm_node' if e.tag=='node' else 'osm_polygon_point_on_surface',**attrs)
files={'province':province,'wards':wards,'population':pops,'roads':list(roads.values()),'poi':list(pois.values()),'businesses':list(firms.values())}
for layer,features in files.items():
 assert len({r['id']for r in features})==len(features)
 assert all(g(r['geometry']).IsValid()for r in features)
 print(layer,len(features))
 if a.out:
  a.out.mkdir(parents=True,exist_ok=True)
  (a.out/(layer+'.geojson')).write_text(json.dumps(fc(features),ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
if a.out:
 statuses={key:dict(count=len(v),coverage='post_merger_snapshot' if key in {'province','wards','population'} else 'pilot')for key,v in files.items()}
 x,X,y,Y=city.GetEnvelope()
 cols=['ward_code','province_code','name','kind','area_km2','population','density_km2','reference_year','metric']
 with (a.out/'population.csv').open('w',encoding='utf-8-sig',newline='') as fh:
  writer=csv.DictWriter(fh,fieldnames=cols);writer.writeheader();writer.writerows(r['properties'] for r in pops)
 manifest=dict(version=1,province_code='31',crs='OGC:CRS84',bounds=[x,y,X,Y],admin_effective_date='2025-07-01',osm_snapshot_date=a.source_date,osm_attribution='© OpenStreetMap contributors',osm_license='https://opendatacommons.org/licenses/odbl/1-0/',sample_bboxes=masks,layers=statuses)
 for key,attrs in statuses.items():
  attrs['file']=key+'.geojson'
  attrs['sha256']=hashlib.sha256((a.out/attrs['file']).read_bytes()).hexdigest()
  attrs['source_ids']={'province':['ADMIN_GEOVN','LEGAL_202'],'wards':['ADMIN_GEOVN','LEGAL_1669','LEGAL_19'],'population':['ADMIN_GEOVN','POP_DCV','LEGAL_202'],'roads':['OSM_PILOT'],'poi':['OSM_PILOT'],'businesses':['OSM_PILOT','HP_HONG_PHAT']}[key]
 (a.out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

