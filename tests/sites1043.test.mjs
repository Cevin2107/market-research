import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {checkSites,sites1043 as dir,expanded} from '../scripts/data/local.mjs';
import {normalize,loadLayer,fold} from '../src/domain.js';
import {detail,pointType} from '../src/views.js';
const json=path=>JSON.parse(read(path));
const m=json(dir+'manifest.json'),spec=normalize(m);
const fc=file=>json(dir+file).features;
test('10:43 · locked parent, source contracts and seven shared POI IDs',()=>{
  assert.equal(checkSites().sites,139);
  const sites=[...fc('businesses.geojson'),...fc('sites-cdla.geojson')];
  const poi=[...fc('poi.geojson'),...fc('overture.geojson')];
  const old=json(expanded+'manifest.json');
  const codes=Object.keys(m.coverage_by_ward);
  assert.equal(codes.length,114);
  assert.equal(codes.filter(c=>m.coverage_by_ward[c].businesses&&!old.coverage_by_ward[c].businesses).length,10);
  assert.equal(codes.filter(c=>m.coverage_by_ward[c].poi).length,113);
  const linked=new Set();
  for(const f of sites.slice(128)){
    const p=f.properties;
    assert.equal(pointType(f),'companies');
    assert.equal(p.operating_status,'unknown');
    const id=p.existing_poi_id||p.related_poi_id;
    if(id){
      const target=poi.find(x=>x.id===id);
      assert.equal(target.properties.ward_code,p.ward_code);
      assert.deepEqual(target.geometry,f.geometry);
      linked.add(id);
    }
    const html=detail({point:f,wards:new Map(),panel:'detail',spec});
    if(p.site_type==='factory')assert.match(html,/Nhà máy/);
    if(p.site_type==='bank_branch')assert.match(html,/tòa nhà/);
    if(p.review_only)assert.match(html,/CDLA-Permissive-2.0/);
    assert(!/changhong|may hai anh/.test(fold(p.name)));
  }
  assert.equal(linked.size,7);
  assert.equal(codes.reduce((n,c)=>n+m.coverage_by_ward[c].combined_unique,0),2931);
  assert.equal(sites.filter(f=>f.properties.operator_counting_key==='MWG-DMX-TGDD').length,3);
});
test('10:43 · failure and retry of CDLA sites never yields partial data',async t=>{
  let fail=true;
  t.mock.method(globalThis,'fetch',async url=>fail&&url.endsWith('sites-cdla.geojson')?
    new Response('',{status:404}):new Response(read(dir+url.slice(7))));
  await assert.rejects(loadLayer('companies',spec.companies),/404/);
  fail=false;
  assert.equal((await loadLayer('companies',spec.companies)).features.length,139);
});
