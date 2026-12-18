import test from 'node:test';
import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { check, intersects } from '../scripts/data/check.mjs';

test('pilot v1 · checksums, GeoVN shapes, CSV joins and unique spatial matches', async () => {
  assert.deepEqual(await check(), { features: 1518, wards: 114, population: 4664124, points: 166 });
});

test('point intersections include boundaries and islands, exclude interiors of holes', () => {
  const box = (a, b) => [[a,a], [b,a], [b,b], [a,b], [a,a]];
  const shape = { type: 'MultiPolygon', coordinates: [[box(0, 5), box(1, 3)], [box(6, 8)]] };
  for (const point of [[0,0], [0,3], [4,1], [1,2], [7,7]]) assert(intersects(point, shape));
  for (const point of [[2,2], [5.5,5.5], [-1,0], [4,6]]) assert(!intersects(point, shape));
});

test('a stale checksum rejects changes to either a snapshot or a processed layer', async () => {
  for (const path of ['data/raw/osm-dong.osm', 'data/processed/roads.geojson']) {
    await assert.rejects(check(file => file === path ? Buffer.from('bad') : readFile(file)), /SHA-256/);
  }
});

// Re-hash each in-memory edit so the semantic checks run independently of SHA-256.
async function editLayer(name, edit) {
  const path = 'data/processed/' + name + '.geojson';
  const manifestPath = 'data/processed/manifest.json';
  const fc = JSON.parse(await readFile(path));
  const manifest = JSON.parse(await readFile(manifestPath));
  edit(fc.features, manifest.layers[name]);
  const bytes = Buffer.from(JSON.stringify(fc));
  manifest.layers[name].sha256 = hash('sha256', bytes);
  return check(file => {
    if (file === manifestPath) return Buffer.from(JSON.stringify(manifest));
    if (file === path) return bytes;
    return readFile(file);
  });
}

test('bad IDs, geometry and population joins fail even with matching digests', async () => {
  await assert.rejects(editLayer('wards', ([a, b]) => { a.id = b.id; }), /trùng mã/);
  await assert.rejects(editLayer('wards', ([f]) => { f.geometry.coordinates[0].pop(); }), /chưa đóng/);
  await assert.rejects(editLayer('poi', ([f]) => f.geometry.coordinates.reverse()), /lng,lat/);
  await assert.rejects(editLayer('population', ([f]) => { f.properties.population = null; }), /population 10507/);
});

test('sample provenance, coordinate verification and spatial joins are enforced', async () => {
  await assert.rejects(editLayer('roads', (_, info) => { info.source_ids = []; }), /source_ids/);
  await assert.rejects(editLayer('businesses', ([f]) => { f.properties.verification = 'verified'; }), /14081298554/);
  await assert.rejects(editLayer('businesses', ([f]) => { f.properties.ward_code = '11948'; }), /ghép không gian/);
});
