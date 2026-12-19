import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read,existsSync} from 'node:fs';
import {hash} from 'node:crypto';
import {local,checkLocal,catalog} from '../scripts/data/local.mjs';
import {normalize,loadLayer,groups,points,countLabel} from '../src/domain.js';
import {intersects} from '../scripts/data/check.mjs';

const file=local+'manifest.json';
const manifest=existsSync(file)?JSON.parse(read(file)):null;
const spec=manifest&&normalize(manifest);
const qa=(label,fn)=>test('local v2 · '+label,{skip:!manifest},fn);
const fc=id=>JSON.parse(read(local+spec[id].file));
qa('snapshot digests, ward counts, provenance and published files',()=>{
  assert.deepEqual(checkLocal(),{roads:101454,poi:1425,businesses:26,wards:114});
  // d563265 tracks a different reference CSV from the original workstation.
  // Pin both exact snapshots. The release population is checked independently.
  const csv=read('HaiPhong_114_2025.csv'),digest=hash('sha256',csv);
  const original='3591400bc30bfe98bcaece790f860fd62074f561caa23ee25edb77fa4d60707a';
  const tracked='c9f663a6cb3e2aa35caa9c4af57ac06420cf5638d77dfb95cd6ec998e68a6591';
  if(digest===tracked){
    const rows=csv.toString('utf8').trimEnd().split('\n').slice(1);
    assert.equal(rows.length,114);
    const data=fc('population').features.map(f=>f.properties);
    const diff=rows.map(r=>r.split(',')).filter(([,name,area,pop])=>
      !data.some(w=>w.area_km2===Number(area)&&w.population===Number(pop)));
    assert.deepEqual(diff.map(r=>r[1]),['Kiến Thụy','Lê Thanh Nghị','Hà Đông','Cẩm Giang','Đại Sơn','Hải Hưng']);
  }else assert.equal(digest,original);
  assert.equal(catalog(manifest).length,152);
  assert.equal(manifest.sources.HEZA.after,0);
  for(const layer of Object.values(manifest.layers)){
    for(const id of layer.source_ids)assert(manifest.sources[id],id);
  }
  assert(!catalog(manifest).some(s=>/pending|heza|xlsx|raw|staging|pdf/i.test(s.file)));
});
qa('map each POI to exactly one polygon, validate exclusions and category filters',()=>{
  const wards=fc('wards').features,poi=fc('poi');
  const ids=new Set(poi.features.map(f=>f.id));
  const byCode=new Map(wards.map(w=>[w.id,w]));
  for(const {properties:p,geometry:g} of poi.features){
    assert(groups[p.category],p.category);
    assert(intersects(g.coordinates,byCode.get(p.ward_code).geometry));
  }
  for(const {keep,review} of manifest.sources.OSM_FULL.poi_review.pairs){
    assert(ids.has(keep)&&!ids.has(review));
  }
  for(const f of JSON.parse(read('data/processed/poi.geojson')).features)assert(ids.has(f.id));
  assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(poi.features,f=>f.properties.category)).map(([k,a])=>[k,a.length])),spec.poi.categories);
});
qa('served region loader checks every road shard, de-duplicates ways and respects island coverage',async t=>{
  const requested=[],unique=new Set(),alleys=new Set();
  t.mock.method(globalThis,'fetch',async url=>{
    const f=url.slice(7);requested.push(f);return new Response(read(local+f));
  });
  const rows=manifest.coverage_by_ward;
  assert.equal(rows['11948'].poi,0);assert.equal(rows['11948'].businesses,null);
  assert.equal(rows['11914'].poi,269);
  assert.equal(rows['11914'].businesses,1);
  const data={poi:await loadLayer('poi',spec.poi),companies:await loadLayer('companies',spec.companies)};
  assert.match(countLabel(points(data,'poi',{},'11948')),/^0 điểm/);
  assert.equal(countLabel(points(data,'companies',{},'11948')),'Chưa khảo sát');
  assert.equal(requested.length,2);
  for(const code of Object.keys(rows)){
    const start=requested.length;
    const result=await loadLayer('roads',spec.roads,code);
    assert.deepEqual(requested.slice(start),spec.roads.by_ward[code].shards.map(s=>s.file));
    for(const {id,properties:p} of result.features){
      unique.add(id);
      assert.equal(p.is_alley,p.service==='alley'||p.is_named_alley);
      if(p.is_alley)alleys.add(id);
    }
  }
  assert.equal(unique.size,101454);assert.equal(alleys.size,2416);
});
qa('partial shard failures, wrong paths and out-of-scope ward requests never yield a partial collection',async t=>{
  const bad=structuredClone(manifest);
  bad.layers.roads.by_ward['11560'].shards[0].file='../raw/a';
  assert.throws(()=>normalize(bad),/roads/);
  let i=0;
  t.mock.method(globalThis,'fetch',async url=>new Response(++i===1?read(local+url.slice(7)):'broken'));
  await assert.rejects(loadLayer('roads',spec.roads,'11560'),/checksum/);
  assert.equal(i,2);
  await assert.rejects(loadLayer('roads',spec.roads,'00000'),/roads/);
});
qa('site evidence excludes held location and monitors, no implied coordinates',()=>{
  const firms=fc('companies').features;
  assert.equal(new Set(firms.map(f=>f.properties.ward_code)).size,18);
  assert(!firms.some(f=>f.id==='way/1448533864'));
  assert.equal(firms.filter(f=>f.properties.coordinate_method==='gem_facility_wgs84').length,9);
  assert(firms.every(({properties:p})=>p.position_note&&p.address_source_url&&p.address&&p.position_accuracy_m===null));
  assert(!/heza|monitoring_station|centroid|\.xlsx/i.test(JSON.stringify(firms)));
});
