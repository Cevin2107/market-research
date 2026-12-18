import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {hash} from 'node:crypto';
import {osm1218 as dir, check1218, sites1136} from '../scripts/data/local.mjs';
import {poiCategory, businessKind, pip, broadGroups} from '../scripts/data/osm1218.mjs';
import {normalize, groups} from '../src/domain.js';
import {checkOverview, overview} from '../scripts/data/roads-overview.mjs';
const has = existsSync(dir + 'manifest.json');
const read = p => JSON.parse(readFileSync(dir + p, 'utf8'));

test('classification keeps amenities and named business sites, drops power and public works', () => {
  assert.deepEqual(poiCategory({amenity: 'place_of_worship', religion: 'buddhist'}), ['buddhist_place_of_worship', 'amenity=place_of_worship']);
  assert.deepEqual(poiCategory({amenity: 'doctors'}), ['clinic', 'amenity=doctors']);
  assert.deepEqual(poiCategory({shop: 'doityourself'}), ['hardware', 'shop=doityourself']);
  assert.equal(poiCategory({shop: 'vacant'}), null);
  assert.equal(poiCategory({power: 'substation', name: 'Trạm 110kV'}), null);
  assert.deepEqual(businessKind({office: 'company', name: 'Công ty TNHH A'}), ['business_office', 'office=company']);
  assert.equal(businessKind({office: 'government', name: 'Sở Tài chính'})[0], null);
  assert.equal(businessKind({man_made: 'works', name: 'Trạm biến áp 110kV'})[0], null);
  assert.equal(businessKind({industrial: 'yes', power: 'substation', name: 'X'})[0], null);
  assert.equal(businessKind({man_made: 'works'})[0], null, 'unnamed sites are not published');
  assert.deepEqual(businessKind({landuse: 'industrial', name: 'Khu công nghiệp Đình Vũ'}), ['industrial_zone', 'landuse=industrial']);
  const poi = poiCategory({amenity: 'fuel', brand: 'Petrolimex', name: 'CHXD 1'});
  assert.deepEqual(businessKind({amenity: 'fuel', brand: 'Petrolimex', name: 'CHXD 1'}, poi), ['fuel', 'amenity=fuel']);
  assert.equal(businessKind({amenity: 'school', operator: 'UBND', name: 'Trường A'}, poiCategory({amenity: 'school'}))[0], null);
  const square = {type: 'Polygon', coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]], [[0.5, 0.5], [1, 0.5], [1, 1], [0.5, 1], [0.5, 0.5]]]};
  assert(pip([1.5, 1.5], square) && !pip([0.75, 0.75], square) && !pip([3, 1], square));
});

test('osm1218 release: parent, append-only prefix, PIP ward codes, sources', {skip: !has && 'no osm1218 release'}, () => {
  const r = check1218();
  const m = read('manifest.json'), spec = normalize(m);
  assert.equal(r.revision, 'hp-osm-20261218-1218');
  assert(r.poi > 2799 && r.businesses > 144, JSON.stringify(r));
  assert.equal(m.revision.parent, hash('sha256', readFileSync(sites1136 + 'manifest.json')));
  for (const k of Object.keys(spec.poi.categories)) assert(groups[k], 'POI label ' + k);
  for (const f of read('businesses.geojson').features) if (f.properties.source_id) assert(groups[f.properties.category], 'business label ' + f.properties.category);
  assert(m.sources.OSM_OVERPASS_1218.requests.every(q => /^[a-f0-9]{64}$/.test(q.sha256) && q.osm_base));
});

test('osm1218 coverage table: 114 wards, string codes, totals match manifest', {skip: !has && 'no osm1218 release'}, () => {
  const m = read('manifest.json');
  const [head, ...rows] = readFileSync(dir + 'coverage-114.csv', 'utf8').replace(/^﻿/, '').trimEnd().split('\n').map(l => l.split(','));
  assert.equal(rows.length, 114);
  const col = k => head.indexOf(k);
  for (const g of broadGroups) assert(col(g + '_before') > 0 && col(g + '_after') > 0);
  let poi = 0, biz = 0;
  for (const r of rows) {
    assert.match(r[0], /^\d{5}$/);
    const c = m.coverage_by_ward[r[0]];
    assert.equal(Number(r[col('poi_after')]), c.poi, r[0]);
    assert.equal(Number(r[col('businesses_after')]), c.businesses ?? 0, r[0]);
    assert.equal(broadGroups.reduce((s, g) => s + Number(r[col(g + '_after')]), 0), c.poi);
    poi += c.poi; biz += c.businesses ?? 0;
  }
  assert.equal(poi, m.layers.poi.count);
  assert.equal(biz, m.layers.businesses.count);
});

test('road overview follows the newest release', {skip: (!has || !existsSync(overview + 'manifest.json')) && 'no release'}, () => {
  assert(checkOverview(dir).count > 0);
});
