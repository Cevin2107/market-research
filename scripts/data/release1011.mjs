import {readFileSync as read,writeFileSync as write,copyFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {hash} from 'node:crypto';
import {intersects} from './check.mjs';
import {verified,verifiedHash,catalog} from './local.mjs';
const stage='data/staging/coverage1011/',dir='data/processed/coverage1011/';
const json=p=>JSON.parse(read(p)),sha=p=>hash('sha256',read(p));
const m=json(verified+'manifest.json'),L=m.layers;
assert.equal(sha(verified+'manifest.json'),verifiedHash);
const audit=json(stage+'poi-audit.json'),biz=json(stage+'biz/audit.json');
const wards=json(verified+'wards.geojson').features;
const osm=json(stage+'poi.geojson').features,ov=json(stage+'overture.geojson').features;
const sites=json(stage+'biz/businesses.geojson').features;
assert.equal(sha(stage+'biz/businesses.geojson'),'b002ccdabe2f3469cce1c562289380b87909c6b7f62007b378965f2c7a805c2b');
assert.deepEqual(sites.slice(0,30),json(verified+'businesses.geojson').features);
const all=[...osm,...ov];
for(const dataset of [all,sites]){
  assert.equal(new Set(dataset.map(f=>f.id)).size,dataset.length);
  for(const f of dataset){
    const p=f.properties,xy=f.geometry.coordinates;
    assert(f.geometry.type==='Point'&&xy.length===2&&xy.every(Number.isFinite));
    assert.deepEqual(wards.filter(w=>intersects(xy,w.geometry)).map(w=>w.id),[p.ward_code]);
    assert(!Object.keys(p).some(k=>/email|phone|contact|owner|profile_id|^sources$/.test(k)));
    assert(p.osm_url||p.coordinate_source_url||p.review_only);
  }
}
assert.deepEqual([osm.length,ov.length,sites.length],[2622,177,128]);
const by=(arr,fn)=>Object.fromEntries(Object.entries(Object.groupBy(arr,fn)).map(([k,v])=>[k,v.length]));
const rows=['code,name,admin_before,admin_after,population_before,population_after,road_parts_before,road_parts_after,poi_before,osm_after,overture_review,poi_after,sites_before,sites_after'];
for(const {id,properties:p} of wards){
  const t=m.coverage_by_ward[id],n=a=>a.filter(f=>f.properties.ward_code===id).length;
  const a=n(osm),b=n(ov),c=n(sites);
  rows.push([id,p.name,1,1,1,1,t.roads,t.roads,t.poi,a,b,a+b,t.businesses,c||null].join(','));
  Object.assign(t,{poi:a+b,osm_poi:a,overture_review:b,businesses:c||null});
}
write(stage+'wards.csv','\ufeff'+rows.join('\n')+'\n');
const cdla='CDLA-Permissive-2.0.txt';
const meta=(path,file,count)=>({file,count,sha256:sha(stage+path)});
m.sources.OVERTURE={license:'CDLA-Permissive-2.0',url:'https://docs.overturemaps.org/attribution/#places',release:'2026-12-16.0',attribution:'Overture Maps Foundation · Meta, Microsoft',review_only:true,zip_sha256:audit.zip_sha256,checked:'2026-12-18'};
m.sources.SITE_REVIEW={input:biz.source_sha256,dates:biz.source_dates,rights:'Internal only. URLs on individual features. No registry coordinates.'};
m.revision={id:'hp-coverage-20261218-1011',parent:verifiedHash,checked:'2026-12-18',poi:audit,sites:{baseline:30,mapped_input:90,additional_input:10,upgrades:2,net:98,after:128},ward_summary_sha256:sha(stage+'wards.csv'),license_sha256:sha(stage+'overture/'+cdla)};
L.poi={...meta('poi.geojson','poi.geojson',all.length),coverage:'osm_overture',before:1502,osm_count:osm.length,
  review:meta('overture.geojson','overture.geojson',ov.length),source_ids:['OSM_FULL','OVERTURE'],categories:by(all,f=>f.properties.category),types:by(all,f=>f.properties.review_only?'overture':f.id.split('/')[0])};
L.businesses={...meta('biz/businesses.geojson','businesses.geojson',sites.length),before:30,coverage:'sample',source_ids:[...L.businesses.source_ids,'SITE_REVIEW']};
mkdirSync(dir,{recursive:true});
for(const {file} of catalog(m)){
  const from=file==='businesses.geojson'?stage+'biz/':file==='poi.geojson'||file==='overture.geojson'?stage:verified;
  copyFileSync(from+file,dir+file);
}
copyFileSync(stage+'overture.geojson',dir+'overture.geojson');
copyFileSync(stage+'overture/'+cdla,dir+cdla);
write(dir+'manifest.json',JSON.stringify(m)+'\n');
console.log(sha(dir+'manifest.json'),Object.keys(L.poi.categories).length,JSON.stringify(m.sources.SITE_REVIEW).slice(0,750));
