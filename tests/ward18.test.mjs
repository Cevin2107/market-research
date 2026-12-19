import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {ward18,checkWard18} from '../scripts/data/local.mjs';
import {normalize,groups} from '../src/domain.js';
const read=f=>JSON.parse(readFileSync(ward18+f));
const skip=!existsSync(ward18+'manifest.json');
test('ward18 protects parent and checks unique ward, ID, source and link integrity',{skip},()=>{
 assert.deepEqual(checkWard18(),{revision:'hp-ward-20261218-18',poi:5053,businesses:871,linked:387,combined:5537});
 const rows=Object.values(read('manifest.json').coverage_by_ward);
 assert.equal(rows.filter(t=>t.poi).length,114);
 assert.equal(rows.filter(t=>t.businesses).length,88);
 assert.equal(rows.reduce((n,t)=>n+t.combined_unique,0),5537);
});
test('island only has two unnamed OSM park polygons, no inferred businesses',{skip},()=>{
 const manifest=read('manifest.json'),spec=normalize(manifest);
 assert.equal(manifest.coverage_by_ward['11948'].businesses,null);
 const poi=[spec.poi,spec.poi.review].flatMap(part=>read(part.file).features);
 assert(poi.every(f=>groups[f.properties.category]&&!f.properties.verification));
 const island=poi.filter(f=>f.properties.ward_code==='11948');
 assert.deepEqual(island.map(f=>f.id).sort(),['way/1450015974','way/1450015975']);
 assert(island.every(f=>!f.properties.name&&f.properties.osm_primary_tag==='leisure=park'));
});
