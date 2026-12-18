// Derive a light city-wide main-road overview from the published ward road shards.
// Output: data/processed/roads-overview/{roads-main.geojson,manifest.json}. Deterministic; never edits the release.
// Usage: node scripts/data/roads-overview.mjs [--check]
import assert from 'node:assert/strict';
import {readFileSync as read, writeFileSync as write, mkdirSync, existsSync} from 'node:fs';
import {hash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

export const overview = 'data/processed/roads-overview/';
export const mainHighway = /^(motorway|trunk|primary|secondary|tertiary)(?:_link)?$/;
const json = p => JSON.parse(read(p, 'utf8'));
const sha = p => hash('sha256', read(p));

export function releaseDir() {
  // Same priority as scripts/build.mjs for the tracked releases.
  for (const d of ['osm1218', 'expand17', 'sites1136', 'sites1043', 'coverage1011', 'verified'])
    if (existsSync('data/processed/' + d + '/manifest.json')) return 'data/processed/' + d + '/';
  return null;
}

function derive(dir) {
  const m = json(dir + 'manifest.json'), roads = m.layers.roads;
  assert.equal(roads.file, 'wards');
  const round = c => Array.isArray(c[0]) ? c.map(round) : [Math.round(c[0] * 1e5) / 1e5, Math.round(c[1] * 1e5) / 1e5];
  const features = [];
  for (const code of Object.keys(roads.by_ward).sort()) {
    for (const shard of roads.by_ward[code].shards) {
      assert.equal(sha(dir + shard.file), shard.sha256, shard.file);
      for (const f of json(dir + shard.file).features) {
        if (!mainHighway.test(f.properties.highway)) continue;
        features.push({type: 'Feature', id: f.id + '@' + code,
          geometry: {type: f.geometry.type, coordinates: round(f.geometry.coordinates)},
          properties: {highway: f.properties.highway, name: f.properties.name ?? null, ward_code: code, osm_url: f.properties.osm_url}});
      }
    }
  }
  const body = JSON.stringify({type: 'FeatureCollection', features});
  return {m, features, body};
}

export function manifestFor(dir, body, features, m) {
  return {
    version: 1, profile: 'hp-roads-overview-1',
    description: 'Đường chính toàn thành phố (motorway→tertiary và nhánh nối), trích từ shard đường theo xã của bản phát hành cha. Tọa độ làm tròn 5 chữ số thập phân (~1 m).',
    parent: {dir, revision: m.revision?.id ?? null, manifest_sha256: sha(dir + 'manifest.json')},
    crs: 'OGC:CRS84', osm_snapshot_date: m.osm_snapshot_date, coverage: 'osm_extract',
    source_ids: m.layers.roads.source_ids, license: 'ODbL-1.0', attribution: '© OpenStreetMap contributors',
    distribution: m.distribution ?? null,
    file: 'roads-main.geojson', count: features.length, bytes: Buffer.byteLength(body), sha256: hash('sha256', body),
    wards: new Set(features.map(f => f.properties.ward_code)).size
  };
}

export function checkOverview(dir = releaseDir()) {
  const o = json(overview + 'manifest.json');
  assert.equal(o.profile, 'hp-roads-overview-1');
  assert.equal(o.parent.manifest_sha256, sha(dir + 'manifest.json'), 'overview parent differs from release');
  const {body, features, m} = derive(dir);
  assert.deepEqual(o, manifestFor(dir, body, features, m));
  assert.equal(sha(overview + o.file), o.sha256);
  for (const f of features) assert(/^\d{5}$/.test(f.properties.ward_code) && mainHighway.test(f.properties.highway));
  return {count: o.count, wards: o.wards, bytes: o.bytes};
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = releaseDir();
  assert(dir, 'no tracked release');
  if (process.argv.includes('--check')) console.log('Overview OK', checkOverview(dir));
  else {
    const {m, features, body} = derive(dir);
    mkdirSync(overview, {recursive: true});
    write(overview + 'roads-main.geojson', body);
    write(overview + 'manifest.json', JSON.stringify(manifestFor(dir, body, features, m), null, 2) + '\n');
    console.log('Wrote', overview, features.length, 'main road segments', checkOverview(dir));
  }
}
