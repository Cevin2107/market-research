"""Validate one Geofabrik Vietnam snapshot and stage ward shards. Never publish."""
import argparse
from collections import Counter, defaultdict
from datetime import date, datetime, timezone
from hashlib import md5, sha256
import json
from pathlib import Path
import re
import unicodedata
from urllib.request import Request, urlopen
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[2]
STAGE = ROOT / 'data/staging/geofabrik'
BASE = 'https://download.geofabrik.de/asia/vietnam/'
ROADS = set(('motorway trunk primary secondary tertiary unclassified residential living_street '
             'service track pedestrian footway path cycleway steps motorway_link trunk_link '
             'primary_link secondary_link tertiary_link').split())
POI = {'amenity': 'marketplace school hospital clinic pharmacy bank restaurant cafe'.split(),
       'shop': 'supermarket mall convenience'.split(), 'tourism': 'hotel museum attraction'.split()}
ALLEY = re.compile(r'^\s*(?:ngõ|ngách|hẻm|kiệt|hẽm|alley)\b', re.I)
FIRM = re.compile(r'\b(?:công\s+ty|cty|co\.,?\s*ltd|company)\b', re.I)


def require(ok, label):
    if not ok:
        raise ValueError(label)


def sha(path):
    with path.open('rb') as stream:
        import hashlib
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def dump(path, value):
    data = json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(',', ':')).encode()
    with path.open('xb') as stream:
        stream.write(data)
    return {'file': path.name, 'bytes': len(data), 'sha256': sha256(data).hexdigest()}


def fetch(path, limit):
    # Only newly completed transfers acquire the requested filename.
    tmp = path.with_suffix(path.suffix + '.' + uuid4().hex + '.part')
    req = Request(BASE + path.name, headers={'User-Agent': 'HaiPhongAtlas-local/1.0'})
    with urlopen(req, timeout=90) as src, tmp.open('xb') as dst:
        require(src.status == 200 and src.url.startswith('https://download.geofabrik.de/'), src.url)
        while chunk := src.read(1024 * 1024):
            require(dst.tell() + len(chunk) <= limit, 'Oversized response')
            dst.write(chunk)
        require(dst.tell() > 0 and int(src.headers.get('Content-Length', dst.tell())) == dst.tell(),
                'Truncated response')
    tmp.rename(path)


def verify(path, checksum, expected_sha=None):
    require(checksum.stat().st_size < 1024, 'Invalid checksum size')
    digest, *name = checksum.read_text('ascii').strip().split()
    require(re.fullmatch('[a-fA-F0-9]{32}', digest) and
            (not name or name == [path.name] or name == ['*' + path.name]), 'Invalid MD5 file')
    m, s = md5(usedforsecurity=False), sha256()
    with path.open('rb') as stream:
        require(b'OSMHeader' in stream.read(128), 'Not an OSM PBF')
        stream.seek(0)
        while chunk := stream.read(1024 * 1024):
            m.update(chunk)
            s.update(chunk)
    require(m.hexdigest() == digest.lower(), 'MD5 mismatch')
    require(not expected_sha or s.hexdigest() == expected_sha.lower(), 'SHA-256 mismatch')
    return dict(url=BASE + path.name, md5_url=BASE + checksum.name, md5=m.hexdigest(),
                sha256=s.hexdigest(), bytes=path.stat().st_size, md5_file_sha256=sha(checksum))


def alley(tags):
    named = bool(ALLEY.search(unicodedata.normalize('NFC', tags.get('name') or '')))
    tagged = tags.get('service') == 'alley'
    return {'is_tagged_alley': tagged, 'is_named_alley': named, 'is_alley': named or tagged}


def road_summary(props):
    result = dict(alley_tag=0, alley_name_only=0, service_without_evidence=0)
    for p in props:
        if p['is_tagged_alley']:
            result['alley_tag'] += 1
        elif p['is_named_alley']:
            result['alley_name_only'] += 1
        elif p['highway'] == 'service':
            result['service_without_evidence'] += 1
    return result


def category(tags):
    return next((tags[k] for k, vals in POI.items() if tags.get(k) in vals), None)


def business(tags):
    return bool(tags.get('name') and (tags.get('industrial') or tags.get('landuse') == 'industrial'
                or tags.get('man_made') == 'works' or tags.get('office') == 'company'
                or FIRM.search(tags.get('name'))))


def feature(uid, geom, **props):
    return dict(type='Feature', id=uid, geometry=geom.__geo_interface__,
                properties=dict(source='OpenStreetMap', osm_url='https://www.openstreetmap.org/' + uid,
                                coverage='osm_extract', **props))


def linear(geom):
    if geom.geom_type == 'LineString':
        if geom.length > 0:
            yield geom
    elif geom.geom_type in ('GeometryCollection', 'MultiLineString'):
        for item in geom.geoms:
            yield from linear(item)


