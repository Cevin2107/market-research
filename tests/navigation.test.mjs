import test from 'node:test';
import assert from 'node:assert/strict';
import {nearby,directions,geocode,distinct,wardAt,durationLabel} from '../src/navigation.js';

test('accent folding, rail alias, branches and business addresses',()=>{
  const point=(name,lon,category,address)=>({geometry:{coordinates:[lon,20.85]},properties:{name,category,address}});
  const s={wards:new Map(),data:{poi:{features:[point('Hải Phòng',106.7,'rail_station'),point('ABC',106.6),point('ABC',106.5)]},companies:{features:[point('Công ty D',106.3,null,'72 Đường A')]}}};
  assert.equal(nearby(s,'ga hai phong')[0].name,'Ga Hải Phòng');
  assert.equal(new Set(nearby(s,'ABC').map(x=>x.address)).size,2);
  assert.equal(nearby(s,'72 duong a')[0].name,'Công ty D');
});
test('WeMap request order, geometry, invalid routes and denied search',async t=>{
  const signal=new AbortController().signal;
  const a={xy:[106.6,20.8]},b={xy:[106.7,20.9]};
  const line=[a.xy,[106.65,20.83],b.xy];
  const mock=t.mock.method(globalThis,'fetch',async url=>{
    const params=new URL(url).searchParams;
    assert.deepEqual(params.getAll('point'),['20.8,106.6','20.9,106.7']);
    assert.equal(params.get('profile'),'car');
    return Response.json({paths:[{distance:1200,time:90000,points:{coordinates:line}}]});
  });
  assert.deepEqual((await directions(a,b,'test',signal)).line,line);
  mock.mock.mockImplementation(async()=>Response.json({paths:[]}));
  await assert.rejects(directions(b,a,'test',signal));
  mock.mock.mockImplementation(async()=>new Response('',{status:403}));
  await assert.rejects(geocode('Ga Hải Phòng','test',signal),/403/);
});

