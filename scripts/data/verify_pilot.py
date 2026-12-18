"""Offline audit for the checked-in pilot snapshot; do not use with alternate vintages."""
import csv
import hashlib
import itertools
import json
import math
import re
import sys
from collections import Counter
from pathlib import Path

from osgeo import ogr, osr

osr.UseExceptions()
DATA = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("data/processed")
expected = {"province": 1, "wards": 114, "population": 114, "roads": 1123, "poi": 163, "businesses": 3}
allowed = {
    "province": {"Polygon", "MultiPolygon"},
    "wards": {"Polygon", "MultiPolygon"},
    "population": {"Polygon", "MultiPolygon"},
    "roads": {"LineString", "MultiLineString"},
    "poi": {"Point"},
    "businesses": {"Point"},
}
manifest = json.loads((DATA / "manifest.json").read_text(encoding="utf-8"))
assert manifest["crs"] == "OGC:CRS84"
assert len(manifest["sample_bboxes"]) == 4
layers = {}
def ogr_shape(feature):
    return ogr.CreateGeometryFromJson(json.dumps(feature["geometry"]))
def coords(a):
    if len(a) == 2 and isinstance(a[0], (float, int)):
        yield a
    else:
        for child in a:
            yield from coords(child)
for layer, number in expected.items():
    info = manifest["layers"][layer]
    raw = (DATA / info["file"]).read_bytes()
    assert hashlib.sha256(raw).hexdigest() == info["sha256"], layer
    fc = json.loads(raw)
    fs = layers[layer] = fc["features"]
    assert fc["type"] == "FeatureCollection" and len(fs) == number == info["count"], layer
    assert len({f["id"] for f in fs}) == number, layer
    for f in fs:
        geom = f["geometry"]
        assert f["type"] == "Feature" and geom["type"] in allowed[layer], (layer, f["id"])
        assert all(106 <= x <= 108 and 20 <= y <= 22 for x, y in coords(geom["coordinates"])), (layer, f["id"])
        shape = ogr_shape(f)
        assert not shape.IsEmpty() and shape.IsValid(), (layer, f["id"])
    print(f"PASS {layer}: {number} features, unique IDs, valid geometry and SHA-256")

wards = {f["id"]: f for f in layers["wards"]}
pops = {f["id"]: f for f in layers["population"]}
assert all(isinstance(key, str) and re.fullmatch(r"\d{5}", key) for key in wards)
assert set(wards) == set(pops)
assert Counter(f["properties"]["kind"] for f in wards.values()) == {"Xã": 67, "Phường": 45, "Đặc khu": 2}
assert {"Đặc khu Cát Hải", "Đặc khu Bạch Long Vĩ"} == {f["properties"]["name"] for f in wards.values() if f["properties"]["kind"] == "Đặc khu"}
assert sum(f["properties"]["population"] for f in pops.values()) == 4_664_124
assert math.isclose(sum(f["properties"]["area_km2"] for f in wards.values()), 3194.73)
for key, f in pops.items():
    props = f["properties"]
    assert f["geometry"] == wards[key]["geometry"] and props["ward_code"] == key
    assert props["reference_year"] == 2025 and props["population"] > 0
    assert props["density_km2"] == round(props["population"] / props["area_km2"], 2)
with (DATA / "population.csv").open(newline="", encoding="utf-8-sig") as stream:
    rows = list(csv.DictReader(stream))
assert len(rows) == 114 and {r["ward_code"] for r in rows} == set(pops)
assert all(int(r["population"]) == pops[r["ward_code"]]["properties"]["population"] for r in rows)
print("PASS population: 114 matched codes; 4,664,124 (2025 reorganization snapshot)")
assert sum(f["properties"]["is_tagged_alley"] for f in layers["roads"]) == 65
ward_shapes = {code: ogr_shape(f) for code, f in wards.items()}
for key in ("poi", "businesses"):
    for f in layers[key]:
        code = f["properties"]["ward_code"]
        assert code in ward_shapes and ward_shapes[code].Intersects(ogr_shape(f)), (key, f["id"], code)
assert Counter(f["properties"]["verification"] for f in layers["businesses"]) == {"candidate":2,"address_corroborated":1}
print("PASS OSM pilot: 65 explicitly tagged alleys; 166 points spatially matched; 1 company address corroborated")

source = osr.SpatialReference()
target = osr.SpatialReference()
source.ImportFromEPSG(4326)
target.ImportFromEPSG(6933)
for crs in (source, target):
    crs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
tx = osr.CoordinateTransformation(source, target)
city = ogr_shape(layers["province"][0])
city.Transform(tx)
multi = ogr.Geometry(ogr.wkbMultiPolygon)
overlaps = []
for (lc, left), (rc, right) in itertools.combinations(ward_shapes.items(), 2):
    if left.Intersects(right) and left.Intersection(right).GetArea() > 1e-12:
        overlaps.append((lc, rc))
assert not overlaps, overlaps
for s in ward_shapes.values():
    s.Transform(tx)
    if s.GetGeometryName() == "MULTIPOLYGON":
        for poly in s:
            multi.AddGeometry(poly)
    else:
        multi.AddGeometry(s)
union = multi.UnionCascaded()
outside_wards = union.Difference(city).GetArea() / 1e6
missing_wards = city.Difference(union).GetArea() / 1e6
print("PASS ward-to-ward: no overlapping interiors within 1e-12 deg² tolerance")
print(f"WARNING standalone city polygon differs from ward union: {outside_wards:.2f} km² outside; {missing_wards:.2f} km² unmatched inside (EPSG:6933, not official area)")
print("PILOT ONLY: source coverage and positional accuracy remain separate release gates")
