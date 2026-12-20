import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {normalize,loadLayer,search,groups,points,countLabel,thresholds} from '../src/domain.js';
import {detail,legend,layerPanel,sources} from '../src/views.js';
const port=45000+process.pid%9000, origin='http://127.0.0.1:'+port+'/';
const server=spawn(process.execPath,['scripts/serve.mjs'],{windowsHide:true,stdio:['ignore','pipe','inherit'],env:{...process.env,PORT:String(port),WEMAP_PUBLIC_TOKEN:''}});
const http=globalThis.fetch,requests=[];
try{
  assert(await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>false)]));
  const m=await (await http(origin+'data/manifest.json')).json(),spec=normalize(m);
  const current={'hp-clean-20261220':'clean20','hp-fill-20261219':'fill19','hp-full-20261219':'full19','hp-review-20261219':'poi_review19','hp-target-20261219':'target19','hp-deep-20261219':'deep19','hp-gap-20261219':'gap19','hp-ward-20261218-18':'ward18','hp-osm-20261218-1218':'osm1218','hp-expand-20261218-17':'expand17'}[m.revision.id]??'sites1136';
  assert.deepEqual(m,JSON.parse(readFileSync('data/processed/'+current+'/manifest.json')));
  globalThis.fetch=(path,options)=>{requests.push(path);return http(new URL(path,origin),options)};
  const data={},visible={},filters={companies:'',poi:''};
  for(const k of ['province','wards','population','poi','companies']){
    data[k]=await loadLayer(k,spec[k]);visible[k]=true;
  }
  assert.equal(data.companies.features.length,m.layers.businesses.count);
  assert.equal(data.poi.features.length,m.layers.poi.count);
  assert(!requests.some(p=>p.includes('roads')));
  const ward=search(data.wards.features,'Hai Duong')[0];
  assert.equal(ward.id,'10525');
  const s={ward,data,visible,spec,filters,metric:'population',pops:new Map(data.population.features.map(f=>[f.id,f])),
    wards:new Map(data.wards.features.map(f=>[f.id,f])),errors:{},pending:{},local:true};
  assert.match(detail(s),/51.522 người/);
  assert(sources(s).includes(new Intl.NumberFormat('vi-VN').format(m.layers.businesses.count)+' điểm cơ sở'));
  assert.match(layerPanel(s),/Nha khoa/);
  assert.match(legend(s),/Người · 2025/);s.metric='density_km2';assert.match(legend(s),/Người\/km²/);
  for(const k of Object.keys(spec.poi.categories)){
    assert(groups[k]);filters.poi=k;assert.equal(points(data,'poi',filters).matches.length,spec.poi.categories[k]);
  }
  if(!m.coverage_by_ward['11948'].businesses)assert.equal(countLabel(points(data,'companies',filters,'11948')),'Chưa khảo sát');
  assert.equal((await loadLayer('roads',spec.roads,ward.id)).features.length,414);
  assert.deepEqual(requests.filter(p=>p.includes('roads')),['./data/10525-roads-0.geojson']);
  for(const path of ['data/staging/deep19/refs.txt','data/staging/deep19/screen.json','data/staging/gap19/all.ndjson','data/staging/gap19/matches.txt','data/staging/ward18/audit.json','data/staging/ward18/coverage-114.csv','data/staging/osm1218/fetch-log.json','data/staging/osm1218/raw/10525.json','osm1218/coverage-114.csv','data/processed/osm1218/coverage-114.csv','data/staging/expand17/audit.json','data/staging/expand17/coverage-114.csv','data/staging/sites1136/qa.json','data/staging/sites1136/coverage-114.csv','data/staging/sites1043/qa.json','data/staging/sites1043/hongtri/1.pdf','sites1043/coverage-114.csv','data/staging/coverage1011/biz/audit.json','data/staging/coverage1011/osm.geojson','data/roads.geojson','data/staging/verified/heza/private-heza-pending.json','data/staging/verified/reference-audit.json'])
    assert.equal((await http(origin+path)).status,404);
  const report={date:new Date(),revision:m.revision.id,requests,groups:Object.keys(spec.poi.categories).length,pass:true,browser:false};
  mkdirSync('data/staging/'+current,{recursive:true});writeFileSync('data/staging/'+current+'/http.json',JSON.stringify(report,null,2));console.log(report);
}finally{globalThis.fetch=http;server.kill();}