const square=(id,name,x)=>({id,properties:{name,ward_code:id},geometry:{type:'Polygon',coordinates:[[[x,20],[x+.5,20],[x+.5,21],[x,21],[x,20]]]}});
const wards=new Map([square('10001','Phường Một',106),square('10002','Phường Hai',106.5)].map(f=>[f.id,f]));
test('Atlas search matches words in any order, categories, wards and common abbreviations',()=>{
  const poi=(name,category,address,ward_code,lon=106.6)=>({geometry:{coordinates:[lon,20.85]},properties:{name,category,address,ward_code}});
  const s={wards,data:{poi:{features:[poi('Nhà thuốc Việt Tiệp','pharmacy','Ngõ 2','10001'),
    poi('Bệnh viện Hữu nghị Việt Tiệp','hospital','1 Nhà Thương','10002'),poi('Techcombank','bank','5 Trần Phú','10002')]},companies:{features:[]}}};
  assert.equal(nearby(s,'bệnh viện việt tiệp')[0].name,'Bệnh viện Hữu nghị Việt Tiệp');
  assert.equal(nearby(s,'bv viet tiep')[0].name,'Bệnh viện Hữu nghị Việt Tiệp');
  assert.deepEqual(nearby(s,'ngân hàng phường hai').map(x=>x.name),['Techcombank']);
  assert.deepEqual(nearby(s,'106'),[],'coordinates are not searchable text');
  // Ward names that arrive after the first search must not be missed.
  const late={wards:new Map(),data:s.data};nearby(late,'techcombank');late.wards=wards;
  assert.equal(nearby(late,'tran phu phuong hai').length,1);
});
test('the same place is listed once, branches and unmatched places stay',()=>{
  const at=(name,lon)=>({name,xy:[lon,20.85]});
  assert.equal(distinct([at('Chợ Sắt',106.67),at('CHO SAT',106.6702),at('Chợ Sắt',106.7)]).length,2);
  assert.deepEqual(distinct([at('Chợ Sắt',106.67),at('Chợ Cột Đèn',106.67)],[at('Chợ Sắt',106.6701)]).map(x=>x.name),['Chợ Cột Đèn']);
});
test('current ward comes from Atlas boundaries',()=>{
  assert.equal(wardAt([106.7,20.5],wards).id,'10002');
  assert.equal(wardAt([108,20.5],wards),null);
});
test('WeMap autocomplete first, city only, Search v2 as backup',async t=>{
  const signal=new AbortController().signal,calls=[];
  const feature=(name,region,lon)=>({geometry:{coordinates:[lon,20.5]},properties:{name,region,street:'Hoàng Diệu',housenumber:'18'}});
  let first=()=>Response.json({features:[feature('Kho A','Hai Phong',106.7),feature('Kho B','Ha Noi',105.8)]});
  t.mock.method(globalThis,'fetch',async url=>{
    const u=new URL(url);calls.push(u.pathname);
    if(u.pathname.includes('geocode-1'))return first();
    return Response.json([{name:'Kho C',display_name:'Kho C, Phố X, Thành phố Hải Phòng',lat:'20.5',lon:'106.2'}]);
  });
  assert.deepEqual(await geocode('kho','test',signal,wards),[{kind:'wemap',name:'Kho A',xy:[106.7,20.5],ward:'10002',local:true,address:'18 Hoàng Diệu · Phường Hai'}]);
  assert.deepEqual(calls,['/geocode-1/autocomplete']);
  for(const reply of [()=>Response.json({features:[]}),()=>new Response('',{status:503})]){
    first=reply;calls.length=0;
    assert.equal((await geocode('kho','test',signal,wards))[0].name,'Kho C');
    assert.deepEqual(calls,['/geocode-1/autocomplete','/v2/geocode-2/search']);
  }
  first=()=>new Response('',{status:401});calls.length=0;
  await assert.rejects(geocode('kho','test',signal,wards),/401/);
  assert.equal(calls.length,1,'a refused key is not retried');
});
test('route steps and readable durations',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({paths:[{distance:1234,time:3900000,points:{coordinates:[[106.6,20.8],[106.7,20.9]]},
    instructions:[{text:'Rẽ trái',sign:-2,distance:104},{text:'Kết thúc!',sign:4,distance:0}]}]}));
  const r=await directions({xy:[106.6,20.8]},{xy:[106.7,20.9]},'test',new AbortController().signal);
  assert.deepEqual([r.distance,r.duration,r.steps],['1,2 km','1 giờ 5 phút',[{text:'Rẽ trái',distance:'100 m'},{text:'Đến nơi',distance:''}]]);
  assert.equal(durationLabel(7200000),'2 giờ');
});
test('directions are separate from the header search',async()=>{
  const {readFileSync}=await import('node:fs');
  const html=readFileSync('src/index.html','utf8'),lookup=html.slice(html.indexOf('id="lookup"'),html.indexOf('<nav'));
  assert.doesNotMatch(lookup,/Chỉ đường/);
  assert.match(html,/data-act="directions" aria-controls="trip"/);
  assert.match(html,/<aside hidden id="trip"/);
});
test('repeated points of one house are one result, other wards stay',async t=>{
  const f=(name,lon)=>({geometry:{coordinates:[lon,20.5]},properties:{name,region:'Hai Phong'}});
  t.mock.method(globalThis,'fetch',async()=>Response.json({features:[f('18 Hoàng Diệu',106.7),f('18 Phố Hoàng Diệu',106.703),f('18 Hoàng Diệu',106.2),f('18/13 Hoàng Diệu',106.7)]}));
  assert.deepEqual((await geocode('18 hoang dieu','test',new AbortController().signal,wards)).map(x=>x.name+x.ward),['18 Hoàng Diệu10002','18 Hoàng Diệu10001','18/13 Hoàng Diệu10002']);
});
test('a kind of place plus an area finds that kind, not names holding the same letters',()=>{
  const at=(id,name,category,lon)=>({id,geometry:{type:'Point',coordinates:[lon,20.85]},properties:{name,category,ward_code:'1'}});
  const s={wards:new Map([['1',{id:'1',properties:{name:'Phường Lê Chân'}}]]),filters:{},
    data:{poi:{features:[at('a','Công An Quận Lê Chân','government_office',106.68),at('b','Cơm Bà Tý','restaurant',106.69),at('c','Da Liễu Y Khoa','clinic',106.7),at('d','Răng Xinh','dentist',106.71)]},companies:{features:[]}}};
  assert.equal(nearby(s,'quán ăn lê chân')[0].name,'Cơm Bà Tý');
  assert.equal(nearby(s,'nha khoa lê chân')[0].name,'Răng Xinh');
  assert.equal(nearby(s,'công an quận lê chân')[0].name,'Công An Quận Lê Chân');
});
