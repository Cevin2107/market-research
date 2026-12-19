import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {checkGap19,ward18,gap19} from '../scripts/data/local.mjs';
const skip=!existsSync(gap19+'manifest.json');
const json=f=>JSON.parse(readFileSync(f));
test('gap19 only expands uncovered wards and reuses existing POI identities',{skip},()=>{
 assert.deepEqual(checkGap19(),{revision:'hp-gap-20261219',poi:5053,businesses:897,linked:399,combined:5551});
 const before=json(ward18+'manifest.json'),m=json(gap19+'manifest.json');
 for(const k of ['province','wards','roads','population','poi'])assert.deepEqual(m.layers[k],before.layers[k]);
 const rows=json(gap19+'sites-cdla.geojson').features.slice(before.layers.businesses.review.count);
 assert.equal(rows.length,26);
 assert.equal(new Set(rows.map(f=>f.properties.ward_code)).size,24);
 assert.equal(rows.filter(f=>f.properties.related_poi_id).length,12);
 const poi=new Set(json(gap19+'overture.geojson').features.map(f=>f.id));
 for(const {properties:p} of rows){
   assert.equal(before.coverage_by_ward[p.ward_code].businesses,null);
   assert(p.evidence_source_url.startsWith('https://')&&p.review_only&&p.confidence>=0.70);
   assert.equal(p.related_poi_id,poi.has(p.overture_id)?p.overture_id:undefined);
 }
 assert.deepEqual(Object.keys(m.coverage_by_ward).filter(w=>!m.coverage_by_ward[w].businesses).sort(),['11842','11948']);
});
