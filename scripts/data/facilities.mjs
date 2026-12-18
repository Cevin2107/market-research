// Keep project lists and industrial monitoring stations separate from point features.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {hash} from 'node:crypto';
import assert from 'node:assert/strict';
import {intersects} from './check.mjs';
const stage='data/staging/', biz=stage+'business/';
const json=p=>JSON.parse(read(p));
const sha=p=>hash('sha256',read(p));
const features=key=>json('data/processed/'+key+'.geojson').features;
const wards=features('wards'), city=features('province')[0];
const matches=p=>wards.filter(f=>intersects(p,f.geometry));
const monitor=json(stage+'monitoring.json'), pdf=json(biz+'stations-check.json');
const screened=json(biz+'audit.json'), checks=json(biz+'source-byte-check.json');
assert.equal(sha(stage+'monitoring.json'),'273733ec67552159264487a31facef637f05cbdae8149dd01ef8ff444320bc82');
assert.equal(sha(stage+'stations.pdf'),'cd12065aed2b7a72a335404b87903f8e73c8f5c5a93546f843a6b9391118dd00');
assert.equal(sha(biz+'screened.geojson'),screened.features_sha256);
assert.equal(sha(biz+'heza-internal.xlsx'),screened.heza.sha256);
assert.equal(sha(biz+'heza-pending.json'),screened.heza.internal_queue.sha256);
const out=features('businesses').filter(f=>f.id!=='way/1448533864');
for(const {id,properties:p} of out){
  const v=screened.pilot.find(row=>row.id===id);
  if(v){
    assert.equal(v.status,'ward_matches_only');
    p.address=v.address;p.address_source_url=v.address_source_url;
    p.position_note='Chi nhánh đăng ký cùng phường · điểm OSM xấp xỉ, chưa xác minh tại chỗ.';
  }else p.position_note='Địa chỉ đã đối chiếu · tọa độ đại diện trong khuôn viên OSM.';
  p.position_accuracy_m=null;
}
for(const f of json(biz+'screened.geojson').features){
  const p=f.properties;
  assert(checks.some(c=>c.valid_container&&c.url===p.coordinate_source_url.split('#')[0]));
  p.position_note=p.coordinate_method==='published_port_location'?
    'Vị trí cảng công bố · độ phân giải '+p.source_resolution+' · giả định WGS84, chưa rõ sai số.':
    'Điểm trong ranh cơ sở theo hồ sơ môi trường · chuyển từ VN-2000, chưa rõ sai số thực địa.';
  out.push(f);
}
const held=[],audit=[];
for(const [i,[n,name,old,address,a,b,c,d]] of monitor.rows.entries()){
  const v=pdf[i],plant=monitor.gem[n];
  assert.equal(v.row,n);
  if(!plant){
    held.push({index:i,row:n,reason:v.missing.length?'source_text_review':'no_independent_site_point'});
    continue;
  }
  assert(!v.missing.length);
  const [x,y,url]=plant, xy=[x,y], local=matches(xy);
  assert(local.length===1&&local[0].properties.name===address&&intersects(xy,city.geometry),n);
  const station=+c>0?(+c>100?[+c,+d]:[+d,+c]):null;
  const distance=station?Math.round(Math.hypot((station[0]-x)*Math.cos(y*Math.PI/180),station[1]-y)*111195):null;
  if(station)assert(distance<1000&&intersects(station,local[0].geometry),n);
  const p={name,address:address+', Hải Phòng',address_source_url:monitor.url+'#page='+v.page,
    coordinate_source_url:url,coordinate_method:'gem_facility_wgs84',position_accuracy_m:null,
    position_note:'Vị trí nhà máy theo Global Energy Monitor · địa chỉ cấp xã theo phụ lục quan trắc 2025, dòng '+n+'. Chưa xác minh GPS.',
    ward_code:local[0].id,source:'Global Energy Monitor',verification:'candidate',coverage:'sample'};
  out.push({type:'Feature',id:'facility/hp2025-'+n,geometry:{type:'Point',coordinates:xy},properties:p});
  audit.push({row:n,page:v.page,ward_code:p.ward_code,air_monitor_distance_m:distance,station_axis_reversed:station?+c<100:null,
    coordinate_source_url:url,extracted_sha256:hash('sha256',JSON.stringify(plant))});
}
assert.equal(audit.length,9);
for(const key of [f=>f.id,f=>f.geometry.coordinates.join(','),f=>f.properties.name.normalize('NFC').toLowerCase()]){
  assert.equal(new Set(out.map(key)).size,out.length);
}
for(const f of out){
  assert.deepEqual(matches(f.geometry.coordinates).map(w=>w.id),[f.properties.ward_code]);
  assert(intersects(f.geometry.coordinates,city.geometry));
}
write(biz+'local.geojson',JSON.stringify({type:'FeatureCollection',features:out})+'\n');
write(biz+'review.json',JSON.stringify({audit,held,excluded_pilot:screened.pilot[1],heza_points:0},null,2)+'\n');
console.log(out.length,'points in',new Set(out.map(f=>f.properties.ward_code)).size,'wards',audit.map(a=>a.air_monitor_distance_m));
