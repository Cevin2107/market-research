"""Independent OSM pilot audit. Python 3.11+ standard library, read-only inputs.
Run from repository root. Only snapshot-specific assertions are supported.
"""
import json, hashlib, re, math, unicodedata
from xml.etree import ElementTree as ET
from itertools import pairwise, combinations
from collections import Counter
from pathlib import Path

if not __debug__:
    raise RuntimeError('Run without -O')
stage = Path('data/staging/osm')
stage.mkdir(parents=True, exist_ok=True)
raw = Path('data/raw')
db = Path('data/processed')
load = lambda path: json.loads(path.read_bytes())
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
manifest = load(db / 'manifest.json')
sources = load(raw / 'snapshot-checksums.json')
def read_layer(key):
    info = manifest['layers'][key]
    path = db / info['file']
    assert sha(path) == info['sha256']
    fs = load(path)['features']
    result = {f['id']: f for f in fs}
    assert len(result) == len(fs) == info['count']
    return result

def in_ring(pt, ring):
    x,y = pt
    return sum((b>y)!=(d>y) and x < (c-a)*(y-b)/(d-b)+a
               for (a,b),(c,d) in pairwise(ring)) % 2

def contains(pt, polygons):
    return any(in_ring(pt,outer) and not any(in_ring(pt,hole) for hole in holes)
               for outer,*holes in polygons)

def box_contains(pt, box):
    x,y,X,Y = box
    return x <= pt[0] <= X and y <= pt[1] <= Y

def clip_segment(p,q,box):
    lo,hi = 0,1
    for i in [0,1]:
        d = q[i]-p[i]
        if not d:
            if not box[i] <= p[i] <= box[i+2]:
                return
            continue
        a,b = sorted((box[k]-p[i])/d for k in [i,i+2])
        lo,hi = max(lo,a),min(hi,b)
    if lo < hi and p != q:
        return [interpolate(p,q,t) for t in (lo,hi)]

def interpolate(p,q,t):
    return tuple(a+t*(b-a) for a,b in zip(p,q))

def signature(p,q):
    return tuple(sorted(tuple(round(v,10) for v in xy) for xy in (p,q)))

def intersects_positive(p,q,polygons,edges):
    # Split at every proper crossing; a single boundary touch is not coverage.
    if contains(p,polygons) or contains(q,polygons):
        return True
    cuts = {0,1}
    x,y = p
    u,v = q[0]-x,q[1]-y
    for (a,b),(c,d) in edges:
        m,n = c-a,d-b
        denom = u*n-v*m
        if denom:
            t = ((a-x)*n-(b-y)*m)/denom
            s = ((a-x)*v-(b-y)*u)/denom
            if 0 < t < 1 and 0 <= s <= 1:
                cuts.add(t)
    return any(contains(interpolate(p,q,(i+j)/2),polygons)
               for i,j in pairwise(sorted(cuts)) if j-i > 1e-10)

def surface(ring):
    # GEOS InteriorPointArea scanline for the simple OSM polygons in this sample.
    ys = sorted({p[1] for p in ring})
    mid = (min(ys)+max(ys))/2
    y = (max(v for v in ys if v<=mid)+min(v for v in ys if v>mid))/2
    xs = sorted(a+(c-a)*(y-b)/(d-b) for (a,b),(c,d) in pairwise(ring) if (b>y)!=(d>y))
    assert len(xs)%2 == 0 and ring[0] == ring[-1]
    l,r = max(zip(xs[::2], xs[1::2]), key=lambda pair:pair[1]-pair[0])
    return (l+r)/2,y

windows,osm,raw_stats = {},{},{}
for name,info in sources.items():
    if not name.endswith('.osm'):
        continue
    assert sha(raw/name) == info['snapshot_sha256']
    root = ET.parse(raw/name).getroot()
    box = [float(root.find('bounds').get(k)) for k in ('minlon','minlat','maxlon','maxlat')]
    assert box == list(map(float,info['url'].split('bbox=')[1].split(',')))
    windows[name] = box
    nodes = {e.get('id'):(float(e.get('lon')),float(e.get('lat'))) for e in root.findall('node')}
    counts = raw_stats[name] = Counter()
    for e in root:
        tags = {t.get('k'):t.get('v') for t in e.findall('tag')}
        if not tags:
            continue
        key = e.tag+'/'+e.get('id')
        assert key not in osm
        coords = nodes[e.get('id')] if e.tag=='node' else [nodes[n.get('ref')] for n in e.findall('nd')]
        osm[key] = name,tags,coords
        counts[e.tag] += 1
    assert counts['node']==info['retained_tagged_nodes'] and counts['way']==info['retained_ways']
assert list(windows.values()) == manifest['sample_bboxes']

