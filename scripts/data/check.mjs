// Offline checks for the bundled v1 pilot. GEOS topology checks remain in verify_pilot.py.
import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const areas = ['Polygon', 'MultiPolygon'];
const contract = {
  province: [1, areas, ['ADMIN_GEOVN', 'LEGAL_202']],
  wards: [114, areas, ['ADMIN_GEOVN', 'LEGAL_1669', 'LEGAL_19']],
  population: [114, areas, ['ADMIN_GEOVN', 'POP_DCV', 'LEGAL_202']],
  roads: [1123, ['LineString', 'MultiLineString'], ['OSM_PILOT']],
  poi: [163, ['Point'], ['OSM_PILOT']],
  businesses: [3, ['Point'], ['OSM_PILOT', 'HP_HONG_PHAT']],
};
const osmFiles = ['osm-an-phong.osm', 'osm-dong.osm', 'osm-tay.osm', 'osm-tu-minh.osm'];
const rawFiles = ['geovn-provinces.geojson', 'geovn-wards.geojson', 'population-haiphong-source.csv', ...osmFiles];

function point(p, label) {
  assert(Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
    && p[0] >= 106 && p[0] <= 108 && p[1] >= 20 && p[1] <= 22, `${label} [lng,lat]`);
}

function parts(list, label) {
  assert(Array.isArray(list) && list.length, `${label} rỗng`);
  return list;
}

function polygons({ type, coordinates }) {
  return type === 'Polygon' ? [coordinates] : coordinates;
}

function geometry(g, types, label) {
  assert(types.includes(g?.type) && !('crs' in g), `${label} sai kiểu hình học`);
  if (g.type === 'Point') return point(g.coordinates, label);
  const area = areas.includes(g.type);
  const paths = area
    ? parts(polygons(g), label).flatMap(polygon => parts(polygon, label))
    : g.type === 'LineString' ? [g.coordinates] : parts(g.coordinates, label);
  for (const path of paths) {
    assert(Array.isArray(path) && path.length >= (area ? 4 : 2), `${label} thiếu đỉnh`);
    for (const xy of path) point(xy, label);
    const [x, y] = path[0];
    assert(path.some(([a, b]) => a !== x || b !== y), `${label} trùng mọi đỉnh`);
    if (area) {
      assert.deepEqual(path.at(-1), path[0], `${label} vòng chưa đóng`);
      let twiceArea = 0;
      for (let i = 1; i < path.length; i++) {
        const [a, b] = path[i - 1], [c, d] = path[i];
        twiceArea += (a - x) * (d - y) - (b - y) * (c - x);
      }
      assert(twiceArea !== 0, `${label} diện tích vòng bằng 0`);
    }
  }
}

// Ray casting with explicit boundary handling, like Intersects(point) in the ETL.
function ringPosition([x, y], ring) {
  let inside = false;
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = ring[i - 1], [c, d] = ring[i];
    const cross = (c - a) * (y - b) - (d - b) * (x - a);
    if (cross === 0 && x >= Math.min(a, c) && x <= Math.max(a, c)
      && y >= Math.min(b, d) && y <= Math.max(b, d)) return 0;
    if ((b > y) !== (d > y) && (cross > 0) === (d > b)) inside = !inside;
  }
  return inside ? 1 : -1;
}

export function intersects(p, g) {
  return polygons(g).some(([outer, ...holes]) =>
    ringPosition(p, outer) >= 0 && holes.every(hole => ringPosition(p, hole) !== 1));
}

function index(rows, key, label) {
  const map = new Map(rows.map(row => [key(row), row]));
  assert(map.size === rows.length, `${label} trùng mã`);
  return map;
}

// Both pilot CSVs use a simple unquoted dialect. Reject unsupported input explicitly.
function csv(text, key) {
  assert(!text.includes('"'), `${key} CSV có trường trích dẫn ngoài định dạng pilot`);
  const [header, ...rows] = text.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
  const names = header.split(',');
  assert.equal(rows.length, 114, key);
  return index(rows.map(row => {
    const values = row.split(',');
    assert.equal(values.length, names.length, key);
    return Object.fromEntries(names.map((name, i) => [name, values[i]]));
  }), row => row[key], key);
}

