import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hash} from 'node:crypto';
import {sites1136 as dir,check1136} from '../scripts/data/local.mjs';
const read=p=>JSON.parse(readFileSync(dir+p));
const m=read('manifest.json'),l=m.layers.businesses;
const rows=p=>read(p).features;
test('1136 locked parent, five unchanged layers and strict coverage',()=>{
  assert.equal(check1136().wards,48);
  for(const [file,key] of [['qa.json','audit_sha256'],['coverage-114.csv','coverage_sha256']])
    assert.equal(hash('sha256',readFileSync('data/staging/sites1136/'+file)),m.revision.sites[key]);
});
test('1136 sources and linked POIs',()=>{
  const core=rows(l.file),extra=rows(l.review.file);
  const sites=core.concat(extra),pois=new Map(rows('poi.geojson').concat(rows('overture.geojson')).map(f=>[f.id,f]));
  const links=new Set();
  for(const f of sites){
    const p=f.properties,id=p.related_poi_id||p.existing_poi_id;
    if(!id)continue;
    assert(!links.has(id));links.add(id);
    assert.equal(pois.get(id).properties.ward_code,p.ward_code);
  }
  assert.equal(links.size,9);
  assert.equal(pois.size+sites.length-links.size,2934);
  assert.equal(Object.values(m.coverage_by_ward).reduce((sum,w)=>sum+w.combined_unique,0),2934);
  for(const f of core.slice(-4)){
    assert.equal(f.properties.source_license,'ODbL-1.0');
    assert.equal(f.properties.operating_status,'unknown');
  }
  const h=extra.at(-1).properties;
  assert(h.review_only && !h.qa && h.ward_code==='11455' && h.source_license==='CDLA-Permissive-2.0');
  assert.equal(h.operating_status,'unknown');
});
