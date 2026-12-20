import assert from 'node:assert/strict';
import {readFileSync as read, writeFileSync as write, existsSync, mkdirSync, copyFileSync} from 'node:fs';
import {hash} from 'node:crypto';
import {normalize} from '../../src/domain.js';
import {check,intersects} from './check.mjs';
const json=p=>JSON.parse(read(p));
const sha=p=>hash('sha256',read(p));
const base='data/processed/',stage='data/staging/',biz=stage+'business/';
export const local=base+'local/';
export const verified=base+'verified/';
export const verifiedHash='adf15a79174e5e9fb326c1fa0fc49a0f656652441eaf7a0105d15191914ae01b';
export const expanded=base+'coverage1011/';
export const sites1043=base+'sites1043/';
export const sites1136=base+'sites1136/';
export const expand17=base+'expand17/';
export const osm1218=base+'osm1218/';
// OSM Overpass supplement 18/12 on top of sites1136: append-only POI and business points.
export function check1218(dir=osm1218){
  const m=json(dir+'manifest.json'),prior=json(sites1136+'manifest.json'),spec=normalize(m),old=normalize(prior);
  assert.equal(m.revision.id,'hp-osm-20261218-1218');
  assert.equal(m.distribution,'internal_only');
  assert.equal(m.profile,'hp-local-2');
  assert.equal(m.revision.parent,'e7f1aa9c6d0af7a4cc5cac7d76b8c8364170ac93f45436682ae47c7410ec86eb');
  assert.equal(m.revision.parent,sha(sites1136+'manifest.json'));
  assert.equal(sha(dir+'CDLA-Permissive-2.0.txt'),prior.revision.license_sha256);
  for(const id of ['province','wards','population','roads'])assert.deepEqual(m.layers[id],prior.layers[id]);
  assert.deepEqual(m.layers.poi.review,prior.layers.poi.review);
  assert.deepEqual(m.layers.businesses.review,prior.layers.businesses.review);
  for(const item of catalog(m)){
    assert.equal(sha(dir+item.file),item.sha256,item.file);
    if(item.bytes!==undefined)assert.equal(read(dir+item.file).length,item.bytes,item.file);
  }
  assert.equal(sha(dir+'coverage-114.csv'),m.revision.sites.coverage_sha256);
  const src=m.sources.OSM_OVERPASS_1218;
  assert(src&&src.license==='ODbL-1.0'&&src.attribution==='© OpenStreetMap contributors'&&src.osm_base_max);
  for(const id of ['poi','businesses'])assert(m.layers[id].source_ids.includes('OSM_OVERPASS_1218'));
  const wards=json(dir+'wards.geojson').features,[W,S,E,N]=m.bounds;
  assert.equal(wards.length,114);
  const pii=/^(phone|email|fax|contact|website|mobile|opening_hours|owner|person|user|uid)/i;
  const data={};
  for(const [id,l,p0] of [['poi',spec.poi,old.poi],['companies',spec.companies,old.companies]]){
    const index=data[id]=new Map();
    for(const [part,prev] of [[l,p0],[l.review,p0.review]]){
      const before=json(sites1136+prev.file).features,after=json(dir+part.file).features;
      assert.deepEqual(after.slice(0,before.length),before,'prefix '+part.file);
      assert.equal(after.length,part===l?(id==='poi'?l.osm_count:l.core_count):part.count);
      for(const [i,f] of after.entries()){
        assert(!index.has(f.id),'duplicate '+f.id);index.set(f.id,f);
        if(i<before.length)continue;
        const p=f.properties,xy=f.geometry.coordinates;
        assert(f.geometry.type==='Point'&&xy.length===2&&xy.every(Number.isFinite),f.id);
        assert(xy[0]>=W&&xy[0]<=E&&xy[1]>=S&&xy[1]<=N,'bbox '+f.id);
        assert(/^(node|way|relation)\/\d+$/.test(f.id)&&p.osm_url==='https://www.openstreetmap.org/'+f.id,f.id);
        assert.deepEqual(wards.filter(w=>intersects(xy,w.geometry)).map(w=>w.id),[p.ward_code],f.id);
        assert(typeof p.ward_code==='string'&&p.source==='OpenStreetMap'&&p.source_id==='OSM_OVERPASS_1218'&&p.source_license==='ODbL-1.0');
        assert(['osm_node','osm_polygon_center'].includes(p.coordinate_method)||(id==='companies'&&p.related_poi_id),f.id);
        assert(!Object.keys(p).some(k=>pii.test(k)),'PII key '+f.id);
        assert(!Object.values(p).some(v=>typeof v==='string'&&(/[\w.+-]+@[\w-]+\.[\w.]+/.test(v)||/(\+84|\b0)\d[\d .]{7,}\d/.test(v))),'PII value '+f.id);
        if(id==='poi')assert(!p.verification&&p.category&&(p.name||p.unnamed),f.id);
        else assert(p.name&&p.verification==='osm_candidate'&&p.operating_status==='unknown'&&p.category&&p.position_note,f.id);
      }
    }
    assert.equal(index.size,l.count);
  }
  const links=new Set(),categories={},stats={};
  for(const w of wards)stats[w.id]={poi:0,osm_poi:0,overture_review:0,businesses:null,linked_poi:0};
  for(const {properties:p} of data.poi.values()){
    const row=stats[p.ward_code];row.poi++;row[p.review_only?'overture_review':'osm_poi']++;
    categories[p.category]=(categories[p.category]||0)+1;
  }
  assert.deepEqual(categories,spec.poi.categories);
  for(const f of data.companies.values()){
    const p=f.properties,ref=p.existing_poi_id||p.related_poi_id;
    const row=stats[p.ward_code];row.businesses=(row.businesses||0)+1;
    if(!ref)continue;
    const poi=data.poi.get(ref);
    assert(poi&&!links.has(ref)&&poi.properties.ward_code===p.ward_code,f.id);
    if(p.source_id==='OSM_OVERPASS_1218')assert.deepEqual(poi.geometry.coordinates,f.geometry.coordinates);
    links.add(ref);row.linked_poi++;
  }
  for(const [code,t] of Object.entries(stats)){
    t.combined_unique=t.poi+(t.businesses||0)-t.linked_poi;
    for(const [key,value] of Object.entries(t))assert.equal(m.coverage_by_ward[code][key],value,code+':'+key);
  }
  assert.equal(links.size,spec.companies.linkedPoi);
  const combined=data.poi.size+data.companies.size-links.size;
  assert.equal(combined,m.revision.sites.combined_unique);
  const wardsWith=map=>new Set([...map.values()].map(f=>f.properties.ward_code)).size;
  assert.equal(wardsWith(data.companies),m.revision.sites.wards_after);
  assert.equal(wardsWith(data.poi),m.revision.poi.wards_after);
  return {revision:m.revision.id,poi:data.poi.size,businesses:data.companies.size,linked:links.size,combined,
    wards_poi:wardsWith(data.poi),wards_businesses:wardsWith(data.companies)};
}
export const clean20=base+'clean20/';
// Corrections only: every row equals its parent row except the edits listed in the manifest; nothing is added.
export function checkClean20(dir=clean20){
  const {removed,changes}=json(dir+'manifest.json').sources.CLEAN20;
  // The same OSM id can be a place and a business, so an edit names its file too.
  const at=x=>x.file+'|'+x.id,gone=new Set(removed.map(at)),edits=Map.groupBy(changes,at);
  assert(removed.every(r=>r.why)&&changes.every(c=>c.why&&['category','address','name','source_license'].includes(c.field)));
  const seen=new Set();
  const patch=(list,file)=>list.filter(f=>!(gone.has(at({file,id:f.id}))&&seen.add(at({file,id:f.id})))).map(f=>{
    for(const {field,from,to} of edits.get(at({file,id:f.id}))||[]){
      assert.equal(f.properties[field]??null,from,f.id);seen.add(at({file,id:f.id}));
      if(to===null)delete f.properties[field];else f.properties[field]=to;
    }
    return f;
  });
  const r=checkJoined(dir,fill19,'clean20','hp-clean-20261220','e1511737869139266bc05d72239853edec6c6daee213f5b6b214533e91909c8a',patch);
  assert.equal(seen.size,new Set([...gone,...edits.keys()]).size);
  return {...r,removed:removed.length,changed:changes.length};
}
export const fill19=base+'fill19/';
export function checkFill19(dir=fill19){return checkJoined(dir,full19,'fill19','hp-fill-20261219','48bf1a650fcae7f72ed927e555c73fa629749f12c454c97a8146cdbb12e175c2');}
export const full19=base+'full19/';
export function checkFull19(dir=full19){return checkJoined(dir,review19,'full19','hp-full-20261219','8f1ecbd8d54d550f7e4a13a5622c9d2dc03a9570c68f36ddac4efa8dedb2bfce');}
export const review19=base+'poi_review19/';
export function checkReview19(dir=review19){return checkJoined(dir,target19,'poi_review19','hp-review-20261219','2077ada704304d759c14da2962f52158b2c56ba5e6306ae81e3c8deb23f75d80');}
export const target19=base+'target19/';
export function checkTarget19(dir=target19){return checkJoined(dir,deep19,'target19','hp-target-20261219','c379b5e03fc153d672029eeae09e2b94936662cb40aca56c7669add583c1f186');}
export const deep19=base+'deep19/';
export function checkDeep19(dir=deep19){return checkJoined(dir,gap19,'deep19','hp-deep-20261219','079e60e2053fcbd4799c2f1cf16b05053445cb736873e633d5e4a65bee9c8a1f');}
export const gap19=base+'gap19/';
export function checkGap19(dir=gap19){return checkJoined(dir,ward18,'gap19','hp-gap-20261219','ad8f37e3d9b70aa407b2d25cdbfc1952c113738f5ce8ffa999e14892089c1fdb');}
export const ward18=base+'ward18/';
export function checkWard18(dir=ward18){return checkJoined(dir,osm1218,'ward18','hp-ward-20261218-18','9b6e078a8f19170d0722f1aa3e6cdd30b139756f22b5d9bbf168cd9b1f70e899');}
export function checkExpand17(dir=expand17){return checkJoined(dir,sites1136,'expand17','hp-expand-20261218-17','e7f1aa9c6d0af7a4cc5cac7d76b8c8364170ac93f45436682ae47c7410ec86eb');}
function checkJoined(dir,parent,folder,revision,digest,patch=list=>list){
  const m=json(dir+'manifest.json'),prior=json(parent+'manifest.json'),spec=normalize(m);
  assert.equal(m.revision.id,revision);
  assert.equal(m.distribution,'internal_only');
  assert.equal(m.revision.parent,digest);
  assert.equal(m.revision.parent,sha(parent+'manifest.json'));
  assert.equal(sha(dir+'CDLA-Permissive-2.0.txt'),prior.revision.license_sha256);
  for(const id of ['province','wards','population','roads'])assert.deepEqual(m.layers[id],prior.layers[id]);
  for(const item of catalog(m))assert.equal(sha(dir+item.file),item.sha256,item.file);
  const audit=stage+folder+'/';
  // data/staging/ is gitignored, so verify its audit/coverage files only when present locally.
  if(existsSync(audit+'audit.json'))assert.equal(sha(audit+'audit.json'),m.revision.sites.audit_sha256);
  if(existsSync(audit+'coverage-114.csv'))assert.equal(sha(audit+'coverage-114.csv'),m.revision.sites.coverage_sha256);
  const wards=json(dir+'wards.geojson').features;
  const data={};
  for(const id of ['poi','companies']){
    const l=spec[id],index=data[id]=new Map();
    for(const part of [l,l.review]){
      const before=patch(json(parent+part.file).features,part.file),after=json(dir+part.file).features;
      if(folder==='ward18'&&part.file==='businesses.geojson')before.find(f=>f.id==='way/743224594').properties.related_poi_id='way/743224594';
      assert.deepEqual(after.slice(0,before.length),before);
      if(folder==='clean20')assert.equal(after.length,before.length);
      assert.equal(after.length,part===l?(l.core_count??l.osm_count):part.count);
      for(const [i,f] of after.entries()){
        assert(!index.has(f.id),f.id);index.set(f.id,f);
        if(i<before.length)continue;
        const p=f.properties,xy=f.geometry.coordinates;
        assert(f.geometry.type==='Point'&&xy.length===2&&xy.every(Number.isFinite));
        assert.deepEqual(wards.filter(w=>intersects(xy,w.geometry)).map(w=>w.id),[p.ward_code],f.id);
        assert(p.source&&p.coordinate_method);
        // Branch lists from AllThePlaces are CC0 and sit next to the CDLA rows from hp-fill-20261219 on.
        if(!(folder==='fill19'&&part!==l&&p.provider==='AllThePlaces'&&p.source_license==='CC0-1.0'))assert.equal(p.source_license,part===l?'ODbL-1.0':'CDLA-Permissive-2.0');
        if(part!==l)assert(p.review_only&&p.provider&&p.dataset_release);
        if(id==='companies')assert(p.verification&&p.name&&p.operating_status==='unknown');
      }
    }
    assert.equal(index.size,l.count);
  }
  const links=new Set(),categories={},stats={};
  for(const w of wards)stats[w.id]={poi:0,osm_poi:0,overture_review:0,businesses:null,linked_poi:0};
  for(const {properties:p} of data.poi.values()){
    const row=stats[p.ward_code];row.poi++;row[p.review_only?'overture_review':'osm_poi']++;
    categories[p.category]=(categories[p.category]||0)+1;
  }
  assert.deepEqual(categories,spec.poi.categories);
  for(const f of data.companies.values()){
    const p=f.properties,ref=p.existing_poi_id||p.related_poi_id;
    const row=stats[p.ward_code];row.businesses=(row.businesses||0)+1;
    if(!ref)continue;
    const poi=data.poi.get(ref);
    assert(poi&&!links.has(ref)&&poi.properties.ward_code===p.ward_code);
    if(['clean20','fill19','full19','poi_review19','target19','deep19','gap19','ward18'].includes(folder)&&ref==='way/743224594'){
      const [x,y]=poi.geometry.coordinates,[u,v]=f.geometry.coordinates;
      assert.equal(f.id,ref);assert(Math.hypot(x-u,y-v)<1e-6);
    }else assert.deepEqual(poi.geometry.coordinates,f.geometry.coordinates);
    links.add(ref);row.linked_poi++;
  }
  for(const [code,t] of Object.entries(stats)){
    t.combined_unique=t.poi+(t.businesses||0)-t.linked_poi;
    for(const [key,value] of Object.entries(t))assert.equal(m.coverage_by_ward[code][key],value,code+':'+key);
  }
  assert.equal(links.size,spec.companies.linkedPoi);
  const combined=data.poi.size+data.companies.size-links.size;
  assert.equal(combined,m.revision.sites.combined_unique);
  assert.equal(wards.length,114);
  return {revision:m.revision.id,poi:data.poi.size,businesses:data.companies.size,linked:links.size,combined};
}
export function check1136(){
  const dir=sites1136,m=json(dir+'manifest.json'),old=json(sites1043+'manifest.json');
  assert.equal(sha(dir+'manifest.json'),'e7f1aa9c6d0af7a4cc5cac7d76b8c8364170ac93f45436682ae47c7410ec86eb');
  assert.equal(m.revision.parent,sha(sites1043+'manifest.json'));
  assert.equal(m.distribution,'internal_only');
  assert.equal(sha(dir+'CDLA-Permissive-2.0.txt'),m.revision.license_sha256);
  for(const k of ['province','wards','population','roads','poi'])assert.deepEqual(old.layers[k],m.layers[k]);
  for(const item of catalog(m))assert.equal(sha(dir+item.file),item.sha256,item.file);
  const spec=normalize(m).companies,wards=json(dir+'wards.geojson').features;
  const sites=[spec,spec.review].flatMap(part=>{
    const before=json(sites1043+part.file).features,after=json(dir+part.file).features;
    assert.deepEqual(after.slice(0,before.length),before);
    assert.equal(after.length,part.core_count??part.count);
    return after;
  });
  assert.equal(new Set(sites.map(f=>f.id)).size,spec.count);
  assert.equal(sites.length,144);
  const byWard=new Map();
  for(const f of sites){
    const code=f.properties.ward_code;
    assert.deepEqual(wards.filter(w=>intersects(f.geometry.coordinates,w.geometry)).map(w=>w.id),[code]);
    byWard.set(code,(byWard.get(code)||0)+1);
  }
  assert.equal(wards.length,114);
  for(const w of wards)assert.equal(m.coverage_by_ward[w.id].businesses,byWard.get(w.id)??null);
  assert.equal(byWard.size,48);
  return {revision:m.revision.id,sites:sites.length,wards:byWard.size};
}
export function checkSites(){
  const pin='cc3f016046ac5cef0edd7e128a64a1e3aa9b583ae2a1856d5b3baaf53c100075';
  const m=json(sites1043+'manifest.json'),old=json(expanded+'manifest.json');
  assert.equal(sha(sites1043+'manifest.json'),pin);
  assert.equal(m.revision.parent,sha(expanded+'manifest.json'));
  assert.equal(m.distribution,'internal_only');
  assert.equal(sha(sites1043+'CDLA-Permissive-2.0.txt'),m.revision.license_sha256);
  for(const id of ['province','wards','population','roads','poi'])assert.deepEqual(m.layers[id],old.layers[id]);
  for(const item of catalog(m))assert.equal(sha(sites1043+item.file),item.sha256,item.file);
  const layer=normalize(m).companies, features=file=>json(sites1043+file).features;
  const sites=[...features(layer.file),...features(layer.review.file)];
  const wards=features('wards.geojson'),byWard=new Map();
  assert.deepEqual(sites.slice(0,128),json(expanded+'businesses.geojson').features);
  assert.equal(new Set(sites.map(f=>f.id)).size,139);
  assert.equal(sites.length,layer.count);
  for(const f of sites){
    const code=f.properties.ward_code;
    assert.deepEqual(wards.filter(w=>intersects(f.geometry.coordinates,w.geometry)).map(w=>w.id),[code]);
    byWard.set(code,(byWard.get(code)||0)+1);
  }
  for(const w of wards)assert.equal(m.coverage_by_ward[w.id].businesses,byWard.get(w.id)??null);
  assert.equal(byWard.size,44);
  return {revision:m.revision.id,sites:sites.length,wards:byWard.size};
}
export function checkExpanded(){
  const m=json(expanded+'manifest.json'),spec=normalize(m);
  assert.equal(sha(expanded+'manifest.json'),'fcc329f48c5b37bbe97a91fb058eb479c7d49e6270c2b61086c50c79bcc3ba8c');
  assert.equal(m.revision.parent,sha(verified+'manifest.json'));
  assert.equal(sha(expanded+'CDLA-Permissive-2.0.txt'),m.revision.license_sha256);
  const prior=json(verified+'manifest.json');
  for(const id of ['province','wards','population','roads'])assert.deepEqual(m.layers[id],prior.layers[id]);
  for(const item of catalog(m))assert.equal(sha(expanded+item.file),item.sha256,item.file);
  const wards=json(expanded+'wards.geojson').features;
  for(const [layer,key] of [[spec.poi,'poi'],[spec.companies,'businesses']]){
    const fs=json(expanded+layer.file).features;
    if(layer.review)fs.push(...json(expanded+layer.review.file).features);
    assert.equal(fs.length,layer.count);
    assert.equal(new Set(fs.map(f=>f.id)).size,layer.count);
    const counts={};
    for(const f of fs){
      const code=f.properties.ward_code;
      assert.deepEqual(wards.filter(w=>intersects(f.geometry.coordinates,w.geometry)).map(w=>w.id),[code]);
      counts[code]=(counts[code]||0)+1;
    }
    for(const w of wards)assert.equal(counts[w.id]??(key==='poi'?0:null),m.coverage_by_ward[w.id][key]);
  }
  return {revision:m.revision.id,poi:spec.poi.count,businesses:spec.companies.count};
}
export function catalog(m){
  return Object.values(m.layers).flatMap(s=>s.file==='wards'?Object.values(s.by_ward).flatMap(w=>w.shards):s.review?[s,s.review]:[s]);
}
export function checkLocal(dir=local){
  const m=json(dir+'manifest.json'),spec=normalize(m);
  const revision=dir===verified;
  if(revision){
    assert.equal(sha(dir+'manifest.json'),verifiedHash);
    assert.equal(m.revision.parent,sha(local+'manifest.json'));
    assert.deepEqual(m.layers.roads,json(local+'manifest.json').layers.roads);
  }
  assert.equal(spec.poi.count,revision?1502:1425);
  assert.equal(spec.roads.count,101454);
  assert.equal(m.sources.OSM_FULL.sha256,'305e3ffa8dee6cbc35b8926debe1d70632bac7406c6670e60e161449b74e4a35');
  assert.equal(m.profile,'hp-local-2');
  const wards=json(base+'wards.geojson').features;
  const city=json(base+'province.geojson').features[0];
  const original=json(base+'manifest.json');
  for(const key of ['province','wards','population'])assert.equal(m.layers[key].sha256,original.layers[key].sha256);
  if(!revision)assert.equal(m.layers.businesses.sha256,'553b176ba279f6053d73631a7a6e777b8a7b2b644bd3f2ee95bd3bd8de109439');
  const table=m.coverage_by_ward, codes=wards.map(f=>f.id).sort();
  assert.deepEqual(Object.keys(table).sort(),codes);
  assert.deepEqual(Object.keys(spec.roads.by_ward).sort(),codes);
  const roads=new Set(),pois=new Set(),sites=new Set(),positions=new Set(),byCode={};
  for(const c of codes)byCode[c]={roads:0,poi:0,businesses:null};
  for(const info of catalog(m)){
    const file=dir+info.file;
    assert.equal(sha(file),info.sha256,'SHA-256 '+file);
    const fc=json(file);
    assert(fc.type==='FeatureCollection'&&new Set(fc.features.map(f=>f.id)).size===fc.features.length);
    if(info.count!=null)assert.equal(fc.features.length,info.count);
    if(/^\d{5}-roads-\d+\.geojson$/.test(info.file)){
      const code=info.file.slice(0,5);
      for(const f of fc.features){
        assert(f.properties.ward_code===code&&/^way\/\d+$/.test(f.id));
        byCode[code].roads++;roads.add(f.id);
      }
    }
    if(!['poi.geojson','businesses.geojson'].includes(info.file))continue;
    for(const f of fc.features){
      const p=f.properties, xy=f.geometry.coordinates, code=p.ward_code;
      assert(f.geometry.type==='Point'&&xy.length===2&&xy.every(Number.isFinite));
      assert(typeof code==='string'&&byCode[code]);
      if(info.file==='poi.geojson'){
        assert(p.osm_url==='https://www.openstreetmap.org/'+f.id);
        pois.add(f.id);byCode[code].poi++;
      }else{
        assert(p.address&&p.address_source_url?.startsWith('https://')&&(p.coordinate_source_url||p.osm_url)?.startsWith('https://'));
        assert(p.position_note&&p.position_accuracy_m===null&&p.verification!=='verified');
        assert(intersects(xy,city.geometry));
        assert.deepEqual(wards.filter(w=>intersects(xy,w.geometry)).map(w=>w.id),[code]);
        assert(!positions.has(xy.join(',')));positions.add(xy.join(','));
        sites.add(f.id);byCode[code].businesses=(byCode[code].businesses??0)+1;
      }
    }
  }
  for(const code of codes){
    const t=table[code],r=byCode[code];
    assert(t.osm==='queried_in_country_extract'&&t.admin===1&&t.population===1);
    for(const k of Object.keys(r))assert.equal(r[k],t[k],code+' '+k);
    assert.equal(r.roads,spec.roads.by_ward[code].count);
  }
  assert.equal(roads.size,spec.roads.count);
  assert.equal(spec.roads.sha256,hash('sha256',JSON.stringify(spec.roads.by_ward)));
  assert.equal(pois.size,spec.poi.count);
  assert.equal(sites.size,spec.companies.count);
  return {roads:roads.size,poi:pois.size,businesses:sites.size,wards:codes.length};
}