function checkAdmin({ province, wards, population }, raw, processedCSV, bounds) {
  const [city] = province;
  const [source] = JSON.parse(raw['geovn-provinces.geojson']).features;
  assert.equal(city.id, '31');
  assert.deepEqual(city.properties, { province_code: '31', name: 'Thành phố Hải Phòng', area_km2: 3194.72 });
  assert.deepEqual(city.geometry, source.geometry, 'GeoVN tỉnh 31');
  const xy = polygons(city.geometry).flat(2);
  const xs = xy.map(p => p[0]), ys = xy.map(p => p[1]);
  assert.deepEqual(bounds, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], 'bounds');

  const shapes = index(JSON.parse(raw['geovn-wards.geojson']).features, f => f.properties.code, 'GeoVN');
  const rows = csv(raw['population-haiphong-source.csv'], 'ma_xa');
  const published = csv(processedCSV, 'ward_code');
  const pops = index(population, f => f.id, 'population');
  let total = 0, area = 0;
  for (const ward of wards) {
    const { id } = ward;
    assert(typeof id === 'string' && /^\d{5}$/.test(id), `wards ${id}`);
    const row = rows.get(id), pop = pops.get(id), shape = shapes.get(id), output = published.get(id);
    assert(row && row.ma_tinh === '31' && pop && shape && output, `Thiếu khóa ghép ${id}`);
    assert.deepEqual(ward.geometry, shape.geometry, `GeoVN ${id}`);
    assert.deepEqual(pop.geometry, ward.geometry, `population geometry ${id}`);
    const props = { ward_code: id, province_code: '31', name: row.ten, kind: row.loai, area_km2: Number(row.dien_tich_km2) };
    assert.deepEqual(ward.properties, props, `wards ${id}`);
    const n = Number(row.quy_mo_dan_so);
    assert(Number.isSafeInteger(n) && n > 0 && props.area_km2 > 0, `POP_DCV ${id}`);
    assert.deepEqual(pop.properties, {
      ...props, population: n, density_km2: Number((n / props.area_km2).toFixed(2)),
      reference_year: 2025, metric: 'quy_mo_dan_so_sap_xep',
    }, `population ${id}`);
    for (const [key, value] of Object.entries(pop.properties)) {
      const actual = output[key];
      assert(actual && (typeof value === 'number' ? Number(actual) : actual) === value, `population.csv ${id} ${key}`);
    }
    total += n;
    area += Math.round(props.area_km2 * 100);
  }
  const byKind = Object.groupBy(wards, f => f.properties.kind);
  assert.equal(byKind['Xã'].length, 67);
  assert.equal(byKind['Phường'].length, 45);
  assert.deepEqual(byKind['Đặc khu'].map(f => f.properties.name).sort(), ['Đặc khu Bạch Long Vĩ', 'Đặc khu Cát Hải']);
  assert.equal(area, 319473);
  assert.equal(total, 4664124);
  return total;
}

function checkSamples({ roads, poi, businesses, province, wards }, bboxes) {
  for (const { id, properties: p } of [...roads, ...poi, ...businesses]) {
    assert(/^(node|way)\/\d+$/.test(id) && p.source === 'OpenStreetMap' && p.coverage === 'sample'
      && p.osm_url === `https://www.openstreetmap.org/${id}`, `OSM ${id}`);
  }
  for (const { id, properties: p } of roads) {
    assert(id.startsWith('way/') && p.highway && p.is_tagged_alley === (p.service === 'alley'), `roads ${id}`);
  }
  assert.equal(roads.filter(f => f.properties.is_tagged_alley).length, 65);
  for (const { id, properties: p, geometry: { coordinates: xy } } of [...poi, ...businesses]) {
    assert(intersects(xy, province[0].geometry), `${id} ngoài ranh tỉnh`);
    const matches = wards.filter(f => intersects(xy, f.geometry)).map(f => f.id);
    assert.deepEqual(matches, [p.ward_code], `${id} ghép không gian`);
  }
  for (const { id, properties: p, geometry: { coordinates: [x, y] } } of poi) {
    assert(p.category && bboxes.some(([a,b,c,d]) => a <= x && x <= c && b <= y && y <= d), `poi ${id}`);
  }
  // A representative company point can fall outside its OSM query window.
  for (const { id, properties: p } of businesses) {
    assert(p.name && p.coordinate_method === (id.startsWith('node/') ? 'osm_node' : 'osm_polygon_point_on_surface'), id);
    if (id === 'way/743224594') {
      assert(p.verification === 'address_corroborated' && p.address === '94 Trần Phú'
        && p.address_source_url?.startsWith('https://cdn.haiphong.gov.vn/'), `HP_HONG_PHAT ${id}`);
    } else {
      assert(p.verification === 'candidate' && p.address === null && p.address_source_url === null, id);
    }
  }
  assert.equal(businesses.filter(f => f.properties.verification === 'address_corroborated').length, 1);
}

