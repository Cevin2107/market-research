// Assemble an internal revision. Never mutate the locked local snapshot.
import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync} from 'node:fs';
import {hash} from 'node:crypto';
import assert from 'node:assert/strict';
import {local,catalog,checkLocal} from './local.mjs';
import {intersects} from './check.mjs';
const stage='data/staging/verified/', out='data/processed/verified/';
const json=p=>JSON.parse(read(p)),sha=p=>hash('sha256',read(p));
const parent=sha(local+'manifest.json');
assert.equal(parent,'a3db5755f6077333e61d6e59444795198c88bc25a711f45596a7ac86a710c3fc');
checkLocal();
const m=json(local+'manifest.json'), L=m.layers;
const wards=json(local+'wards.geojson').features;
const city=json(local+'province.geojson').features[0];
const newGroups=['kindergarten','college','university','doctors','dentist'];
const denied=/viện nghiên cứu|chợ vàng|trung tâm công nghệ phần mềm|KTX |nhà VHTN|tiểu học|BS Long|^bác sĩ|^phòng khám nhi$|^trường (mẫu giáo|mầm non)$|^tho ngoc$|^trường bồi dưỡng|^happy school/i;
const counts=xs=>Object.fromEntries(Object.entries(Object.groupBy(xs,x=>x)).map(([k,v])=>[k,v.length]));
const audit={};
const data={};
for(const [key,dir,digest] of [
  ['poi','amenities','be4a5c3912b2292847b1183fe727970f3abaa49fdd307c2a75bcff25fc6b8101'],
  ['businesses','companies','623cc3b988f22222e43c5e7926305f1fce0938b5460460512d7ccae89e39b94b']
]){
  const layer=L[key], fc=json(local+layer.file), file=stage+dir+'/additions.geojson';
  assert.equal(sha(file),digest);
  const candidates=json(file).features;
  const hold={},added=[];
  for(const f of candidates){
    const {id,properties:p,geometry:g}=f, xy=g.coordinates;
    assert.equal(g.type,'Point');
    assert(xy.length===2&&xy.every(Number.isFinite)&&xy[0]>106&&xy[0]<108&&xy[1]>20&&xy[1]<22);
    assert.deepEqual(wards.filter(w=>intersects(xy,w.geometry)).map(w=>w.id),[p.ward_code]);
    assert.equal(p.osm_url,'https://www.openstreetmap.org/'+id);
    assert(!fc.features.some(a=>a.id===id));
    if(key==='poi'){
      assert(newGroups.includes(p.category));
      if(!p.name||denied.test(p.name)){hold[id]='missing, ambiguous, personal or conflicting label';continue;}
      if(['way/241065221','node/12074745385','node/2495831897','node/2495832003','node/2490798799'].includes(id)){hold[id]='possible campus duplicate';continue;}
      if(fc.features.some(a=>a.properties.name?.toLowerCase()===p.name.toLowerCase()||
        Math.hypot(a.geometry.coordinates[0]-xy[0],a.geometry.coordinates[1]-xy[1])<0.0001)){
        hold[id]='same name or within 0.0001 degrees'; continue;
      }
    }else{
      if(!id.startsWith('way/')){hold[id]='address node only';continue;}
      assert(intersects(xy,city.geometry)&&p.coordinate_method==='osm_polygon_point_on_surface');
      p.position_note+=' Chưa xác nhận tư cách pháp nhân hoặc trạng thái hoạt động.';
      if(p.source_row===177)p.position_note+=' Địa chỉ nguồn chỉ đến cấp phường.';
      if(p.source_row===139)p.position_note+=' Hồng Bàng trong hồ sơ có thể là tên quận cũ.';
      p.operating_status='unknown';p.entity_type='site';
    }
    added.push(id);fc.features.push(f);
  }
  audit[key]={before:layer.count,candidates:candidates.length,input_sha256:digest,added,hold,after:fc.features.length};
  layer.count=fc.features.length;
  if(key==='poi'){
    layer.categories=counts(fc.features.map(f=>f.properties.category));
    layer.types=counts(fc.features.map(f=>f.id.split('/')[0]));
    m.sources.OSM_FULL.poi.amenity.push(...newGroups);
  }
  for(const [code,row] of Object.entries(m.coverage_by_ward)){
    const n=fc.features.filter(f=>f.properties.ward_code===code).length;
    row[key]=n|| (key==='poi'?0:null);
  }
  data[layer.file]=JSON.stringify(fc)+'\n';
  layer.sha256=hash('sha256',data[layer.file]);
  console.log(key,layer.count,Object.values(m.coverage_by_ward).filter(r=>r[key]>0).length,layer.categories);
}
m.revision={id:'hp-verified-20261218',parent,scope:'Additional OSM amenity extraction 112 records, one duplicate held before candidate screening. 306 industrial candidates, 5 reviewed for addition. HP_INDUSTRY internal reference only.',checked:'2026-12-18',audit,
  rule:'Internal only. Add named OSM amenities after point/area and label review. Industrial sites use point on named OSM area checked against HP_INDUSTRY. Unknown operating status. Initial QA fields refer to original extraction.'};
mkdirSync(out,{recursive:true});
for(const {file} of catalog(m)){
  if(data[file])write(out+file,data[file]);else copyFileSync(local+file,out+file);
}
write(out+'manifest.json',JSON.stringify(m)+'\n');
console.log('Manifest SHA',sha(out+'manifest.json'));
