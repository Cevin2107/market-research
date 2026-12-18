// Offline assembly. Keep the six runtime layers and separate licensed point files.
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync,copyFileSync} from 'node:fs';
import {hash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fold,groups} from '../../src/domain.js';
import {checkDeep19,deep19 as base,catalog} from './local.mjs';
import {intersects} from './check.mjs';
const stage='data/staging/target19/',root='data/processed/target19/';
const json=p=>JSON.parse(read(p)),sha=p=>hash('sha256',read(p)),rows=p=>json(p).features;
const m=json(base+'manifest.json'),parent=sha(base+'manifest.json');
assert.equal(parent,'c379b5e03fc153d672029eeae09e2b94936662cb40aca56c7669add583c1f186');
checkDeep19();
const wards=rows(base+'wards.geojson'),P=m.layers.poi,B=m.layers.businesses;
const files=[P.file,P.review.file,B.file,B.review.file],store=Object.fromEntries(files.map(file=>[file,rows(base+file)]));
const pois=[...store[P.file],...store[P.review.file]],sites=[...store[B.file],...store[B.review.file]];
const link=f=>f.properties.related_poi_id||f.properties.existing_poi_id;
const code=f=>f.properties.ward_code;
const cache=new WeakMap();
const name=f=>cache.has(f)?cache.get(f):cache.set(f,fold(f.properties.name||'').replace(/[^a-z0-9]/g,'')).get(f);
const near=(a,b)=>{
 const [x,y]=a.geometry.coordinates,[u,v]=b.geometry.coordinates;
 return Math.hypot((x-u)*104000,(y-v)*111300);
};
const linked=new Set(sites.map(link).filter(Boolean)),held=[],inputs=[],stats={};
const checked='2026-12-19';
const config=json(stage+'inputs.json');
for(const {path,layer,license,sha256} of config){
 const business=layer==='businesses',cdla=license==='CDLA-Permissive-2.0';
 assert(['businesses','poi'].includes(layer)&&['CDLA-Permissive-2.0','ODbL-1.0'].includes(license));
 assert.equal(sha(stage+path),sha256);
 const additions=rows(stage+path),target=business?sites:pois,output=store[files[2*Number(business)+Number(cdla)]];
 const batch={path,layer,license,sha256,candidates:additions.length,accepted:0,linked:0};inputs.push(batch);
 for(const f of additions){
  const p=f.properties,xy=f.geometry.coordinates;
  const hold=(reason,other)=>{held.push({path,id:f.id,reason,other});stats[reason]=(stats[reason]||0)+1};
  assert((cdla||!business)&&(!business||m.coverage_by_ward[code(f)].businesses<=2));
  if(!business&&p.verification){p.poi_evidence=p.verification;delete p.verification;}
  if(business&&p.osm_tags)delete p.osm_tags;
  if(target.some(g=>g.id===f.id)){hold('duplicate_id');continue;}
  assert(f.type==='Feature'&&typeof f.id==='string'&&p.source&&p.source_license===license);
  assert(f.geometry.type==='Point'&&xy.length===2&&xy.every(Number.isFinite));
  assert(!Object.keys(p).some(k=>/phone|contact|email|tax_id|owner|raw_tags|personal/i.test(k)));
  assert.deepEqual(wards.filter(w=>intersects(xy,w.geometry)).map(w=>w.id),[code(f)],f.id);
  if(cdla)assert(p.review_only&&p.provider&&p.dataset_release&&/^https:\/\//.test(p.coordinate_source_url||p.source_url));
  else assert(/^https:\/\/www\.openstreetmap\.org\/(node|way|relation)\/\d+$/.test(p.osm_url));
  if(business)assert(p.name&&p.verification&&p.operating_status==='unknown');
  else assert(groups[p.category]&&!p.verification,p.category);
  const key=name(f);
  if(cdla&&!link(f)&&key&&/^(congty|nhamay)/.test(key)&&[...sites,...pois].some(g=>g.id!==link(f)&&name(g)===key)){hold('ambiguous_company_site');continue;}
  if(cdla&&/^(.*? - )?(nguyen|tran|le|pham|vu|bui|do|dinh|hoang|dang) [^ ]+ [^ ]+ - /i.test(fold(p.name))){hold('possible_person');continue;}
  if(cdla&&/\b(?:0|84)\d{8,10}\b/.test(key)){hold('possible_contact');continue;}
  const match=target.find(g=>near(f,g)<0.5||(near(f,g)<15&&p.category&&g.properties.category===p.category)||(name(f)&&name(f)===name(g)&&(code(f)===code(g)||near(f,g)<350)));
  if(match){hold('same_location_or_near_name',match.id);continue;}
  const ref=link(f);
  if(ref){
   assert(business);
   const g=pois.find(g=>g.id===ref);
   if(!g||code(g)!==code(f)||near(g,f)>0||linked.has(ref)){hold('invalid_or_duplicate_link',ref);continue;}
   assert.equal(!!g.properties.review_only,cdla);
   linked.add(ref);batch.linked++;
  }else{
   const dup=(business?pois:sites).find(g=>g.id===f.id||near(g,f)<1||(name(f)&&name(g)===name(f)&&near(g,f)<150));
   if(dup){hold('possible_cross_layer_overlap',dup.id);continue;}
  }
  if(business)Object.assign(p,{expansion_site:true,coverage:'sample',exclude_from_distinct_legal_entity_count:true,position_accuracy_m:null});
  target.push(f);output.push(f);batch.accepted++;
 }
}

const count=(a,c)=>a.filter(f=>code(f)===c).length;
const coverage=['ward_code,name,poi_before,poi_after,businesses_before,businesses_after,linked_poi,combined_before,combined_after,osm_poi,cdla_poi'];
for(const w of wards){
 const c=w.id,t=m.coverage_by_ward[c],n=count(pois,c),b=count(sites,c),l=count(sites.filter(link),c);
 const osm=count(store[P.file],c),cdla=n-osm;
 coverage.push([c,w.properties.name,t.poi,n,t.businesses,b||null,l,t.combined_unique,n+b-l,osm,cdla].join(','));
 Object.assign(t,{poi:n,businesses:b||null,osm_poi:osm,overture_review:cdla,linked_poi:l,combined_unique:n+b-l});
}
const summary={parent,checked,inputs,held:held.length,held_reasons:stats,poi:pois.length,businesses:sites.length,
 poi_wards:new Set(pois.map(code)).size,business_wards:new Set(sites.map(code)).size,
 linked_poi:linked.size,combined_unique:pois.length+sites.length-linked.size,
 net_new:pois.length+sites.length-linked.size-6722,coverage:'Extract and mapped sample; not a census of legal entities or active businesses.'};
console.log(summary);
if(!process.argv.includes('--assemble'))process.exit(0);
assert(!existsSync(root+'manifest.json'));
assert(summary.net_new>0&&sites.length>1030&&pois.length>6207);
mkdirSync(root,{recursive:true});
for(const item of catalog(m))if(![B.review.file,P.review.file,P.file].includes(item.file))copyFileSync(base+item.file,root+item.file);
copyFileSync(base+'CDLA-Permissive-2.0.txt',root+'CDLA-Permissive-2.0.txt');
for(const item of [B.review,P.review,P]){
const features=store[item.file],dest=root+item.file;
write(dest,JSON.stringify({type:'FeatureCollection',features})+'\n');
Object.assign(item,{sha256:sha(dest),bytes:read(dest).length,count:features.length});
}
P.osm_count=store[P.file].length;P.before=6207;P.types.way+=3;P.count=pois.length;P.types.overture=P.review.count;
P.categories=Object.fromEntries(Object.entries(Object.groupBy(pois,f=>f.properties.category)).map(([k,v])=>[k,v.length]));
Object.assign(B,{before:1030,count:sites.length});
write(stage+'coverage-114.csv','\ufeff'+coverage.join('\n')+'\n');
write(stage+'held.json',JSON.stringify(held,null,2));
write(stage+'audit.json',JSON.stringify({...summary,held_sha256:sha(stage+'held.json')},null,2));
const oldQA=m.qa;
m.qa={prior_extract:oldQA,wards:114,wards_with_poi:summary.poi_wards,wards_with_businesses:summary.business_wards,roads_unique:m.layers.roads.count,poi_output:pois.length,poi_types:P.types,categories:P.categories};
m.revision={id:'hp-target-20261219',parent,checked,license_sha256:m.revision.license_sha256,
 sites:{before:1030,after:sites.length,wards_before:113,wards_after:summary.business_wards,linked_poi:linked.size,combined_unique:summary.combined_unique,coverage_sha256:sha(stage+'coverage-114.csv'),audit_sha256:sha(stage+'audit.json')},
 poi:{before:6207,after:pois.length,wards_before:114,wards_after:summary.poi_wards}};
const ref='TARGET19';
B.source_ids.push(ref);P.source_ids.push(ref);
m.sources[ref]={checked,source_refs:['OSM_FULL','OVERTURE'],license:'OSM ODbL-1.0 and separate Overture CDLA-Permissive-2.0',rule:config.map(i=>i.rule),
 source_sha256:sha(stage+'../gap19/all.ndjson'),review_sha256:sha(stage+'refs.txt'),batches:inputs.map(({path,...x})=>x),
 candidates:59630,note:'External references where available for names and locality. Mapped samples only, no field verification.'};
write(root+'manifest.json',JSON.stringify(m)+'\n');
console.log('Manifest',sha(root+'manifest.json'));