wards,edges,coverage = {},{},{}
for code,f in read_layer('wards').items():
    geom = f['geometry']
    polygons = geom['coordinates']
    if geom['type']=='Polygon':
        polygons = [polygons]
    wards[code] = polygons
    edges[code] = [(p,q) for poly in polygons for ring in poly for p,q in pairwise(ring)]
    touched = [name for name,box in windows.items()
               if contains(interpolate(box[:2],box[2:],0.5),polygons)
               or any(clip_segment(p,q,box) for p,q in edges[code])]
    n = 0 if touched else None
    coverage[code] = dict(status='partial_bbox' if touched else 'outside_bbox', windows=touched,
                          roads=n,poi=n,alley_tag=n,alley_name_only=n,service_without_evidence=n)
candidates = {name:[code for code,row in coverage.items() if name in row['windows']] for name in windows}
roads = read_layer('roads')
evidence,road_codes = {},{}
totals = Counter()
for key,f in roads.items():
    name,tags,line = osm[key]
    props = f['properties']
    assert all(props[k]==tags.get(k) for k in ['name','service','highway','access'])
    g = f['geometry']
    paths = g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]
    segments = [(p,q) for path in paths for p,q in pairwise(path)]
    expected = [signature(*clipped) for p,q in pairwise(line) if (clipped:=clip_segment(p,q,windows[name]))]
    assert Counter(expected) == Counter(signature(p,q) for p,q in segments), key
    tagged = tags.get('service')=='alley'
    assert tagged == props['is_tagged_alley']
    named = bool(re.match(r'^\s*(ngõ|ngách|hẻm|kiệt|hẽm|alley)\b',
                          unicodedata.normalize('NFC',tags.get('name','')),re.I))
    kind = 'alley_tag' if tagged else 'alley_name_only' if named else (
        'service_without_evidence' if tags['highway']=='service' else 'other')
    if named and tagged:
        totals['named_and_tagged'] += 1
    totals[kind] += 1
    evidence[key] = kind
    codes = road_codes[key] = [c for c in candidates[name] if any(
        intersects_positive(p,q,wards[c],edges[c]) for p,q in segments)]
    for code in codes:
        coverage[code]['roads'] += 1
        if kind != 'other':
            coverage[code][kind] += 1
assert set(roads)=={key for key,(_,t,_) in osm.items() if 'highway' in t}

poi = read_layer('poi')
businesses = read_layer('businesses')
outside = {}
for key,(name,tags,coords) in osm.items():
    if key in roads:
        continue
    xy = coords if key.startswith('node/') else surface(coords)
    if key not in businesses and not box_contains(xy,windows[name]):
        assert key not in poi
        outside[key] = dict(source=name,point=xy)
        continue
    f = businesses.get(key) or poi[key]
    assert math.dist(xy,f['geometry']['coordinates']) < 1e-10, key
    code = f['properties']['ward_code']
    assert [c for c,polys in wards.items() if contains(xy,polys)] == [code], key
    if key in poi:
        assert f['properties']['category'] in [tags.get(k) for k in ('amenity','shop','tourism')]
        assert tags.get('name')==f['properties']['name']
        coverage[code]['poi'] += 1
assert len(roads)+len(poi)+len(businesses)+len(outside)==len(osm)
nested,duplicates,review = [],[],[]
for (k,a),(j,b) in combinations(poi.items(),2):
    p,q = a['geometry']['coordinates'],b['geometry']['coordinates']
    same = a['properties']['category']==b['properties']['category']
    overlaps = (k.startswith('way/') and in_ring(q,osm[k][2])) or (
        j.startswith('way/') and in_ring(p,osm[j][2]))
    if overlaps:
        nested.append([k,j])
    if same:
        d = math.hypot((p[0]-q[0])*math.cos(math.radians(p[1])),p[1]-q[1])*111195
        names = [' '.join(unicodedata.normalize('NFC',f['properties']['name'] or '').casefold().split()) for f in (a,b)]
        if overlaps or p==q or (d<=50 and names[0] and names[0]==names[1]):
            duplicates.append([k,j])
        elif d<10:
            review.append([k,j,round(d,2)])
assert not duplicates, duplicates

summary = dict(xml_tagged_counts=raw_stats, road_before=len(roads), road_after=len(roads),
               road_classification=totals, crossed_wards={k:v for k,v in road_codes.items() if len(v)>1},
               unmatched_roads=[k for k,v in road_codes.items() if not v],
               poi_before=len(poi)+len(outside), poi_after=len(poi), poi_outside_bbox=outside,
               poi_types=Counter(k.split('/')[0] for k in poi),
               nested_poi_pairs=nested, same_category_duplicates=duplicates,
               review_same_category_within_10m=review)
for fname,obj in [('coverage',coverage),('audit',summary),('ways',{k:dict(wards=road_codes[k],source=osm[k][0],classification=evidence[k]) for k in roads})]:
    (stage/(fname+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print({k:v for k,v in coverage.items() if v['windows']})
print(summary)
