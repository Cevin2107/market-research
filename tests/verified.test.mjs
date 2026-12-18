import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {verified,local,checkLocal} from '../scripts/data/local.mjs';
import {loadLayer,normalize,groups} from '../src/domain.js';
import {intersects} from '../scripts/data/check.mjs';

const read=p=>JSON.parse(readFileSync(p));
test('verified · locked baseline, complete metadata, unique spatial joins and real app loader',
  {skip:!existsSync(verified+'manifest.json')},async t=>{
  const m=read(verified+'manifest.json'), spec=normalize(m);
  const wards=read(verified+'wards.geojson').features;
  assert.deepEqual(checkLocal(verified),{wards:114,roads:101454,poi:1502,businesses:30});
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(verified+url.slice(7))));
  for(const key of ['businesses','poi']){
    const id=key==='poi'?key:'companies',layer=m.layers[key],audit=m.revision.audit[key];
    const fc=await loadLayer(id,spec[id]);
    const initial=read(local+layer.file).features;
    assert.deepEqual(fc.features.slice(0,initial.length),initial);
    assert.deepEqual(fc.features.slice(initial.length).map(f=>f.id),audit.added);
    assert.equal(audit.candidates,audit.added.length+Object.keys(audit.hold).length);
    for(const f of fc.features){
      const p=f.properties;
      assert.deepEqual(wards.filter(w=>intersects(f.geometry.coordinates,w.geometry)).map(w=>w.id),[p.ward_code]);
      if(id==='poi')assert(groups[p.category]);
      if(audit.added.includes(f.id)){
        assert(!audit.hold[f.id]);
        assert.equal(p.osm_url,'https://www.openstreetmap.org/'+f.id);
        if(id==='companies'){
          assert.equal(p.operating_status,'unknown');
          assert.equal(p.coordinate_method,'osm_polygon_point_on_surface');
          assert.match(f.id,/^way\//);
        }
      }
    }
    if(id==='poi'){
      assert.equal(fc.features.filter(f=>f.properties.category==='marketplace'&&f.properties.ward_code==='11065').length,0);
      assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(fc.features,f=>f.properties.category)).map(([k,v])=>[k,v.length])),layer.categories);
    }
  }
});