async function prepare(dir){
  await check();
  const {verifyExtract}=await import('./verify-extract.mjs');
  const qa=await verifyExtract(dir);
  const g=json(dir+'/manifest.json');
  assert(g.source.country_footprint.covers_ward_union&&g.source.filename_date==='2026-12-16'&&g.source.md5==='aaf74f5d08effd2d339c665270e5a56d');
  const tmp=stage+'release-'+qa.manifest_sha256.slice(0,12)+'/';
  mkdirSync(tmp,{recursive:true});
  const m=json(base+'manifest.json'),L=m.layers;
  const admin=json(stage+'admin/audit.json'),review=json(biz+'review.json'),heza=json(biz+'heza-summary.json');
  const files=json('data/raw/snapshot-checksums.json');
  for(const [file,h] of Object.entries(admin.input_sha256))assert.equal(sha(file),h);
  const source=(file,url,license,method)=>({...files[file],url,license,method,date:'2026-12-18'});
  const geo='https://raw.githubusercontent.com/truongdinh018/GeoVN/main/data/';
  const originalBoxes=m.sample_bboxes;delete m.sample_bboxes;
  const refs=[...read('docs/data/source-registry.md','utf8').matchAll(/^\| (LEGAL_\w+|HP_HONG_PHAT) \| .*?\]\((https:[^)]+)\)/gm)];
  Object.assign(m,{version:2,profile:'hp-local-2',distribution:'internal_only',osm_snapshot_date:g.source.filename_date,
    checked:'2026-12-18',extracted_utc:g.extracted_utc,topology:admin.topology,
    sources:{
      ...Object.fromEntries(refs.map(([,k,url])=>[k,{url,sha256:null,license:'reference_only',date:'2026-12-18'}])),
      ADMIN_GEOVN:[source('geovn-provinces.geojson',geo+'provinces.geojson','review_required','code=31'),
        source('geovn-wards.geojson',geo+'wards/31.geojson','review_required','provinceCode=31')],
      POP_DCV:source('population-haiphong-source.csv','https://github.com/HuyChuong/vietnam-administrative-units/blob/main/data/xa.csv','CC BY 4.0 · ChuongKT','ma_tinh=31; ma_xa → ward_code; density=population/area'),
      crosschecks:admin.web_checks,OSM_FULL:{...g.source,license:g.license,mask:g.mask,highway:g.highway,poi:g.poi_tags,alley:[g.alley_tag,g.alley_name],
        exclusions:g.counts.exclusions_by_reason,stage_manifest_sha256:qa.manifest_sha256},
      OSM_PILOT:{date:'2026-12-18',boxes:originalBoxes,license:'ODbL-1.0',snapshots:Object.values(files).filter(s=>s.url)},
      HP_ENV:{url:json(stage+'monitoring.json').url,date:'2026-12-18',sha256:sha(stage+'stations.pdf'),license:'internal reference only',
        method:'section I. Address matched to independent plant coordinates. Never use monitoring stations as plant locations.',before:88,after:review.audit.length},
      GEM:{date:'2026-12-18',license:'GEM Wiki CC BY-NC-SA unless stated otherwise',method:'WGS84. SHA-256 of JSON [lon,lat,url] extracted via web, direct HTTP 403.',rows:review.audit},
      SITES:{date:'2026-12-18',license:'internal reference only',method:'site polygons VN-2000 or port publications',before:7,after:5,
        checks:json(biz+'source-byte-check.json').filter(c=>c.valid_container)},
      HEZA:{url:heza.url,date:heza.downloaded,sha256:heza.sha256,license:heza.license,method:'internal screening only, not a point source',before:heza.rows,after:0}
    },coverage_by_ward:{},qa});
  for(const key of ['province','wards','population']){
    copyFileSync(base+L[key].file,tmp+L[key].file);
    L[key].before=L[key].count;
  }
  const pending=[], byWard={},firms=json(biz+'sites.geojson').features;
  for(const [code,c] of Object.entries(g.coverage)){
    for(const s of c.roads.shards)copyFileSync(dir+'/'+s.file,tmp+s.file);
    for(const s of c.poi.shards)pending.push(...json(dir+'/'+s.file).features);
    byWard[code]=c.roads;
    m.coverage_by_ward[code]={admin:1,population:1,osm:c.status,roads:c.roads.count,poi:c.poi.count,
      businesses:firms.filter(f=>f.properties.ward_code===code).length||null};
  }
  const output=(key,features,coverage,source_ids,before)=>{
    const file=key+'.geojson';
    write(tmp+file,JSON.stringify({type:'FeatureCollection',features})+'\n');
    L[key]={file,count:features.length,coverage,source_ids,before,sha256:sha(tmp+file)};
  };
  // Screen same-name pairs within each category, without assuming two branches are one.
  const hold=new Map(), bins=new Map();
  for(const f of pending){
    const name=f.properties.name?.normalize('NFC').toLowerCase().trim().replace(/\s+/gu,' ');
    if(!name)continue;
    const key=f.properties.category+'|'+name;
    const group=bins.get(key)??[];
    const [x,y]=f.geometry.coordinates;
    for(const other of group){
      const [a,b]=other.geometry.coordinates,d=111195*Math.hypot((x-a)*Math.cos(y*Math.PI/180),y-b);
      if(d>50)continue;
      const area=id=>!id.startsWith('node/');
      const [keep,review]=[f.id,other.id].sort((u,v)=>Number(area(v))-Number(area(u))||Number(u.split('/')[1])-Number(v.split('/')[1]));
      hold.set(review,{keep,review,meters:Math.round(d*100)/100});
    }
    group.push(f);bins.set(key,group);
  }
  assert.equal(hold.size,qa.warnings.same_name_within_50m);
  const points=pending.filter(f=>!hold.has(f.id));
  for(const [code,row] of Object.entries(m.coverage_by_ward))row.poi=points.filter(f=>f.properties.ward_code===code).length;
  m.sources.HP_HONG_PHAT.sha256=sha(biz+'hongphat.pdf');
  m.sources.HP_INDUSTRY={url:'https://cdn.haiphong.gov.vn/gov-hpg/6326/tintuc/2026/9/1.-gui-so-ban-nganh-de-xuat-cncl-dx.signed639252607610709129.pdf',date:'2026-12-18',sha256:sha(biz+'industry.pdf'),license:'internal reference only',
    method:'name and location review, OSM facility feature in same ward',before:306,after:10};
  m.sources.OSM_FULL.poi_review={rule:'same nonempty NFC lower-case name, same group within 50 m: hold one, prefer area then lower ID',pairs:[...hold.values()]};
  assert.equal(qa.manifest_sha256,'2f63df824682072f5ab85d5f6ee3b55d2434fcd53e24d53fdaffe9f5d54e0322');
  output('businesses',firms,'pilot',['OSM_PILOT','HP_HONG_PHAT','SITES','HP_ENV','GEM','OSM_FULL','HP_INDUSTRY'],{pbf_candidates:306,osm:3,facilities:7,plant_matches:9});
  output('poi',points,'osm_extract',['OSM_FULL'],g.counts.poi_before_dedup);
  L.poi.categories=Object.fromEntries(Object.entries(Object.groupBy(points,f=>f.properties.category)).map(([k,a])=>[k,a.length]));
  L.poi.types=Object.fromEntries(Object.entries(Object.groupBy(points,f=>f.id.split('/')[0])).map(([k,a])=>[k,a.length]));
  L.poi.before_vietnam=g.counts.poi_candidates_vn;
  L.poi.after_area_screen=qa.poi_output;
  L.roads={file:'wards',count:qa.roads_unique,before_vietnam:g.counts.road_candidates_vn,coverage:'osm_extract',
    source_ids:['OSM_FULL'],by_ward:byWard,sha256:hash('sha256',JSON.stringify(byWard)),digest_scope:'JSON.stringify(by_ward)'};
  for(const layer of Object.values(L))for(const id of layer.source_ids)assert(m.sources[id],id);
  write(tmp+'manifest.json',JSON.stringify(m)+'\n');
  console.log('Stage',tmp,checkLocal(tmp));
  if(process.argv.includes('--integrate')){
    mkdirSync(local,{recursive:true});
    for(const {file} of catalog(m))copyFileSync(tmp+file,local+file);
    copyFileSync(tmp+'manifest.json',local+'manifest.json');
    console.log('Integrated',checkLocal());
  }
}
if(import.meta.main){
  if(existsSync(clean20+'manifest.json'))console.log(checkClean20());
  if(existsSync(fill19+'manifest.json'))console.log(checkFill19());
  if(existsSync(full19+'manifest.json'))console.log(checkFull19());
  if(existsSync(review19+'manifest.json'))console.log(checkReview19());
  if(existsSync(target19+'manifest.json'))console.log(checkTarget19());
  if(existsSync(deep19+'manifest.json'))console.log(checkDeep19());
  if(existsSync(gap19+'manifest.json'))console.log(checkGap19());
  if(existsSync(ward18+'manifest.json'))console.log(checkWard18());
  if(process.argv[2] && process.argv[2]!=='--check')await prepare(process.argv[2]);
  else if(existsSync(local+'manifest.json')){
    console.log(checkLocal());
    if(existsSync(verified+'manifest.json'))console.log('Verified revision',checkLocal(verified));
    if(existsSync(expanded+'manifest.json'))console.log(checkExpanded());
    if(existsSync(sites1043+'manifest.json'))console.log(checkSites());
    if(existsSync(sites1136+'manifest.json'))console.log(check1136());
    if(existsSync(expand17+'manifest.json'))console.log(checkExpand17());
    if(existsSync(osm1218+'manifest.json'))console.log(check1218());
  }
  else {
    // Clean checkout: data/processed/local and data/staging are not tracked, but the release that
    // scripts/build.mjs publishes is. Check it (and its road overview) instead of only the pilot.
    console.log('No local release; checking tracked release');
    if(existsSync(osm1218+'manifest.json'))console.log(check1218());
    else if(existsSync(expand17+'manifest.json'))console.log(checkExpand17());
    else if(existsSync(sites1136+'manifest.json'))console.log(check1136());
    const {checkOverview,overview}=await import('./roads-overview.mjs');
    if(existsSync(overview+'manifest.json'))console.log('Road overview',checkOverview());
  }
}
