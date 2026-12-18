"""Independent check against PROJ and GEOS of 3 western site interiors."""
import sys, re, ast, json, math
from pathlib import Path
root=Path('data/staging/business')
sys.path.insert(0,str((root/'qa-tools').resolve()))
import pyproj
from shapely.geometry import Polygon, Point
src=Path('scripts/data/business-screen.mjs').read_text(encoding='utf-8')
rings={k:ast.literal_eval(v)for k,v in re.findall(r"^ \['([^']+)'.*?,(\[\[.+?\]\])\],?$",src,re.M)}
assert len(rings)==4
t=pyproj.Transformer.from_crs('+proj=tmerc +lat_0=0 +lon_0=105.5 +k=0.9999 +x_0=500000 +y_0=0 +ellps=WGS84 +towgs84=-191.90441429,-39.30318279,-111.45032835,-0.00928836,0.01975479,-0.00427372,0.252906278 +units=m +no_defs +type=crs',4326,always_xy=True)
alt=pyproj.Transformer.from_crs(9209,4326,always_xy=True)
result={}
for f in json.loads((root/'screened.geojson').read_bytes())['features']:
 k=f['id'].split('/')[1]
 if k not in rings: continue
 poly=Polygon([(e,n) for n,e in rings[k]])
 assert poly.is_valid
 assert abs(poly.area-f['properties']['calculated_area_m2'])<0.1
 xy=f['geometry']['coordinates']

 coords=[t.transform(y,x) for x,y in rings[k]]
 assert Polygon(coords).contains(Point(xy))
 ref=t.transform(*[sum(axis)/len(rings[k])for axis in reversed(list(zip(*rings[k])))])
 dist=pyproj.Geod(ellps='WGS84').inv(*xy,*ref)[2]
 alt_ref=alt.transform(*[sum(axis)/len(rings[k])for axis in reversed(list(zip(*rings[k])))])
 alt_dist=pyproj.Geod(ellps='WGS84').inv(*xy,*alt_ref)[2]
 result[k]={'point_inside':True,'default_proj_delta_m':alt_dist,'projection_delta_m':dist,'reference':ref}
 print(k,ref,dist)
assert len(result)==3 and all(r['projection_delta_m']<0.1 for r in result.values())
(root/'projection-check.json').write_text(json.dumps(dict(version=pyproj.__version__,transform=t.get_last_used_operation().definition,default=alt.get_last_used_operation().definition,results=result),indent=2)+'\n')

