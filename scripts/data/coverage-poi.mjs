import {readFileSync as read,writeFileSync as write,readdirSync} from 'node:fs';
import {hash} from 'node:crypto';
import assert from 'node:assert/strict';
import {intersects} from './check.mjs';
import {fold} from '../../src/domain.js';
const dir='data/staging/coverage1011/', ov=dir+'overture/',base='data/processed/verified/';
const sha=f=>hash('sha256',read(f)),json=f=>JSON.parse(read(f));
const zip=dir+'Hai-Phong-Overture-POI-Review-20261218.zip';
assert.equal(sha(zip),'80a07aa960b0ebccad36200b99591b90ecbd1d49ded15fc1ba9790e2c4f46e39');
for(const line of read(ov+'SHA256SUMS.txt','utf8').trim().split('\n')){
  const [digest,file]=line.split(/\s+/);
  assert.equal(sha(ov+file),digest);
}
const file=dir+'osm.geojson';
assert.equal(sha(file),'6cc3b1a04dd9bd5f09e47c0a6b512ba25f5c7ac1ecdeb421210994d091f1a789');
const osm=json(base+'poi.geojson').features,adds=json(file).features;
const wards=json(base+'wards.geojson').features,review=json(ov+'review-only-checked-poi-sample.geojson').features;
assert.deepEqual([osm.length,adds.length,review.length],[1502,1120,182]);
const allowed=(p,keys)=>Object.fromEntries(keys.split(' ').filter(k=>p[k]!=null).map(k=>[k,p[k]]));
const ids=new Set();
function check(f){
  const xy=f.geometry.coordinates;
  assert(f.id&&!ids.has(f.id)&&f.geometry.type==='Point'&&xy.length===2&&xy.every(Number.isFinite));
  ids.add(f.id);
  assert.deepEqual(wards.filter(w=>intersects(xy,w.geometry)).map(w=>w.id),[f.properties.ward_code],f.id);
}
for(const f of adds){
  f.properties=allowed(f.properties,'name category ward_code source osm_url coverage coordinate_method osm_primary_tag alternate_osm_ids');
  osm.push(f);
}
for(const f of osm){
  check(f);
  assert.equal(f.properties.osm_url,'https://www.openstreetmap.org/'+f.id);
  Object.assign(f.properties,{provider:'© OpenStreetMap contributors',source_license:'ODbL-1.0',source_snapshot:'2026-12-16'});
}
const classes={coffee_shop:'cafe',non_alcoholic_beverage_venue:'cafe',casual_eatery:'restaurant',preschool:'kindergarten',family_service:'kindergarten',middle_school:'school',high_school:'school',elementary_school:'school',education:'school',place_of_learning:'school',electronics_store:'electronics',medical_service:'clinic',pharmacy_and_drug_store:'pharmacy',dental_clinic:'dentist',fashion_and_apparel_store:'clothes',hardware_home_and_garden_store:'hardware'};
const key=s=>fold(s).replace(/[^a-z0-9]/g,'');
const accepted=[],held=[];
function duplicate(f,g){
  const a=f.properties,b=g.properties;
  if(a.ward_code!==b.ward_code)return false;
  const [x,y]=f.geometry.coordinates,[u,v]=g.geometry.coordinates;
  const meters=Math.hypot((x-u)*104000,(y-v)*111200);
  const n=key(a.name),m=key(b.name);
  if(!n||!m)return false;
  const alias=['gomchudau','nhuongkien'].some(t=>n.includes(t)&&m.includes(t))||
    (n.includes('chudau')&&m.includes('chudau')&&n.includes('gom')&&m.includes('gom'));
  return (alias&&meters<100)||(n===m&&meters<200)||
   (meters<60&&a.category===b.category&&Math.min(n.length,m.length)>5&&(n.includes(m)||m.includes(n)));
}
for(const f of review){
  const p=f.properties;
  f.id=p.overture_id;
  assert(p.provider_license==='CDLA-Permissive-2.0'&&['Microsoft','meta'].includes(p.provider)&&p.confidence>=.85&&!p.provider_operating_status);
  check(f);
  f.properties={...allowed(p,'name ward_code provider source_updated dataset_release confidence coordinate_method'),source:'Overture Places',category:classes[p.category]||p.category,
    original_category:p.category,source_license:p.provider_license,review_only:true,operating_status:'unknown',
    source_url:'https://docs.overturemaps.org/attribution/#places'};
  const a=f.properties;
  if(/^(trường mầm non|trường mn )/i.test(a.name))a.category='kindergarten';
  if(/^phòng khám/i.test(a.name))a.category='clinic';
  if(/^nha khoa/i.test(a.name))a.category='dentist';
  if(/^chợ chiều/i.test(a.name))a.category='marketplace';
  a.name=a.name.split(' - Đc:')[0];
  const match=[...osm,...accepted].find(g=>duplicate(f,g));
  if(match)held.push({id:f.id,reason:'same ward, close name or reviewed alias',keep:match.id});
  else if(/Khiết Hạnh|Thùy Anh 68/i.test(a.name))held.push({id:f.id,reason:'conflicting venue types at same coordinates'});
  else accepted.push(f);
}
const save=(path,v)=>write(dir+path,JSON.stringify(v)+'\n');
for(const [path,features] of [['poi.geojson',osm],['overture.geojson',accepted]])save(path,{type:'FeatureCollection',features});
const all=[...osm,...accepted],count=fs=>new Set(fs.map(f=>f.properties.ward_code)).size;
const audit={osm_sha256:sha(file),zip_sha256:sha(zip),osm:osm.length,osm_wards:count(osm),overture_input:review.length,accepted:accepted.length,held,total:all.length,wards:count(all),zero:wards.filter(w=>!all.some(f=>f.properties.ward_code===w.id)).map(w=>w.properties.name),hop_tien:wards.filter(w=>fold(w.properties.name).includes('hop tien')).map(w=>[w.id,osm.filter(f=>f.properties.ward_code===w.id).length])};
save('poi-audit.json',audit);
console.log(audit,Object.keys(Object.groupBy(accepted,f=>f.properties.category)));

