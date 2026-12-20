import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {full19,review19,checkFull19} from '../scripts/data/local.mjs';
import {groups} from '../src/domain.js';
const json=p=>JSON.parse(readFileSync(p)),skip=!existsSync(full19+'manifest.json');
test('full19 covers every ward with one rule set and keeps the previous release',{skip},()=>{
 const r=checkFull19(),m=json(full19+'manifest.json'),old=json(review19+'manifest.json');
 assert.equal(r.poi,m.layers.poi.count);
 assert(r.poi>old.layers.poi.count&&r.businesses>old.layers.businesses.count);
 const rows=Object.entries(m.coverage_by_ward);
 assert.equal(rows.length,114);
 for(const [code,t] of rows){
  assert(t.poi>=old.coverage_by_ward[code].poi,code);
  assert(t.poi>0,code);
  // Missing business data stays null, never zero.
  assert(t.businesses===null||t.businesses>0,code);
 }
});
test('full19 additions carry source, licence and no contact details',{skip},()=>{
 const old=json(review19+'manifest.json').layers;
 for(const [file,n,license] of [['poi.geojson',old.poi.osm_count,'ODbL-1.0'],['overture.geojson',old.poi.review.count,'CDLA-Permissive-2.0'],
  ['businesses.geojson',old.businesses.core_count,'ODbL-1.0'],['sites-cdla.geojson',old.businesses.review.count,'CDLA-Permissive-2.0']]){
  for(const {id,properties:p} of json(full19+file).features.slice(n)){
   assert.equal(p.source_license,license,id);
   assert(groups[p.category],id);
   assert.equal(p.operating_status,'unknown',id);
   if(p.review_only)assert(p.confidence>=.6&&p.name&&/^https:/.test(p.source_url),id);
   assert(!/(?:\d[\s.-]?){9,}/.test((p.name||'')+' | '+(p.address||'').replace(/[^\d\s.-]+/g,'|')),id);
   assert(!Object.keys(p).some(k=>/phone|contact|email|tax_id|owner|personal/i.test(k)),id);
  }
 }
});