export async function check(read = readFile) {
  const manifest = JSON.parse(await read('data/processed/manifest.json'));
  assert(manifest.version === 1 && manifest.province_code === '31' && manifest.crs === 'OGC:CRS84'
    && manifest.admin_effective_date === '2025-07-01' && manifest.osm_snapshot_date === '2026-12-18', 'manifest v1');
  assert.equal(manifest.osm_attribution, '© OpenStreetMap contributors');
  assert.equal(manifest.osm_license, 'https://opendatacommons.org/licenses/odbl/1-0/');
  assert.deepEqual(Object.keys(manifest.layers).sort(), Object.keys(contract).sort(), 'manifest.layers');
  const sources = JSON.parse(await read('data/raw/snapshot-checksums.json'));
  const raw = {}, layers = {};
  for (const file of rawFiles) {
    const bytes = await read('data/raw/' + file);
    assert.equal(hash('sha256', bytes), sources[file]?.snapshot_sha256, `SHA-256 ${file}`);
    if (!osmFiles.includes(file)) raw[file] = bytes.toString('utf8');
  }
  const boxes = osmFiles.map(file => {
    const { url, license } = sources[file];
    assert(url.startsWith('https://api.openstreetmap.org/api/0.6/map?bbox=') && license === 'ODbL-1.0', file);
    return new URL(url).searchParams.get('bbox').split(',').map(Number);
  });
  assert.deepEqual(manifest.sample_bboxes, boxes, 'sample_bboxes');
  for (const [name, [count, types, ids]] of Object.entries(contract)) {
    const info = manifest.layers[name];
    assert.equal(info.file, name + '.geojson');
    assert.equal(info.count, count, name);
    assert.equal(info.coverage, ids.includes('OSM_PILOT') ? 'pilot' : 'post_merger_snapshot', name);
    assert.deepEqual(info.source_ids, ids, `${name} source_ids`);
    const bytes = await read('data/processed/' + info.file);
    assert.equal(hash('sha256', bytes), info.sha256, `SHA-256 ${name}`);
    const fc = JSON.parse(bytes);
    assert(fc.type === 'FeatureCollection' && !('crs' in fc) && Array.isArray(fc.features), name);
    assert.equal(fc.features.length, count, name);
    index(fc.features, f => f.id, name);
    for (const f of fc.features) {
      assert(f.type === 'Feature' && typeof f.id === 'string' && f.properties, name);
      geometry(f.geometry, types, `${name} ${f.id}`);
    }
    layers[name] = fc.features;
  }
  const csvText = (await read('data/processed/population.csv')).toString('utf8');
  const population = checkAdmin(layers, raw, csvText, manifest.bounds);
  checkSamples(layers, boxes);
  return {
    features: Object.values(layers).reduce((sum, list) => sum + list.length, 0),
    wards: layers.wards.length, population, points: layers.poi.length + layers.businesses.length,
  };
}

if (import.meta.main) {
  try {
    const { features, wards, population, points } = await check();
    console.log(`Pilot v1 · SHA-256 khớp 7 tệp nguồn, 6 lớp · ${features} đối tượng · ${wards} mã · quy mô 2025 ${population} · ${points} điểm khớp duy nhất một đơn vị.`);
    console.log('Chỉ kiểm tra cấu trúc hình học và ghép điểm. Kiểm tra topology GEOS riêng bằng verify_pilot.py.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
