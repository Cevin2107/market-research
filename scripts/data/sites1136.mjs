import {readFileSync as read,writeFileSync as write,copyFileSync,mkdirSync} from 'node:fs';
import {hash} from 'node:crypto';
import assert from 'node:assert/strict';
import {catalog,sites1043,checkSites} from './local.mjs';
import {intersects} from './check.mjs';
import {fold} from '../../src/domain.js';
const dir='data/processed/sites1136/',s='data/staging/sites1136/';
const json=p=>JSON.parse(read(p)), sha=p=>hash('sha256',read(p)), fc=p=>json(p).features;
const parent=sha(sites1043+'manifest.json');
assert.equal(parent,'cc3f016046ac5cef0edd7e128a64a1e3aa9b583ae2a1856d5b3baaf53c100075');
const m=json(sites1043+'manifest.json'),L=m.layers.businesses;
assert.equal(sha(sites1043+L.file),L.sha256);
const sites=fc(sites1043+L.file),wards=fc(sites1043+'wards.geojson');
const pois=[...fc(sites1043+'poi.geojson'),...fc(sites1043+'overture.geojson')];
checkSites();
const spatial=json(s+'spatial.json'), osm=s+'proposal-crosschecked-sites.geojson', meta=s+'atlas-huazhong-doson-campus-review.geojson';
assert.equal(sha(osm),spatial.osm);
assert.equal(sha(meta),spatial.meta);
const extra=fc(osm), [h]=fc(meta), cdla=fc(sites1043+L.review.file);
for(const f of extra){
 const p=f.properties;
 assert.equal(p.osm_url,'https://www.openstreetmap.org/'+f.id);
 assert.equal(p.source_license,'ODbL-1.0');
 assert(!spatial.held[f.id]);
 p.site_type=p.site_kind;
}
const hp=h.properties;
assert.equal(h.id,hp.source_feature_id);
assert.equal(hp.license,'CDLA-Permissive-2.0');
delete hp.qa;
Object.assign(hp,{site_type:hp.category,source_license:hp.license,dataset_release:hp.source_snapshot,overture_id:h.id});
const linked=f=>f.properties.existing_poi_id||f.properties.related_poi_id;
const distance=(f,g)=>{
 const [x,y]=f.geometry.coordinates,[u,v]=g.geometry.coordinates;
 const r=Math.PI/180;
 return 12742000*Math.asin(Math.sqrt(Math.sin((y-v)*r/2)**2+Math.cos(y*r)*Math.cos(v*r)*Math.sin((x-u)*r/2)**2));
};
const key=f=>fold(f.properties.name).replace(/[^a-z0-9]/g,'');
const index=[...sites,...cdla],links=new Set(index.map(linked).filter(Boolean)),checks=[];
for(const f of [...extra,h]){
 const p=f.properties,xy=f.geometry.coordinates;
 Object.assign(p,{coverage:'sample',operating_status:'unknown',position_accuracy_m:null,exclude_from_distinct_legal_entity_count:true});
 assert(f.geometry.type==='Point'&&xy.length===2&&xy.every(Number.isFinite));
 assert.deepEqual(wards.filter(w=>intersects(xy,w.geometry)).map(w=>w.id),[p.ward_code]);
 assert(p.verification&&p.name&&p.source_license&&(p.osm_url||p.coordinate_source_url)&&p.address_source_url);
 assert(!index.some(g=>g.id===f.id||key(g)===key(f)));
 const nearest=index.map(g=>({id:g.id,meters:distance(f,g)})).sort((a,b)=>a.meters-b.meters)[0];
 assert(nearest.meters>100,f.id);
 const link=p.existing_poi_id||p.related_poi_id;
 const near=pois.filter(g=>g.id===f.id||distance(f,g)<50||key(f)===key(g));
 if(link){
   assert.deepEqual(near.map(g=>g.id),[link]);
   assert(distance(f,near[0])<1);assert.equal(near[0].properties.ward_code,p.ward_code);
   assert(!links.has(link));links.add(link);
 }else assert.equal(near.length,0);
 assert(!Object.keys(p).some(k=>/phone|contact|email|tax_id|owner/.test(k)));
 checks.push({id:f.id,ward:p.ward_code,name:p.name,nearest,link,site_type:p.site_type});
 index.push(f);
}
assert.equal(links.size,9);
const rows=['ward_code,name,before,after,added,new_coverage,poi,linked_poi,combined_unique'],newWards=[];
for(const w of wards){
 const t=m.coverage_by_ward[w.id],before=t.businesses,here=index.filter(f=>f.properties.ward_code===w.id);
 const after=here.length,n=here.filter(f=>links.has(f.properties.existing_poi_id||f.properties.related_poi_id)).length;
 if(!before&&after)newWards.push(w.properties.name);
 Object.assign(t,{businesses:after||null,linked_poi:n,combined_unique:t.poi+after-n});
 rows.push([w.id,w.properties.name,before,t.businesses,after-(before||0),Number(!before&&!!after),t.poi,n,t.combined_unique].join(','));
}
const audit={parent,checked:'2026-12-18',before:139,after:index.length,wardsBefore:44,wardsAfter:44+newWards.length,newWards,links:links.size,combined:pois.length+index.length-links.size,checks};
write(s+'coverage-114.csv','\ufeff'+rows.join('\n')+'\n');
write(s+'qa.json',JSON.stringify(audit,null,2));
mkdirSync(dir);
for(const item of catalog(m))if(item.file!==L.file&&item.file!==L.review.file){
 assert.equal(sha(sites1043+item.file),item.sha256);
 copyFileSync(sites1043+item.file,dir+item.file);
}
copyFileSync(sites1043+'CDLA-Permissive-2.0.txt',dir+'CDLA-Permissive-2.0.txt');
function save(file,features){
 write(dir+file,JSON.stringify({type:'FeatureCollection',features})+'\n');
 return {file,count:features.length,sha256:sha(dir+file)};
}
Object.assign(L,save(L.file,[...sites,...extra]),{before:139,core_count:sites.length+extra.length,count:index.length,review:save('sites-cdla.geojson',[...cdla,h])});
L.source_ids.push('GAP_OSM','HUAZHONG');
m.sources.GAP_OSM={checked:audit.checked,snapshot:extra[0].properties.source_snapshot,sha256:spatial.osm,license:'ODbL-1.0',attribution:m.osm_attribution,urls:extra.map(f=>f.properties.osm_url),count:extra.length};
m.sources.HUAZHONG={checked:audit.checked,snapshot:hp.dataset_release,sha256:spatial.meta,license:hp.source_license,attribution:'Meta, Overture Maps Foundation',url:hp.source_url,gers:h.id,reference:hp.address_source_url,count:1};
m.revision={id:'hp-sites-20261218-1136',parent,checked:audit.checked,license_sha256:m.revision.license_sha256,sites:{before:139,after:index.length,wards_before:44,wards_after:audit.wardsAfter,linked_poi:links.size,combined_unique:audit.combined,coverage_sha256:sha(s+'coverage-114.csv'),audit_sha256:sha(s+'qa.json')}};
write(dir+'manifest.json',JSON.stringify(m)+'\n');
console.log(sha(dir+'manifest.json'),newWards,index.length,audit.combined);