def process(path, meta, out):
    import osmium
    import shapely as sh
    source = ROOT / 'data/processed/wards.geojson'
    contract = json.loads((source.parent / 'manifest.json').read_bytes())
    require(sha(source) == contract['layers']['wards']['sha256'], 'Stale ward layer')
    wards = {f['id']: sh.geometry.shape(f['geometry']) for f in json.loads(source.read_bytes())['features']}
    require(len(wards) == 114 == len(json.loads(source.read_bytes())['features'])
            and {'11914', '11948'} <= wards.keys() and all(
        re.fullmatch(r'\d{5}', k) and g.is_valid and not g.is_empty for k, g in wards.items()), 'Ward scope')
    codes = list(wards)
    tree = sh.STRtree(list(wards.values()))
    mask = sh.union_all(list(wards.values()))
    footprint = path.parent / 'vietnam.geojson'
    if footprint.exists():
        outer = sh.geometry.shape(json.loads(footprint.read_bytes()))
        require(outer.is_valid and outer.covers(mask), 'Geofabrik footprint does not cover all 114 wards')
        meta['country_footprint'] = dict(url=BASE + footprint.name, sha256=sha(footprint),
            covers_ward_union=True, note='Published extract outline, not feature completeness.')
    sh.prepare(mask)
    xmin, ymin, xmax, ymax = mask.bounds
    stats, rejects, areas, poi, roads = Counter(), [], {}, {}, defaultdict(list)
    road_ids, area_members, firms = {}, {}, {}
    keys = [*POI, 'name']
    reader = (osmium.FileProcessor(str(path)).with_locations()
              .with_areas(osmium.filter.KeyFilter(*keys))
              .with_filter(osmium.filter.KeyFilter('highway', *keys)))
    meta['replication_timestamp'] = reader.header.get('osmosis_replication_timestamp') or None
    if meta['replication_timestamp']:
        delta = date.fromisoformat(meta['filename_date']) - datetime.fromisoformat(meta['replication_timestamp']).date()
        require(abs(delta.days) <= 2, 'Date mismatch between replication header and filename')
    factory = osmium.geom.WKBFactory()
    for item in reader:
        typ = item.type_str()
        if typ not in ('n', 'w', 'a', 'r') or not item.tags:
            continue
        tags = item.tags
        cat = category(tags)
        road = typ == 'w' and tags.get('highway') in ROADS and tags.get('area') != 'yes'
        firm = typ in ('a', 'n') and business(tags)
        if not road and not cat and not firm:
            continue
        if typ == 'r':
            if tags.get('type') == 'multipolygon':
                area_members['relation/' + str(item.id)] = {
                    'way/' + str(m.ref) for m in item.members if m.type == 'w' and m.role != 'inner'}
            continue
        name = tags.get('name')
        if road:
            stats['road_candidates_vn'] += 1
            uid = 'way/' + str(item.id)
            try:
                xy = [(n.lon, n.lat) for n in item.nodes]
            except osmium.InvalidLocationError:
                valid = [(n.lon, n.lat) for n in item.nodes if n.location.valid()]
                nearby = any(xmin <= x <= xmax and ymin <= y <= ymax for x, y in valid)
                rejects.append([uid, 'missing_reference_near_mask' if nearby else 'missing_reference_vn',
                                len(item.nodes) - len(valid)])
                continue
            if len(xy) < 2:
                rejects.append([uid, 'too_few_nodes_vn'])
                continue
            if (max(p[0] for p in xy) >= xmin and min(p[0] for p in xy) <= xmax and
                    max(p[1] for p in xy) >= ymin and min(p[1] for p in xy) <= ymax):
                line = sh.LineString(xy)
                if not line.is_valid:
                    rejects.append([uid, 'invalid_road_bbox'])
                    continue
                if mask.intersects(line):
                    require(uid not in road_ids, 'Duplicate ' + uid)
                    for idx in tree.query(line, predicate='intersects'):
                        code = codes[idx]
                        parts = list(linear(line.intersection(wards[code])))
                        if not parts:
                            continue
                        piece = parts[0] if len(parts) == 1 else sh.MultiLineString(parts)
                        require(piece.is_valid and not piece.is_empty, uid)
                        f = feature(uid, piece, ward_code=code, name=name,
                            highway=tags.get('highway'), access=tags.get('access'),
                            service=tags.get('service'), **alley(tags))
                        road_ids[uid] = f['properties']
                        roads[code].append(f)
        if (not cat and not firm) or typ == 'w':
            continue
        if cat:
            stats['poi_candidates_vn'] += 1
        if typ == 'n':
            if not (xmin <= item.location.lon <= xmax and ymin <= item.location.lat <= ymax):
                continue
            geom = sh.Point(item.location.lon, item.location.lat)
            uid = 'node/' + str(item.id)
        else:
            uid = ('way/' if item.from_way() else 'relation/') + str(item.orig_id())
            geom = sh.from_wkb(factory.create_multipolygon(item))
        if not mask.intersects(geom):
            continue
        if not geom.is_valid or geom.is_empty:
            rejects.append([uid, 'invalid_poi_geometry'])
            continue
        pt = geom.representative_point()
        matches = tree.query(pt, predicate='intersects')
        if len(matches) != 1:
            rejects.append([uid, 'ambiguous_ward_or_representative_outside'])
            continue
        code = codes[matches[0]]
        if firm:
            firms[uid] = dict(id=uid, name=name, point=[pt.x, pt.y], ward_code=code)
        if not cat:
            continue
        require(uid not in poi, 'Duplicate ' + uid)
        if typ == 'a':
            areas[uid] = geom
        poi[uid] = (pt, feature(uid, pt, name=name, category=cat, ward_code=code,
                               coordinate_method='osm_node' if typ == 'n' else 'osm_polygon_point_on_surface'))

    # Prefer the parent area over a matching member, or a matching node within it.
    area_ids = list(areas)
    area_tree = sh.STRtree(list(areas.values()))
    kept = defaultdict(list)
    def norm(uid):
        return ' '.join((poi[uid][1]['properties']['name'] or '').casefold().split())
    for uid, (pt, f) in poi.items():
        props = f['properties']
        for index in area_tree.query(pt, predicate='intersects'):
            parent = area_ids[index]
            if uid == parent or props['category'] != poi[parent][1]['properties']['category']:
                continue
            if uid.startswith('node/') or uid in area_members.get(parent, set()):
                if norm(uid) and norm(parent) and norm(uid) != norm(parent):
                    continue
                rejects.append([uid, 'area_duplicate' if norm(uid) == norm(parent) and norm(uid)
                                else 'possible_duplicate_review', parent])
                break
        else:
            kept[props['ward_code']].append(f)
    stats.update(roads_unique=len(road_ids), road_pieces=sum(map(len, roads.values())),
                 poi_before_dedup=len(poi), poi_output=sum(map(len, kept.values())))
    require(road_ids and stats['poi_output'], 'Empty extraction')
    totals = dict(stats, **road_summary(road_ids.values()),
        poi_by_category=dict(Counter(f['properties']['category'] for rows in kept.values() for f in rows)),
        exclusions_by_reason=dict(Counter(row[1] for row in rejects)))
    coverage = {}
    for code in codes:
        entry = coverage[code] = {'status': 'queried_in_country_extract'}
        buffered = wards[code].buffer(1e-9)
        sh.prepare(buffered)
        for layer, features in [('roads', roads[code]), ('poi', kept[code])]:
            require(len({f['id'] for f in features}) == len(features), code)
            files = []
            for start in range(0, len(features), 1000):
                group = features[start:start + 1000]
                file = out / f'{code}-{layer}-{start // 1000}.geojson'
                info = dump(file, dict(type='FeatureCollection', features=group))
                require(sha(file) == info['sha256'], file)
                for f in json.loads(file.read_bytes())['features']:
                    g = sh.geometry.shape(f['geometry'])
                    require(f['properties']['ward_code'] == code and g.is_valid and
                            not g.is_empty and buffered.covers(g), f['id'])
                files.append(info)
            entry[layer] = dict(count=len(features), shards=files)
        entry['roads'].update(road_summary(f['properties'] for f in roads[code]))
        entry['poi']['by_category'] = dict(Counter(f['properties']['category'] for f in kept[code]))
    dump(out / 'business-candidates.json', list(firms.values()))
    dump(out / 'manifest.json', dict(version='geofabrik-stage-1', state='review_required',
         crs='OGC:CRS84', extracted_utc=datetime.now(timezone.utc).isoformat(), source=meta,
         attribution='© OpenStreetMap contributors', license='https://opendatacommons.org/licenses/odbl/1-0/',
         mask='union of 114 wards, 2025-07-01', mask_source_sha256=sha(source), counts=totals,
         exclusions=dump(out / 'review.json', rejects), coverage=coverage, poi_tags=POI,
         highway=sorted(ROADS), alley_name=ALLEY.pattern, alley_tag='service=alley'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('date', type=date.fromisoformat)
    parser.add_argument('--offline', action='store_true')
    parser.add_argument('--verify-only', action='store_true')
    parser.add_argument('--sha256')
    args = parser.parse_args()
    require(2014 <= args.date.year <= 2099 and args.date <= date.today(), 'Invalid date')
    cache = STAGE / args.date.isoformat()
    cache.mkdir(parents=True, exist_ok=True)
    path = cache / f'vietnam-{args.date:%y%m%d}.osm.pbf'
    check = path.with_suffix('.pbf.md5')
    out = cache / ('run-' + uuid4().hex[:10])
    out.mkdir()
    print(out)
    try:
        if not args.offline:
            for file, limit in [(check, 1024), (path, 2_000_000_000)]:
                if not file.exists():
                    fetch(file, limit)
        meta = verify(path, check, args.sha256)
        meta['filename_date'] = args.date.isoformat()
        meta['verified_utc'] = datetime.now(timezone.utc).isoformat()
        dump(out / 'verified.json', meta)
        if not args.verify_only:
            process(path, meta, out)
    except Exception as e:
        dump(out / 'failure.json', dict(url=BASE + path.name, md5_url=BASE + check.name,
             utc=datetime.now(timezone.utc).isoformat(), error=type(e).__name__, reason=str(e),
             bytes_cached=path.stat().st_size if path.exists() else 0))
        raise SystemExit(str(e)) from e


if __name__ == '__main__':
    main()
