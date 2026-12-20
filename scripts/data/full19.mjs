// hp-full-20261219: city-wide pass over every named open place in all 114 wards, one rule set for every ward.
// Inputs (data/staging/full19, gitignored): raw/*.json (Overpass), auto.json + review.json (screen.mjs), decisions/*.txt (read line by line by 8 reviewers).
// Usage: node scripts/data/full19.mjs            dry run
//        node scripts/data/full19.mjs --assemble write data/processed/full19
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {hash} from 'node:crypto';
import {fold,groups} from '../../src/domain.js';
import {wardIndex,poiCategory,businessKind,cleanName} from './osm1218.mjs';
import {review19 as base,checkReview19,catalog,full19 as root,checkFull19} from './local.mjs';

const stage='data/staging/full19/',checked='2026-12-19',REF='FULL19';
const json=p=>JSON.parse(fs.readFileSync(p)),sha=p=>hash('sha256',fs.readFileSync(p));
checkReview19();
const m=json(base+'manifest.json'),parent=sha(base+'manifest.json'),P=m.layers.poi,B=m.layers.businesses;
const wards=json(base+'wards.geojson').features,locate=wardIndex(wards);
const store=Object.fromEntries([P,P.review,B,B.review].map(l=>[l.file,json(base+l.file).features]));
const before=Object.fromEntries(Object.entries(store).map(([k,v])=>[k,v.length]));
const held={};const hold=why=>{held[why]=(held[why]||0)+1;};

// ---------- near-duplicate index shared by every layer ----------
const key=s=>fold(s||'').replace(/[^a-z0-9]/g,'');
const core=s=>key(s).replace(/^(cuahang|nhahang|shop|quan|congtytnhh|congty|cty|tnhh|khachsan|hotel|cafe|coffee|salon|spa)+|haiphong|haiduong|chinhanh|cn|coso\d*/g,'')||key(s);
const meters=([x,y],[a,b])=>111195*Math.hypot((x-a)*Math.cos(y*Math.PI/180),y-b);
const grid=new Map(),cell=xy=>[Math.floor(xy[0]/.002),Math.floor(xy[1]/.002)],ids=new Set();
const put=f=>{const k=cell(f.geometry.coordinates).join();if(!grid.has(k))grid.set(k,[]);grid.get(k).push({f,k:key(f.properties.name),c:core(f.properties.name)});ids.add(f.id);};
const twin=(xy,name,cat)=>{const [a,b]=cell(xy),k=key(name),c=core(name);
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of grid.get([a+i,b+j].join())||[]){
    const d=meters(o.f.geometry.coordinates,xy);
    if(!k){if(d<15&&o.f.properties.category===cat)return o.f;continue;}
    if(d<200&&o.k===k||d<120&&c.length>=4&&o.c===c||d<40&&c.length>=6&&o.c&&(o.c.includes(c)||o.c.length>=6&&c.includes(o.c)))return o.f;
  }};
for(const l of Object.values(store))for(const f of l){put(f);const p=f.properties;for(const x of [p.overture_id,p.related_poi_id,p.existing_poi_id,...(p.alternate_osm_ids||[])])if(x)ids.add(x);}
for(const pair of m.sources.OSM_FULL.poi_review?.pairs??[])ids.add(pair.review);
const added={osm_poi:0,osm_business:0,cdla_poi:0,cdla_business:0};

