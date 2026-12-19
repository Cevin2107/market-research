import fs from 'node:fs';
import assert from 'node:assert/strict';
import {hash} from 'node:crypto';
import {target19 as base,checkTarget19,catalog,review19 as root,checkReview19} from './local.mjs';
const stage='data/staging/poi_review19/';
const json=p=>JSON.parse(fs.readFileSync(p)),sha=p=>hash('sha256',fs.readFileSync(p));
const write=(p,x)=>fs.writeFileSync(p,JSON.stringify(x)+'\n');
const m=json(base+'manifest.json'),parent=sha(base+'manifest.json');
assert.equal(parent,'2077ada704304d759c14da2962f52158b2c56ba5e6306ae81e3c8deb23f75d80');
checkTarget19();
const report=json(stage+'review.json'),added=report.records.filter(f=>f.status==='new entrance');
assert.equal(added.length,1);
const [e]=added;
assert.equal(e.id,'node/6474418794');
assert.deepEqual(e.wards,['11914']);
assert.deepEqual(e.xy,[106.9974369,20.7887703]);
assert.equal(e.tags.natural,'cave_entrance');
assert.equal(e.tags.entrance,'yes');
assert(e.matches.every(([d])=>d>80));
const P=m.layers.poi,fc=json(base+P.file),prior=m.revision;
assert(fc.features.some(f=>f.id==='node/7168777844'&&f.properties.category==='information'));
assert(!fc.features.some(f=>f.id===e.id));
fc.features.push({type:'Feature',id:e.id,geometry:{type:'Point',coordinates:e.xy},properties:{
 name:'Lối vào Động Trung Trang',category:'attraction',ward_code:'11914',source:'OpenStreetMap',
 osm_url:'https://www.openstreetmap.org/'+e.id,coverage:'osm_extract',coordinate_method:'osm_node',
 osm_primary_tag:'natural=cave_entrance',provider:'© OpenStreetMap contributors',source_license:'ODbL-1.0',
 source_snapshot:'2026-12-16',operating_status:'unknown',evidence_source_url:report.refs.cave.url,
 position_note:'OSM entrance=yes. Chưa xác minh quyền tiếp cận hoặc giờ mở cửa.'}});
assert(!fs.existsSync(root+'manifest.json'));
fs.mkdirSync(root,{recursive:true});
for(const {file} of catalog(m))if(file!==P.file)fs.copyFileSync(base+file,root+file);
fs.copyFileSync(base+'CDLA-Permissive-2.0.txt',root+'CDLA-Permissive-2.0.txt');
write(root+P.file,fc);
P.before=P.count;P.count++;P.osm_count++;P.types.node++;P.categories.attraction++;
P.sha256=sha(root+P.file);P.bytes=fs.statSync(root+P.file).size;
P.source_ids.push('REVIEW19');
m.sources.REVIEW19={checked:'2026-12-19',source_refs:['OSM_FULL'],license:'ODbL-1.0',identity:report.refs.cave.url,
 rule:'OSM entrance=yes and natural=cave_entrance. Distinct from geological information board node/7168777844. Access not verified.'};
const row=m.coverage_by_ward['11914'];row.poi++;row.osm_poi++;row.combined_unique++;
const csv=['ward_code,name,poi_before,poi_after,businesses_before,businesses_after,linked_poi,combined_before,combined_after,osm_poi,cdla_poi'];
for(const f of json(base+'wards.geojson').features){
 const r=m.coverage_by_ward[f.id],n=Number(f.id==='11914');
 csv.push([f.id,f.properties.name,r.poi-n,r.poi,r.businesses,r.businesses,r.linked_poi,r.combined_unique-n,r.combined_unique,r.osm_poi,r.overture_review].join(','));
}
fs.writeFileSync(stage+'coverage-114.csv','\ufeff'+csv.join('\n')+'\n');
write(stage+'audit.json',{parent,cases:17,existing:14,held:2,added:[e.id],review_sha256:sha(stage+'review.json'),raw_sha256:report.osm});
m.qa={...m.qa,poi_output:P.count,poi_types:P.types,categories:P.categories};
m.revision={id:'hp-review-20261219',parent,checked:'2026-12-19',license_sha256:prior.license_sha256,
 sites:{...prior.sites,before:prior.sites.after,combined_unique:prior.sites.combined_unique+1,coverage_sha256:sha(stage+'coverage-114.csv'),audit_sha256:sha(stage+'audit.json')},
 poi:{...prior.poi,before:P.before,after:P.count}};
write(root+'manifest.json',m);
console.log(checkReview19());