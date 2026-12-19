import test from 'node:test';
import assert from 'node:assert/strict';
import {nearby,directions,geocode} from '../src/navigation.js';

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
