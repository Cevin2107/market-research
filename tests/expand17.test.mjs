import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read,existsSync} from 'node:fs';
import {hash} from 'node:crypto';
import {checkExpand17,expand17} from '../scripts/data/local.mjs';
import {normalize,groups} from '../src/domain.js';
const stage='data/staging/expand17/', json=p=>JSON.parse(read(p));
const skip=!existsSync(expand17+'manifest.json');
test('expand17 retains parent, all 114 joins and counts distinct links',{skip},()=>{
 assert.deepEqual(checkExpand17(),{revision:'hp-expand-20261218-17',poi:3925,businesses:444,linked:207,combined:4162});
 const m=json(expand17+'manifest.json'),rows=Object.values(m.coverage_by_ward);
 assert.equal(rows.length,114);
 assert.equal(rows.filter(w=>w.businesses).length,62);
 assert.equal(rows.filter(w=>w.poi).length,113);
 assert.equal(m.coverage_by_ward['11948'].businesses,null);
 assert.equal(m.coverage_by_ward['11948'].poi,0);
});
test('expand17 uses hashed batches and keeps review records separate',{skip},()=>{
 const spec=normalize(json(expand17+'manifest.json'));
 const report=json(stage+'audit.json');
 assert.equal(report.inputs.reduce((n,b)=>n+b.candidates-b.accepted,0),report.held);
 for(const b of report.inputs)assert.equal(hash('sha256',read(stage+b.path)),b.sha256);
 for(const key of ['poi','companies']){
  const layer=spec[key];
  for(const part of [layer,layer.review])for(const f of json(expand17+part.file).features){
   const p=f.properties;
   assert.equal(!!p.review_only,part===layer.review);
   if(key==='poi')assert(groups[p.category]&&!p.verification,f.id);
   if(p.expansion_site)assert(p.exclude_from_distinct_legal_entity_count&&p.operating_status==='unknown');
  }
 }
});
