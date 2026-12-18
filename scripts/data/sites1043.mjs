import {readFileSync as read,writeFileSync as write,copyFileSync,mkdirSync} from 'node:fs';
import {hash} from 'node:crypto';
import assert from 'node:assert/strict';
import {catalog,expanded} from './local.mjs';
import {intersects} from './check.mjs';
import {fold} from '../../src/domain.js';
const dir='data/processed/sites1043/',s='data/staging/sites1043/';
const json=p=>JSON.parse(read(p)), sha=p=>hash('sha256',read(p)), fc=p=>json(p).features;
const parent=sha(expanded+'manifest.json');
assert.equal(parent,'fcc329f48c5b37bbe97a91fb058eb479c7d49e6270c2b61086c50c79bcc3ba8c');
const m=json(expanded+'manifest.json'),L=m.layers.businesses;
assert.equal(sha(expanded+L.file),L.sha256);
const sites=fc(expanded+L.file),wards=fc(expanded+'wards.geojson');
const pois=[...fc(expanded+'poi.geojson'),...fc(expanded+'overture.geojson')];
const parcels=json(s+'parcels.json'),review=json(s+'1/outlet-review.json'),osm=json(s+'osm-audit.json');
assert.equal(sha(s+'crosschecked-physical-outlets.geojson'),osm.sha256);
assert.equal(sha(s+'1/outlet-references.geojson'),review.output_sha256);
const west=fc(s+'0/additions.geojson'),outlets=fc(s+'crosschecked-physical-outlets.geojson'),cdla=fc(s+'1/outlet-references.geojson');
assert.deepEqual([sites.length,pois.length,west.length,outlets.length,cdla.length],[128,2799,3,4,3]);
for(const {id,properties:p} of west){
  assert(parcels.audit[id].inside&&p.operation_evidence_year&&p.operation_evidence_url);
  Object.assign(p,{site_type:'factory',source_license:'internal_reference_only'});
}
for(const {id,properties:p} of outlets){
  assert(!osm.hold_no_publication[id]&&p.related_poi_id===id);
  p.site_type=id==='way/858602488'?'bank_branch':'fuel_outlet';
  p.position_note+=' Chưa xác nhận hoạt động hiện tại.';
}
const attribution='https://docs.overturemaps.org/attribution/#places';
for(const {properties:p} of cdla){
  assert(p.provider==='Microsoft'&&p.operator_counting_key==='MWG-DMX-TGDD'&&p.existing_poi_id);
  Object.assign(p,{source:'Overture Places',site_type:'retail_outlet',evidence_level:'operator_reference',
    coordinate_source_url:attribution,address_source_url:p.address_reference_url,
    position_note:'Địa chỉ theo trang nhà vận hành. Một điểm của cùng mạng lưới Điện máy XANH. Chưa xác nhận cửa hàng đang mở.'});
}
const includeHT=true;
if(includeHT){
  const h=json(s+'gers-match.json'),p=h.properties;
  assert.equal(p.overture_id,'1993a028-5e9e-4b2a-b878-faf6558f928d');
  assert.deepEqual(h.geometry.coordinates,[106.2324165418966,20.932502850288973]);
  assert(p.ward_code==='10930'&&p.parcel_check.candidate_inside&&p.category==='industrial_manufacturing'&&p.provider==='meta');
  const evidence=json(s+'hongtri/audit.json');
  assert(evidence.inside&&evidence.gers===p.overture_id&&evidence.wards_sha256===m.layers.wards.sha256);
  assert.deepEqual(evidence.lonlat,h.geometry.coordinates);
  assert.deepEqual(evidence.sources.map(r=>r.sha256),[sha(s+'hongtri/2.pdf'),sha(s+'hongtri/1.pdf')]);
  delete p.parcel_check;delete p.reference_url;delete p.nearest_baseline_m;
  Object.assign(p,{source_license:p.provider_license,review_only:true,site_type:'factory',evidence_level:'parcel_reference',
    source_crs:'EPSG:9209 (inferred)',source_updated:p.source_date,coordinate_source_url:attribution,
    address_source_url:evidence.sources[0].url,address:'Lô CN2.9, KCN Tân Trường, xã Mao Điền',
    position_note:'Điểm Meta qua Overture trong thửa CN2.9 theo ĐTM 2023, EPSG:9209 suy định. Diện tích tính từ mốc lệch 1,35% so với hồ sơ. Hồ sơ địa điểm không xác nhận nhà máy đang hoạt động.'});
  cdla.push(h);
}
const distance=(f,g)=>{
 const [x,y]=f.geometry.coordinates,[u,v]=g.geometry.coordinates;
 const r=Math.PI/180;
 return 12742000*Math.asin(Math.sqrt(Math.sin((y-v)*r/2)**2+Math.cos(y*r)*Math.cos(v*r)*Math.sin((x-u)*r/2)**2));
};
const key=f=>fold(f.properties.name).replace(/[^a-z0-9]/g,'');
const index=[...sites],links=new Set(),checks=[];
for(const f of [...west,...outlets,...cdla]){
 const p=f.properties,xy=f.geometry.coordinates;
 Object.assign(p,{coverage:'sample',operating_status:'unknown',position_accuracy_m:null,exclude_from_distinct_legal_entity_count:true});
 assert(f.geometry.type==='Point'&&xy.length===2&&xy.every(Number.isFinite));
 assert.deepEqual(wards.filter(w=>intersects(xy,w.geometry)).map(w=>w.id),[p.ward_code]);
 assert(p.verification&&p.name&&p.source_license&&(p.osm_url||p.coordinate_source_url)&&p.address_source_url);
 assert(!index.some(g=>g.id===f.id||key(g)===key(f)));
 const nearest=index.map(g=>({id:g.id,meters:distance(f,g)})).sort((a,b)=>a.meters-b.meters)[0];
 assert(nearest.meters>100,f.id);
 const link=p.existing_poi_id||p.related_poi_id;
 const near=pois.filter(g=>distance(f,g)<1);
 if(link){
   assert.deepEqual(near.map(g=>g.id),[link]);
   assert.equal(near[0].properties.ward_code,p.ward_code);
   assert(!links.has(link));links.add(link);
 }else assert.equal(near.length,0);
 assert(!Object.keys(p).some(k=>/phone|contact|email|tax_id|owner/.test(k)));
 checks.push({id:f.id,ward:p.ward_code,name:p.name,nearest,link,site_type:p.site_type});
 index.push(f);
}
assert.equal(links.size,7);
const rows=['ward_code,name,before,after,added,new_coverage,poi,linked_poi,combined_unique'],newWards=[];
for(const w of wards){
 const t=m.coverage_by_ward[w.id],before=t.businesses,here=index.filter(f=>f.properties.ward_code===w.id);
 const after=here.length,n=here.filter(f=>links.has(f.properties.existing_poi_id||f.properties.related_poi_id)).length;
 if(!before&&after)newWards.push(w.properties.name);
 Object.assign(t,{businesses:after||null,linked_poi:n,combined_unique:t.poi+after-n});
 rows.push([w.id,w.properties.name,before,t.businesses,after-(before||0),Number(!before&&!!after),t.poi,n,t.combined_unique].join(','));
}
assert.equal(index.length,139);assert.equal(newWards.length,10);
const audit={parent,checked:'2026-12-18',before:128,after:index.length,wardsBefore:34,wardsAfter:34+newWards.length,newWards,links:links.size,combined:pois.length+index.length-links.size,checks};
write(s+'coverage-114.csv','\ufeff'+rows.join('\n')+'\n');
write(s+'qa.json',JSON.stringify(audit,null,2));
mkdirSync(dir,{recursive:true});
for(const item of catalog(m))if(item.file!==L.file){
 assert.equal(sha(expanded+item.file),item.sha256);
 copyFileSync(expanded+item.file,dir+item.file);
}
copyFileSync(expanded+'CDLA-Permissive-2.0.txt',dir+'CDLA-Permissive-2.0.txt');
function save(file,features){
 write(dir+file,JSON.stringify({type:'FeatureCollection',features})+'\n');
 return {file,count:features.length,sha256:sha(dir+file)};
}
Object.assign(L,save(L.file,[...sites,...west,...outlets]),{before:128,core_count:135,count:index.length,review:save('sites-cdla.geojson',cdla)});
L.source_ids.push('OVERTURE','SITES_1043');
m.sources.SITES_1043={checked:audit.checked,rights:'internal_only. Documentary evidence by feature, OSM ODbL-1.0 and separate Overture CDLA-Permissive-2.0.',sha256:parcels.sha256,gers:sha(s+'gers-match.json'),references:json(s+'hongtri/audit.json').sources};
m.revision={id:'hp-sites-20261218-1043',parent,checked:audit.checked,license_sha256:m.revision.license_sha256,sites:{before:128,after:index.length,linked_poi:7,combined_unique:audit.combined,coverage_sha256:sha(s+'coverage-114.csv')}};
write(dir+'manifest.json',JSON.stringify(m)+'\n');
console.log(sha(dir+'manifest.json'),newWards,index.length,audit.combined);
