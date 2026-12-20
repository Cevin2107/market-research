// hp-clean-20261220: corrections found by white-box and black-box testing of hp-fill-20261219. Adds no places.
// Usage: node scripts/data/clean20.mjs            dry run
//        node scripts/data/clean20.mjs --assemble write data/processed/clean20
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {hash} from 'node:crypto';
import {groups} from '../../src/domain.js';
import {fill19 as base,checkFill19,catalog,clean20 as root,checkClean20} from './local.mjs';

const stage='data/staging/clean20/',checked='2026-12-20',REF='CLEAN20';
const json=p=>JSON.parse(fs.readFileSync(p)),sha=p=>hash('sha256',fs.readFileSync(p));
checkFill19();
const m=json(base+'manifest.json'),parent=sha(base+'manifest.json'),P=m.layers.poi,B=m.layers.businesses;
const wards=json(base+'wards.geojson').features;
const store=Object.fromEntries([P,P.review,B,B.review].map(l=>[l.file,json(base+l.file).features]));
const fileOf=new Map(Object.entries(store).flatMap(([file,list])=>list.map(f=>[f,file])));
const changes=[],note=(f,field,to,why)=>{
  const from=f.properties[field]??null;if(from===to)return;
  changes.push({id:f.id,file:fileOf.get(f),field,from,to,why});
  if(to===null)delete f.properties[field];else f.properties[field]=to;
};

// The stated address or town lies in another part of the city. The true position is unknown, so the point is withdrawn, not moved.
const MISPLACED=new Set(['68c8e261-9ae6-4b7e-8f4c-20fdeca1a1b3','overture_site/c331b6cb-197c-49c2-b3a6-533ea3e551ce',
  '6a70b7d0-edef-4af5-b370-49a79ddad0b6','overture_site/f1e3b947-7c6e-4b66-9ffc-a3caf0cead7a','f59c4e11-d177-441a-810d-fd43fb5bdc4d',
  ...json('data/staging/fill19/misplaced.json')]);
const DUPLICATE=new Set(['c3e5c750-ba34-4c45-9714-85a7c0f1bae5']); // same hospital as way/244259536, 49 m away
const removed=[];
for(const [file,list] of Object.entries(store))store[file]=list.filter(f=>{
  const why=MISPLACED.has(f.id)?'address_contradicts_position':DUPLICATE.has(f.id)?'duplicate_of_osm':null;
  if(why)removed.push({id:f.id,file,ward_code:f.properties.ward_code,why});
  return !why;
});
assert.equal(removed.length,MISPLACED.size+DUPLICATE.size);

for(const file of [P.file,P.review.file])for(const f of store[file]){
  const p=f.properties,n=(p.name||'').normalize('NFC').toLowerCase(),c=p.category;
  if(['hospital','clinic','healthcare'].includes(c)&&/thú y|thu y(?!en)|chó mèo/u.test(n))note(f,'category','pet','veterinary');
  else if(c==='school'&&/mầm non|mẫu giáo|nhà trẻ/u.test(n)&&!/tiểu học|thcs|thpt/u.test(n))note(f,'category','kindergarten','name_states_kindergarten');
  else if(c==='kindergarten'&&/^trường tiểu học/u.test(n))note(f,'category','school','name_states_school');
  else if(c==='cosmetics'&&/^(quầy|nhà|hiệu) thuốc/u.test(n))note(f,'category','pharmacy','name_states_pharmacy');
  else if(c==='pharmacy'&&/^trạm y tế/u.test(n))note(f,'category','clinic','name_states_clinic');
  else if(c==='buddhist_place_of_worship'&&/^(đình(?! chùa)|đền|miếu|nhà thờ|văn miếu)/u.test(n))note(f,'category','place_of_worship','not_a_pagoda');
  assert(groups[p.category],f.id);
}
for(const list of Object.values(store))for(const f of list){
  const p=f.properties,a=p.address;
  if(a&&/^[0-9a-f]{12,}$/i.test(a.trim()))note(f,'address',null,'cell_code_not_address');
  else if(a?.includes('\ufffd')){const t=a.replace(/\ufffd/g,'').replace(/\s+/g,' ').trim();note(f,'address',t||null,'broken_characters');}
  // A landline left in the name. Seven digits at the end of a name are never a house number here.
  if(p.name&&/\s\d{7}$/.test(p.name))note(f,'name',p.name.replace(/\s\d{7}$/,''),'phone_in_name');
}
for(const f of store[B.file]){
  const p=f.properties;if(Object.keys(p).some(k=>/licen/i.test(k)&&p[k]))continue;
  const licence={OpenStreetMap:'ODbL-1.0',facility_reference:'internal_reference_only','Global Energy Monitor':'CC BY-NC-SA (GEM Wiki)'}[p.source];
  assert(licence,f.id);note(f,'source_license',licence,'licence_from_source_registry');
}

