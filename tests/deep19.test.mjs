import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {deep19,gap19,checkDeep19} from '../scripts/data/local.mjs';
const json=p=>JSON.parse(readFileSync(p)),skip=!existsSync(deep19+'manifest.json');
test('deep19 preserves baseline and expands only sparse wards for business sites',{skip},()=>{
 assert.deepEqual(checkDeep19(),{revision:'hp-deep-20261219',poi:6207,businesses:1030,linked:515,combined:6722});
 const m=json(deep19+'manifest.json'),rows=Object.values(m.coverage_by_ward);
 assert.equal(rows.filter(t=>t.businesses).length,113);
 assert.equal(m.coverage_by_ward['11842'].businesses,4);
 assert.equal(m.coverage_by_ward['11948'].businesses,null);
 const old=json(gap19+'manifest.json'),sites=json(deep19+'sites-cdla.geojson').features.slice(old.layers.businesses.review.count);
 assert.equal(sites.filter(f=>f.properties.related_poi_id).length,116);
 assert(sites.every(f=>(old.coverage_by_ward[f.properties.ward_code].businesses??0)<=2));
 assert.equal(new Set(sites.map(f=>f.properties.ward_code)).size,42);
 const pois=json(deep19+'overture.geojson').features;
 const ids=new Set(pois.map(f=>f.id));
 assert.equal(new Set(pois.slice(old.layers.poi.review.count).map(f=>f.properties.ward_code)).size,108);
 for(const {properties:p} of sites){
  assert.equal(p.related_poi_id,ids.has(p.overture_id)?p.overture_id:undefined);
  assert(p.review_only&&p.operating_status==='unknown'&&p.confidence>=.70);
 }
});
