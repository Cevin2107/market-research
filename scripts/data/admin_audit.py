"""Read-only audit of Hải Phòng 2025. Run from project root, Python 3.11+, no dependencies."""
import csv
import hashlib
import json
import math
import re
from collections import Counter, defaultdict
from decimal import Decimal
from itertools import combinations, pairwise
from pathlib import Path

if not __debug__:
    raise RuntimeError("Run without -O: audit assertions required")

RAW, DATA, OUT = map(Path, ('data/raw', 'data/processed', 'data/staging/admin'))
ORIGINAL = Path('HaiPhong_114_2025.csv')
DBND_HASH = '6d748dfbd24ea470cb7739cbc7e4e3af7fba3dd4211a64f6dc1763578cdaa3eb'
QD19_HASH = 'c21e88d02d309c2c74f8ff990f15313be7932e79cb25ccc7f856ef86f1b5bbca'
# Published local corroboration for the seven numeric discrepancies. Kiến Thụy is an April proposal.
SUPPORT = {
    'Xã Thanh Miện': (45388, 33.47, 'https://thanhmien.haiphong.gov.vn/tin-tuc-su-kien/gioi-thieu-chung-ve-xa-thanh-mien-thanh-pho-hai-phong-766904'),
    'Phường Lê Thanh Nghị': (81500, 8.04, 'https://cdn.haiphong.gov.vn/gov-hpg/6827/tintuc/2025/12/2.-quyet-dinh-phe-duyet-nhiem-vu-va-du-toan-tru-so.signed639004619435274509.pdf#page=2'),
    'Xã Kiến Thụy': (38020, 20.18, 'https://cdn.haiphong.gov.vn/gov-hpg/6076/tintuc/2025/4/2.-nq-cua-hdndtp-sap-xep-dvhc-cap-xa.signed638815327211102225.pdf#page=4'),
    'Xã Hà Đông': (33499, 33.15, 'https://cdn.haiphong.gov.vn/gov-hpg/6800/tintuc/2025/12/bao-cao-cong-tac-phong-chong-tham-nhung-nam-2025-nhiem-vu-2026-xa-ha-dong.signed639010828615623553.pdf#page=1'),
    'Xã Đại Sơn': (30616, 22.99, 'https://cdn.haiphong.gov.vn/gov-hpg/6792/steeringdocument/2025/8/bao-cao-tong-ket-phong-trao-thi-dua-2020-2025_hn-dhtt.signed638920714669648545.pdf#page=1'),
    'Xã Hải Hưng': (27314, 24.85, 'https://haihung.haiphong.gov.vn/trang-chu-66859/dai-hoi-dang-bo-xa-hai-hung-lan-thu-i-nhiem-ky-2025-2030-xay-dung-xa-hai-hung-tro-thanh-dia-phuo-773368'),
    'Xã Cẩm Giang': (34523, 26.64, 'https://cdn.haiphong.gov.vn/gov-hpg/6784/steeringdocument/2025/10/55638955118105558364.pdf#page=1'),
}