const pois=[...store[P.file],...store[P.review.file]],sites=[...store[B.file],...store[B.review.file]];
// A removed place must not leave a business pointing at it.
const alive=new Set(pois.map(f=>f.id));
for(const f of sites){const ref=f.properties.existing_poi_id||f.properties.related_poi_id;assert(!ref||alive.has(ref),f.id);}
const tally=(list,fn=()=>true)=>list.reduce((o,f)=>(fn(f)&&(o[f.properties.ward_code]=(o[f.properties.ward_code]||0)+1),o),{});
const T={poi:tally(pois),osm:tally(store[P.file]),site:tally(sites),link:tally(sites,f=>f.properties.existing_poi_id||f.properties.related_poi_id)};
const csv=['ward_code,name,poi_before,poi_after,businesses_before,businesses_after,linked_poi,combined_before,combined_after,osm_poi,open_review_poi'];
let linked=0;
for(const {id,properties:{name}} of wards){
  const t=m.coverage_by_ward[id],n=T.poi[id]||0,o=T.osm[id]||0,b=T.site[id]||0,l=T.link[id]||0;linked+=l;
  csv.push([id,name,t.poi,n,t.businesses,b||null,l,t.combined_unique,n+b-l,o,n-o].join(','));
  Object.assign(t,{poi:n,businesses:b||null,osm_poi:o,overture_review:n-o,linked_poi:l,combined_unique:n+b-l});
}
const combined=pois.length+sites.length-linked,count=list=>list.reduce((o,c)=>(o[c.why]=(o[c.why]||0)+1,o),{});
const summary={parent,checked,removed:count(removed),changed:count(changes),poi:pois.length,businesses:sites.length,linked,combined,
  poi_wards:Object.keys(T.poi).length,business_wards:Object.keys(T.site).length,coverage:'Open-data points, not a census. Not field verified.'};
console.log(summary);
if(!process.argv.includes('--assemble'))process.exit(0);
assert(!fs.existsSync(root+'manifest.json'),'release already exists');
fs.mkdirSync(root,{recursive:true});fs.mkdirSync(stage,{recursive:true});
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
fs.writeFileSync(stage+'audit.json',JSON.stringify(summary,null,2)+'\n');
m.sources[REF]={checked,source_refs:['FILL19'],rule:'Corrections only, no new places. Categories follow what the name states. Points whose own address names a distant district are withdrawn, never moved.',
  removed,changes};
const prior=m.revision;
m.qa={...m.qa,wards_with_poi:summary.poi_wards,wards_with_businesses:summary.business_wards,poi_output:pois.length,poi_types:P.types,categories:P.categories};
m.revision={id:'hp-clean-20261220',parent,checked,license_sha256:prior.license_sha256,
  sites:{before:B.before,after:sites.length,wards_before:prior.sites.wards_after,wards_after:summary.business_wards,linked_poi:linked,combined_unique:combined,
    coverage_sha256:sha(stage+'coverage-114.csv'),audit_sha256:sha(stage+'audit.json')},
  poi:{before:P.before,after:pois.length,wards_before:114,wards_after:summary.poi_wards}};
m.checked=checked;
fs.writeFileSync(root+'manifest.json',JSON.stringify(m)+'\n');
console.log(checkClean20());