// ---------- OpenStreetMap (ODbL) ----------
const tiles=fs.readdirSync(stage+'raw').filter(f=>/^osm-.*\.json$/.test(f)).sort(),elements=new Map();let snapshot='';
const inputs={};
for(const t of tiles){
  let d;try{d=json(stage+'raw/'+t);}catch{continue;}
  if(!d.elements||d.remark)continue;
  inputs[t]={elements:d.elements.length,sha256:sha(stage+'raw/'+t)};
  if(d.osm3s.timestamp_osm_base>snapshot)snapshot=d.osm3s.timestamp_osm_base;
  for(const e of d.elements)elements.set(e.type+'/'+e.id,e);
}
// Objects reviewed and held in earlier releases stay held.
const unnamedOk=new Set(['school','hospital','clinic','pharmacy','dentist','fuel','bank','atm','marketplace','kindergarten','restaurant','cafe','fast_food','hotel','bus_stop','supermarket','convenience']);
const PERSON=/^(nguyen|tran|le|pham|vu|vo|bui|do|dinh|hoang|huynh|dang|phan|ngo|duong|ly|dao|doan|luong|trinh|mai)( [a-z]+){2,3}$/;
for(const [id,e] of [...elements].sort(([a],[b])=>a<b?-1:1)){
  const xy=e.type==='node'?[e.lon,e.lat]:e.center&&[e.center.lon,e.center.lat],t=e.tags||{};
  if(!xy)continue;
  const w=locate(xy);if(w.length!==1)continue;
  if(ids.has(id)){hold('osm_already_in_atlas');continue;}
  if(Object.keys(t).some(k=>/^(disused|abandoned|demolished|construction|proposed):/.test(k))){hold('osm_lifecycle');continue;}
  const poi=poiCategory(t),name=cleanName(t.name);
  const [kind,tag]=businessKind(t,poi);
  // A shop or service the public visits is a POI; offices, works and zones are business sites.
  const business=!poi&&!!kind;
  if(!poi&&!business){hold('osm_out_of_scope');continue;}
  const category=business?kind:poi[0];
  assert(groups[category],category);
  if(!name&&!unnamedOk.has(category)){hold('osm_unnamed');continue;}
  if(name&&(PERSON.test(fold(name))||/(?:\d[\s.\-]?){9,}/.test(name))){hold('osm_person_or_contact');continue;}
  if(twin(xy,name,category)){hold('osm_duplicate');continue;}
  const p={name:name||null,category,ward_code:w[0],source:'OpenStreetMap',osm_url:'https://www.openstreetmap.org/'+id,
    coverage:business?'sample':'osm_extract',coordinate_method:e.type==='node'?'osm_node':'osm_polygon_center',osm_primary_tag:business?tag:poi[1],
    provider:'© OpenStreetMap contributors',source_license:'ODbL-1.0',source_snapshot:snapshot.slice(0,10),source_id:REF,operating_status:'unknown'};
  if(!name)p.unnamed=true;
  if(business)Object.assign(p,site('Điểm OSM có tên.'));
  const f={type:'Feature',id,geometry:{type:'Point',coordinates:xy},properties:p};
  store[business?B.file:P.file].push(f);put(f);added[business?'osm_business':'osm_poi']++;
}
function site(note){return {verification:'candidate',site_kind:'business_site',position_note:note+' Chưa xác nhận thực địa hoặc hoạt động.',
  expansion_site:true,exclude_from_distinct_legal_entity_count:true,position_accuracy_m:null};}

