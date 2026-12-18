import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {expanded,verified,checkExpanded} from '../scripts/data/local.mjs';
import {normalize,loadLayer,groups} from '../src/domain.js';
import {pointType,detail} from '../src/views.js';
const json=p=>JSON.parse(read(p));
const m=json(expanded+'manifest.json'),spec=normalize(m);
test('coverage · immutable baseline, independent licenses, regional totals',()=>{
  assert.equal(checkExpanded().poi,2799);
  const a=json(expanded+'poi.geojson').features, b=json(expanded+'overture.geojson').features;
  assert.deepEqual(a.slice(0,1502).map(f=>[f.id,f.geometry]),json(verified+'poi.geojson').features.map(f=>[f.id,f.geometry]));
  assert.deepEqual(a.slice(1502).map(f=>f.id),json('data/staging/coverage1011/osm.geojson').features.map(f=>f.id));
  assert(a.every(f=>f.properties.source_license==='ODbL-1.0'&&pointType(f)==='poi'));
  assert(b.every(f=>f.properties.review_only&&f.properties.source_license==='CDLA-Permissive-2.0'&&pointType(f)==='poi'));
  assert([...a,...b].every(f=>groups[f.properties.category]&&!f.properties.sources));
  assert.equal(m.coverage_by_ward['10615'].osm_poi,1);
  assert.deepEqual(Object.keys(m.coverage_by_ward).filter(c=>!m.coverage_by_ward[c].poi),['11948']);
  const sites=json(expanded+'businesses.geojson').features;
  assert.deepEqual(sites.slice(0,30),json(verified+'businesses.geojson').features);
  const s={spec,wards:new Map(),panel:'detail'};
  for(const [level,count,label] of [['mapped',88,/Cơ sở trên OSM/],['corroborated',6,/Đã đối chiếu/],['historical',4,/trước đây/]]){
    const rows=sites.filter(f=>f.properties.evidence_level===level);
    assert.equal(rows.length,count);
    assert.match(detail({...s,point:rows[0]}),label);
  }
  assert.match(detail({...s,point:b[0]}),/CDLA-Permissive-2.0/);
});
test('coverage · 404 then retry for both POI files and second road shard, no partial result or eager roads',async t=>{
  const urls=[];
  let missing;
  t.mock.method(globalThis,'fetch',async path=>{
    const f=path.slice(7);urls.push(f);
    return f===missing?new Response('',{status:404}):new Response(read(expanded+f));
  });
  for(const file of ['poi.geojson','overture.geojson']){
    missing=file;
    await assert.rejects(loadLayer('poi',spec.poi),/404/);
    missing=null;
    assert.equal((await loadLayer('poi',spec.poi)).features.length,2799);
  }
  assert(!urls.some(f=>f.includes('roads')));
  missing='11914-roads-1.geojson';
  await assert.rejects(loadLayer('roads',spec.roads,'11914'),/404/);
  missing=null;
  assert.equal((await loadLayer('roads',spec.roads,'11914')).features.length,1259);
  assert.deepEqual(urls.slice(-4),Array(2).fill(['11914-roads-0.geojson','11914-roads-1.geojson']).flat());
});
