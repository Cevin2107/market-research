import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalize,search,density,points,countLabel,verification,ids,thresholds} from '../src/domain.js';
const read = path=>JSON.parse(readFileSync('data/processed/'+path));
const manifest=read('manifest.json');
const data=Object.fromEntries(Object.entries(normalize(manifest)).map(([id,l])=>[id,read(l.file)]));
test('manifest v1 · six independent IDs and no raw path',()=>{
  assert.deepEqual(Object.keys(data).sort(),[...ids].sort());
  assert.throws(()=>normalize({...manifest,version:2}));
  const m=structuredClone(manifest);m.layers.roads.file='../raw/osm.osm';assert.throws(()=>normalize(m));
});
test('Vietnamese search and official codes',()=>{
  for (const [text,code] of [['Hai Duong','10525'],['  baCH long  vi','11948'],['Đặc khu Cát Hải','11914'],['11948','11948']])
    assert.equal(search(data.wards.features,text)[0].id,code);
  assert.equal(search(data.wards.features,'???').length,0);
});
test('density and five fixed bands use administrative values only',()=>{
  assert.equal(density({population:null,area_km2:3}),null);
  assert.equal(density({population:5,area_km2:0}),null);
  assert.equal(density({population:0,area_km2:1}),0);
  for(const {properties:p} of data.population.features)assert.equal(density(p),p.density_km2);
  for(const [metric,breaks] of Object.entries(thresholds)){
    const sorted=data.population.features.map(f=>f.properties[metric]).sort((a,b)=>a-b);
    assert.deepEqual(breaks,[1,2,3,4].map(i=>sorted[Math.floor(i*sorted.length/5)]));
  }
});
test('no observation ≠ zero matches ≠ layer unavailable',()=>{
  assert.equal(countLabel(points(data,'poi',{},'11948')),'Chưa khảo sát');
  assert.equal(countLabel(points({},'poi',{})),'Chưa có dữ liệu');
  assert.equal(countLabel(points(data,'companies',{companies:'abcxyz'},'11359')),'0 điểm khớp bộ lọc trong mẫu');
  const r=points(data,'companies',{companies:'hong phat'});
  assert.equal(r.matches.length,1);assert.equal(r.total,3);
  assert.equal(verification(r.matches[0].properties),'Địa chỉ đã đối chiếu · tọa độ đại diện');
  assert.equal(points(data,'poi',{poi:'bank'}).matches.every(f=>f.properties.category==='bank'),true);
});