// ---------- Overture (CDLA) ----------
const rows=[],seen={auto:0,review:0};
for(const k of ['auto','review']){
  const list=json(stage+k+'.json'),codes=new Map();
  for(let n=1;n<=8;n++){
    const file=stage+`decisions/${n}-${k}.txt`;
    inputs[`${n}-${k}`]={sha256:sha(file)};
    for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/).filter(Boolean)){const [i,c]=line.split('\t');assert(list[i]&&!codes.has(+i),line);codes.set(+i,c);}
  }
  if(k==='review')assert.equal(codes.size,list.length,'every uncertain row needs a decision');
  list.forEach((r,i)=>{
    const code=codes.get(i)??'ok';seen[k]++;
    if(code==='x'){hold('reviewer_rejected');return;}
    const g=/^([pb]):(.+)$/.exec(code);
    rows.push({...r,layer:g?(g[1]==='p'?'poi':'business'):r.layer,cat:g?g[2]:r.cat});
  });
}
// Accent-aware corrections that apply to every region: folded text cannot tell "Đèn" (lamp) from "Đền" (temple).
const AIRPORT=/sân bay|cảng hàng không|airport|lufthavn|letiště|lotniczy/iu;let airport=false;
for(const r of rows){
  const n=r.name.normalize('NFC').toLowerCase();
  if(['historic_site','buddhist_place_of_worship','place_of_worship'].includes(r.cat)&&/^(đèn|đệm|định|phụ|phủ sóng|miêu|nghệ|chữa|điện máy)(\s|$)/u.test(n)){r.cat='other_shop';hold('accent_fixed_not_a_shrine');}
  if(r.cat==='transit_stop'&&AIRPORT.test(n))r.cat='airport';
}
// Final city-wide rules found while auditing the merged result.
const point=r=>r.xy.map(v=>v.toFixed(6)).join(),stack={};
for(const r of rows){
  r.name=r.name.replace(/\s*-?\s*\b1[89]00[\d .]{4,7}$/,'').trim();r.addr=r.addr.replace(/\\n/g,' ').replace(/\s+/g,' ').trim();
  const n=r.name.normalize('NFC').toLowerCase(),k=point(r);(stack[k]??=[]).push(r);
  if(/^(phường|xã|huyện|quận|thị trấn|thị xã|thành phố|tp|thôn|xóm|khu đô thị|kđt|khu dân cư|chung cư|dự án)[ .]/u.test(n)&&!/chợ|nhà máy|công ty|quán/u.test(n))r.skip='area_label';
  else if(/doanh trại|trại giam|trại tạm giam|tiểu đoàn|lữ đoàn|quân khu|ban chỉ huy quân sự/u.test(n))r.skip='military_or_detention';
  else if(['car','motorcycle','estate_agent','insurance_office'].includes(r.cat)&&/(^|[ .\-(])(mr|ms|mrs|tvbh|nvkd|chuyên viên|tư vấn viên|sales?)([ .:]|$)/u.test(n))r.skip='salesperson_page';
}
for(const list of Object.values(stack))if(list.length>=6)for(const r of list)r.skip??='shared_placeholder_point';
const listed=new Set();
for(const r of rows.toSorted((a,b)=>b.conf-a.conf||(a.id<b.id?-1:1))){
  if(r.skip||key(r.addr).length<6)continue;
  const k=r.ward+core(r.name)+'|'+key(r.addr);if(listed.has(k))r.skip='same_name_and_address';listed.add(k);
}
const BRAND=/toyota|vinfast|mitsubishi|hyundai|\bkia\b|mazda|\bford\b|honda ô ?tô|suzuki|isuzu|nissan|\bmg\b|peugeot|volkswagen/iu,dealers=[];
for(const r of rows.toSorted((a,b)=>b.conf-a.conf||(a.id<b.id?-1:1))){
  const b=r.cat==='car'&&!r.skip&&BRAND.exec(r.name)?.[0].toLowerCase();if(!b)continue;
  if(dealers.some(d=>d.b===b&&meters(d.xy,r.xy)<80))r.skip='same_dealer';else dealers.push({b,xy:r.xy});
}
const isAirport=r=>r.cat==='airport';
for(const r of rows.filter(isAirport).sort((a,b)=>(b.name==='Cảng Hàng Không Quốc Tế Cát Bi')-(a.name==='Cảng Hàng Không Quốc Tế Cát Bi'))){if(airport)r.skip='airport_duplicate';airport=true;}
for(const r of rows.sort((a,b)=>b.conf-a.conf||(a.id<b.id?-1:1))){
  if(r.skip){hold(r.skip);continue;}
  assert(groups[r.cat],r.cat);assert.deepEqual(locate(r.xy),[r.ward]);
  if(r.lic!=='CDLA-Permissive-2.0'){hold('other_license');continue;}
  if(/(?:\d[\s.\-]?){9,}/.test(r.name)){hold('contact_in_name');continue;}
  if(ids.has(r.id)||twin(r.xy,r.name,r.cat)){hold('cdla_duplicate');continue;}
  const business=r.layer==='business',url='https://docs.overturemaps.org/attribution/#places';
  const p={name:r.name,category:r.cat,ward_code:r.ward,source:'Overture Places',provider:r.prov,source_license:r.lic,dataset_release:'2026-12-16.0',
    source_updated:r.upd,confidence:Math.round(r.conf*1000)/1000,review_only:true,operating_status:'unknown',coordinate_method:'overture_named_place_point',
    source_url:url,original_category:r.tax||null,overture_id:r.id};
  if(key(r.addr).length>5)p.address=r.addr;
  if(business)Object.assign(p,{coordinate_source_url:url,coverage:'sample'},site('Điểm Overture.'));
  const f={type:'Feature',id:business?'overture_site/'+r.id:r.id,geometry:{type:'Point',coordinates:r.xy},properties:p};
  store[business?B.review.file:P.review.file].push(f);put(f);added[business?'cdla_business':'cdla_poi']++;
}

// ---------- release ----------
const pois=[...store[P.file],...store[P.review.file]],sites=[...store[B.file],...store[B.review.file]];
assert.equal(new Set(pois.map(f=>f.id)).size,pois.length);assert.equal(new Set(sites.map(f=>f.id)).size,sites.length);
for(const f of [...pois,...sites])assert(!Object.keys(f.properties).some(k=>/phone|contact|email|tax_id|owner|raw_tags|personal/i.test(k)));
const tally=(list,fn=()=>true)=>list.reduce((o,f)=>(fn(f)&&(o[f.properties.ward_code]=(o[f.properties.ward_code]||0)+1),o),{});
const T={poi:tally(pois),osm:tally(store[P.file]),site:tally(sites),link:tally(sites,f=>f.properties.existing_poi_id||f.properties.related_poi_id)};
const csv=['ward_code,name,poi_before,poi_after,businesses_before,businesses_after,linked_poi,combined_before,combined_after,osm_poi,cdla_poi'];
let linked=0;
for(const {id,properties:{name}} of wards){
  const t=m.coverage_by_ward[id],n=T.poi[id]||0,o=T.osm[id]||0,b=T.site[id]||0,l=T.link[id]||0;linked+=l;
  csv.push([id,name,t.poi,n,t.businesses,b||null,l,t.combined_unique,n+b-l,o,n-o].join(','));
  Object.assign(t,{poi:n,businesses:b||null,osm_poi:o,overture_review:n-o,linked_poi:l,combined_unique:n+b-l});
}
const combined=pois.length+sites.length-linked,wardsWith=o=>Object.keys(o).length;
const summary={parent,checked,osm_base:snapshot,screened:seen,added,held,poi:pois.length,businesses:sites.length,linked,combined,
  poi_wards:wardsWith(T.poi),business_wards:wardsWith(T.site),coverage:'Open-data points, not a census. Not field verified.'};
console.log(summary);
if(!process.argv.includes('--assemble')){fs.writeFileSync(stage+'preview.json',JSON.stringify(Object.entries(store).flatMap(([k,v])=>v.slice(before[k]))));process.exit(0);}
assert(!fs.existsSync(root+'manifest.json'),'release already exists');
fs.mkdirSync(root,{recursive:true});
for(const {file} of catalog(m))if(!store[file])fs.copyFileSync(base+file,root+file);
fs.copyFileSync(base+'CDLA-Permissive-2.0.txt',root+'CDLA-Permissive-2.0.txt');
for(const l of [P,P.review,B,B.review]){
  fs.writeFileSync(root+l.file,JSON.stringify({type:'FeatureCollection',features:store[l.file]})+'\n');
  Object.assign(l,{sha256:sha(root+l.file),bytes:fs.statSync(root+l.file).size});
}
P.review.count=store[P.review.file].length;B.review.count=store[B.review.file].length;
Object.assign(P,{before:P.count,count:pois.length,osm_count:store[P.file].length});
Object.assign(B,{before:B.count,count:sites.length,core_count:store[B.file].length});
P.types={node:0,way:0,relation:0,overture:P.review.count};for(const f of store[P.file])P.types[f.id.split('/')[0]]++;
P.categories={};for(const f of pois)P.categories[f.properties.category]=(P.categories[f.properties.category]||0)+1;
P.source_ids.push(REF);B.source_ids.push(REF);
fs.writeFileSync(stage+'coverage-114.csv','\ufeff'+csv.join('\n')+'\n');
fs.writeFileSync(stage+'audit.json',JSON.stringify({...summary,inputs},null,2)+'\n');
m.sources[REF]={checked,source_refs:['OVERTURE','OSM_FULL'],licenses:['CDLA-Permissive-2.0','ODbL-1.0'],osm_base:snapshot,dataset_release:'2026-12-16.0',
  rule:'Same rules in all 114 wards: named place, source confidence >= 0.60, not closed, not a person, advert, group or area label, no stacked placeholder coordinates, stated district agrees with the ward, not a duplicate. Uncertain rows read one by one.',
  screened:seen,added,held,note:'Phone numbers, emails and social links were never exported. Open-data sample, not field verified.'};
const prior=m.revision;
m.qa={...m.qa,wards_with_poi:summary.poi_wards,wards_with_businesses:summary.business_wards,poi_output:pois.length,poi_types:P.types,categories:P.categories};
m.revision={id:'hp-full-20261219',parent,checked,license_sha256:prior.license_sha256,
  sites:{before:B.before,after:sites.length,wards_before:prior.sites.wards_after,wards_after:summary.business_wards,linked_poi:linked,combined_unique:combined,
    coverage_sha256:sha(stage+'coverage-114.csv'),audit_sha256:sha(stage+'audit.json')},
  poi:{before:P.before,after:pois.length,wards_before:114,wards_after:summary.poi_wards}};
m.checked=checked;
fs.writeFileSync(root+'manifest.json',JSON.stringify(m)+'\n');
console.log(checkFull19());
