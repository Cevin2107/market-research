import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {fill19,full19,checkFill19} from '../scripts/data/local.mjs';
import {groups} from '../src/domain.js';
const json=p=>JSON.parse(readFileSync(p)),skip=!existsSync(fill19+'manifest.json');
test('fill19 adds to hp-full without losing anything and closes the postal gap',{skip},()=>{
 checkFill19();
 const m=json(fill19+'manifest.json'),old=json(full19+'manifest.json');
 for(const [code,t] of Object.entries(m.coverage_by_ward)){
  assert(t.poi>=old.coverage_by_ward[code].poi,code);
  assert(t.businesses===null||t.businesses>0,code);
 }
 const all=[...json(fill19+'poi.geojson').features,...json(fill19+'overture.geojson').features];
 assert.equal(new Set(all.filter(f=>f.properties.category==='post_office').map(f=>f.properties.ward_code)).size,114);
});
test('fill19 rows name their own source and licence and carry no contact details',{skip},()=>{
 const old=json(full19+'manifest.json').layers;
 for(const [file,n] of [['overture.geojson',old.poi.review.count],['sites-cdla.geojson',old.businesses.review.count]])
  for(const {id,properties:p} of json(fill19+file).features.slice(n)){
   assert(groups[p.category],id);
   assert.equal(p.source_license,p.provider==='AllThePlaces'?'CC0-1.0':'CDLA-Permissive-2.0',id);
   assert.match(p.source_url,/^https:/,id);
   if(p.provider!=='AllThePlaces')assert(p.confidence>=.2&&p.name,id);
   assert(!/(?:\d[\s.-]?){9,}/.test((p.name||'')+' | '+(p.address||'').replace(/[^\d\s.-]+/g,'|')),id);
   assert(!Object.keys(p).some(k=>/phone|contact|email|tax_id|owner|personal/i.test(k)),id);
  }
});