def fingerprint(rows):
    return hashlib.sha256(json.dumps(rows, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def table(path):
    with path.open(encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def geo(path):
    return json.loads(path.read_text(encoding='utf8'))['features']


def indexed(rows, key):
    out = {key(row): row for row in rows}
    assert len(out) == len(rows) == 114 and all(re.fullmatch('[0-9]{5}', k) for k in out)
    return out


def project(lon, lat):
    # WGS84 ellipsoidal cylindrical equal area (EPSG:6933), km, local x origin.
    assert 106 <= lon <= 108 and 20 <= lat <= 22
    a, f = 6378.137, 1 / 298.257223563
    e = math.sqrt(f * (2 - f))
    k = math.cos(math.pi / 6) / math.sqrt(1 - (e / 2)**2)
    s = math.sin(math.radians(lat))
    q = (1 - e*e) * (s / (1 - (e*s)**2) + math.atanh(e*s) / e)
    return a * k * math.radians(lon - 106), a * q / (2 * k)


def det(x, y, u, v):
    return x*v - y*u


def overlay(features):
    """Partition projected polygons at every vertex and edge crossing.

    In each open x slab the order of nonvertical edges is constant. Each
    strip has linear height so its midpoint height integrates exactly.
    Track rings separately to detect hole and component violations.
    """
    edges, cuts = [], set()
    signed_area = Counter()
    rings = 0
    for code, geom in features.items():
        assert geom['type'] in ('Polygon', 'MultiPolygon')
        polygons = [geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates']
        assert polygons
        for part, polygon in enumerate(polygons):
            assert polygon
            for hole, ring in enumerate(polygon):
                rings += 1
                pts = [project(*xy) for xy in ring]
                assert len(pts) >= 4 and pts[0] == pts[-1] and len(set(pts)) == len(pts)-1
                area = abs(math.fsum(det(*a, *b) for a, b in pairwise(pts))) / 2
                assert area > 0
                signed_area[code] += -area if hole else area
                for a, b in pairwise(pts):
                    a, b = sorted([a, b])
                    edges.append((a, b, (code, part, hole)))
                    cuts.update([a[0], b[0]])

    active = []
    starts, ends = defaultdict(list), defaultdict(list)
    for edge in sorted(edges):
        (x,y), (X,Y), key = edge
        active = [e for e in active if e[1][0] >= x]
        for (u,v), (U,V), other in active:
            if min(v,V) > max(y,Y) or max(v,V) < min(y,Y):
                continue
            if {(x,y),(X,Y)} & {(u,v),(U,V)}:
                continue  # shared endpoint already partitioned
            den = det(X-x,Y-y,U-u,V-v)
            if den == 0:
                continue
            t = det(u-x,v-y,U-u,V-v) / den
            s = det(u-x,v-y,X-x,Y-y) / den
            if 0 < t < 1 and 0 < s < 1:
                assert key != other, ('ring crossing', key)
                cuts.add(x + t * (X - x))
        active.append(edge)
        if X > x:
            starts[x].append(edge)
            ends[X].append(edge)
    lines = set()
    area, outside, overlaps = Counter(), Counter(), Counter()
    missing = union = 0.
    for left, right in pairwise(sorted(cuts)):
        lines.difference_update(ends[left])
        lines.update(starts[left])
        mid = (left + right) / 2
        hits = sorted((y + (Y-y)*(mid-x)/(X-x), key) for (x,y), (X,Y), key in lines)
        inside = set()
        prev = None
        for y, key in hits:
            if inside and y > prev:
                strip = (y-prev)*(right-left)
                filled = {(c,p) for c,p,h in inside if h == 0}
                for c,p,h in inside:
                    if h:
                        assert (c,p) in filled, ('invalid hole', key)
                        filled.remove((c,p))
                codes = {c for c,p in filled}
                assert len(filled) == len(codes), ('overlapping components', filled)
                for c in codes:
                    area[c] += strip
                wards = codes - {'31'}
                if wards:
                    union += strip
                    if '31' not in codes:
                        for c in wards:
                            outside[c] += strip
                    for pair in combinations(sorted(wards), 2):
                        overlaps[pair] += strip
                elif '31' in codes:
                    missing += strip
            inside.symmetric_difference_update([key])
            prev = y
        assert not inside
    for code in features:
        assert area[code] > 0 and abs(area[code] - signed_area[code]) < 1e-6, code
    assert not any(a > 1e-8 for a in overlaps.values()), overlaps
    assert abs(area['31'] - missing - union + sum(outside.values())) < 1e-6
    return dict(projection='EPSG:6933', method='linear edge sweep; checked against shoelace area',
                rings=rings, edges=len(edges), province_km2=round(area['31'], 6),
                ward_union_km2=round(union, 6), overlap_pairs_gt_1e_8_km2=0,
                wards_minus_province_km2=round(sum(outside.values()), 6),
                province_minus_wards_km2=round(missing, 6)), outside


def audit():
    inputs = [ORIGINAL, RAW/'geovn-provinces.geojson', RAW/'geovn-wards.geojson',
              RAW/'population-haiphong-source.csv', DATA/'province.geojson',
              DATA/'wards.geojson', DATA/'population.geojson', DATA/'population.csv']
    hashes = {p.as_posix(): sha(p) for p in inputs}
    assert sha(ORIGINAL) == '3591400bc30bfe98bcaece790f860fd62074f561caa23ee25edb77fa4d60707a'
    original = table(ORIGINAL)
    assert fingerprint([[r['stt_nguon'], r['ten_nguon'], format(Decimal(r['dien_tich_km2']), '.2f'),
                         r['dan_so_goc']] for r in original]) == DBND_HASH
    source = indexed(table(inputs[3]), lambda r: r['ma_xa'])
    assert fingerprint([[k,source[k]['ten']] for k in sorted(source)]) == QD19_HASH
    raw = indexed(geo(inputs[2]), lambda f: f['properties']['code'])
    wards = indexed(geo(inputs[5]), lambda f: f['id'])
    pops = indexed(geo(inputs[6]), lambda f: f['id'])
    export = indexed(table(inputs[7]), lambda r:r['ward_code'])
    assert source.keys() == raw.keys() == wards.keys() == pops.keys() == export.keys()
    city, = geo(inputs[4])
    src_city, = geo(inputs[1])
    assert city['id'] == src_city['properties']['code'] == '31'
    assert city['geometry'] == src_city['geometry']
    assert city['properties']['area_km2'] == 3194.72
    topology, outside = overlay({'31':city['geometry'], **{k:w['geometry'] for k,w in wards.items()}})
    # DBND has no codes. Make a comparison-only crosswalk. Never overwrite either source.
    names = {v['ten'].removeprefix(v['loai'] + ' '): k for k,v in source.items()}
    assert len(names) == 114
    review, stats = [], Counter()
    for r in original:
        label = r['ten_nguon'].removeprefix('Đặc khu ')
        alias = label == 'Phạm Sư Mệnh' and r['stt_nguon'] == '74'
        k = '10726' if alias else names[label]
        row, p, w, geom = source[k], pops[k]['properties'], wards[k]['properties'], raw[k]['properties']
        assert w['ward_code'] == p['ward_code'] == k
        assert geom['provinceCode'] == p['province_code'] == w['province_code'] == row['ma_tinh'] == '31'
        assert pops[k]['geometry'] == wards[k]['geometry'] == raw[k]['geometry']
        assert row['ten'] == w['name'] == p['name'] == export[k]['name']
        assert row['loai'] == w['kind'] == p['kind']
        assert row['quy_mo_dan_so'] == str(p['population']) == export[k]['population']
        assert p['reference_year'] == 2025 and p['population'] > 0
        assert float(row['dien_tich_km2']) == geom['areaKm2'] == w['area_km2'] == p['area_km2'] > 0
        assert round(p['population']/p['area_km2'], 2) == p['density_km2']
        flags = []
        if alias:
            flags.append('name_alias_review')
        if not r['dan_so']:
            flags.append('missing_population')
        elif r['dan_so'] != row['quy_mo_dan_so']:
            flags.append('population_difference')
        if Decimal(r['dien_tich_km2']) != Decimal(row['dien_tich_km2']):
            flags.append('area_difference')
        stats.update(flags)
        if any(f != 'name_alias_review' for f in flags):
            pop_ref, area_ref, _ = SUPPORT[p['name']]
            assert (p['population'], p['area_km2']) == (pop_ref, area_ref)
        review.append(dict(ward_code=k, name=p['name'], dbnd_row=r['stt_nguon'],
                           local_support_url=SUPPORT[p['name']][2] if p['name'] in SUPPORT else None,
                           comparison=flags, geo_name_variant=geom['fullName'] if geom['fullName']!=p['name'] else None,
                           dbnd_name=r['ten_nguon'] if alias else None,
                           dbnd_population=int(r['dan_so']) if r['dan_so'] else None,
                           app_population=p['population'], dbnd_area_km2=float(r['dien_tich_km2']),
                           app_area_km2=p['area_km2'], shape_outside_province_km2=round(outside[k], 8)))
    assert len({r['ward_code'] for r in review}) == len(review) == 114
    count = Counter(r['loai'] for r in source.values())
    assert count == {'Xã':67,'Phường':45,'Đặc khu':2}
    total = sum(r['app_population'] for r in review)
    area = sum(Decimal(r['dien_tich_km2']) for r in source.values())
    assert total == 4664124 and area == Decimal('3194.73')
    out = dict(reference_year=2025, checked='2026-12-18', input_sha256=hashes, topology=topology,
               web_checks=[
                   dict(url=original[0]['nguon'], rows=114, sha256=DBND_HASH,
                        fields='STT, tên, diện tích (2 chữ số thập phân), dân số gốc. JSON UTF-8 mảng chuỗi dạng gọn, thứ tự STT.'),
                   dict(url='https://thuvienphapluat.vn/van-ban/Bo-may-hanh-chinh/Quyet-dinh-19-2025-QD-TTg-Bang-danh-muc-va-ma-so-cac-don-vi-hanh-chinh-Viet-Nam-663707.aspx?tab=1',
                        rows=114, sha256=QD19_HASH,
                        fields='Phụ lục II mục 31. JSON UTF-8 mảng cặp chuỗi [mã, tên gồm loại], dạng gọn, tăng theo mã.')],
               by_kind=count, app_population=total, app_area_sum_km2=float(area), published_area_km2=3194.72,
               dbnd_comparison=stats, rows_flagged=sum(bool(r['comparison']) for r in review),
               geo_names_different=sum(bool(r['geo_name_variant']) for r in review),
               notes=['Local comparison only. DBND lacks codes. Name crosswalk is not used to write app data.',
                      'DBND row 74 paired provisionally with 10726 per 1669/NQ-UBTVQH15, article 1(44).',
                      'GeoVN snapshot built 2026-07-20. Names and codes checked for 2025, geometry date not certified.',
                      'Seven numeric discrepancies corroborated by local publications. Kiến Thụy is an April 2025 proposal.',
                      'No population or geometry edits. Local support URLs do not certify legal boundaries.'],
               rows=sorted(review, key=lambda r:r['ward_code']))
    assert hashes == {p.as_posix():sha(p) for p in inputs}
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/'audit.json').write_bytes((json.dumps(out,ensure_ascii=False,indent=2)+'\n').encode())
    print(json.dumps({k:v for k,v in out.items() if k not in ('rows','web_checks','input_sha256','notes')}))


if __name__ == '__main__':
    audit()
