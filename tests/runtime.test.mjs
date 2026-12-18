import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {normalize, loadLayer, countLabel, points} from '../src/domain.js'
import {esc,detail,legend} from '../src/views.js'
const source=path=>readFile('data/processed/'+path);
const spec=normalize(JSON.parse(await source('manifest.json')));
test('retry after HTTP failure and mismatched SHA, keeping other layers usable',async t=>{
  let fail=2;
  t.mock.method(globalThis,'fetch',async path=>{
    if(path.endsWith('/poi.geojson')&&fail>0)
      return fail--===2?new Response(null,{status:404}):new Response('bad file');
    return new Response(await source(path.slice(7)));
  });
  const data={};
  await assert.rejects(loadLayer('poi',spec.poi),/HTTP 404/);
  data.companies=await loadLayer('companies',spec.companies);
  await assert.rejects(loadLayer('poi',spec.poi),/checksum/);
  assert.equal(points(data,'companies',{}).matches.length,3);
  data.poi=await loadLayer('poi',spec.poi);
  assert.equal(points(data,'poi',{}).matches.length,163);
});
test('template safety, unknown populations and inactive legend keys',()=>{
  assert.equal(esc('<x onclick="">&'), '&lt;x onclick=&quot;&quot;&gt;&amp;');
  const s={data:{wards:{},population:{}},visible:{wards:false,population:true},errors:{},
    metric:'density_km2',ward:{id:'11948',properties:{name:'<unsafe>'}},pops:new Map(),filters:{}};
  assert.match(detail(s),/Chưa tính được/);
  assert.doesNotMatch(detail(s),/<unsafe>|0 người|NaN|Infinity/);
  assert.match(legend(s),/Người\/km²/);
  assert.doesNotMatch(legend(s),/Xã, phường/);
  assert.equal(countLabel(points(s.data,'companies',{},'11948')),'Chưa có dữ liệu');
});
test('roads are project segments and only explicit alleys are labeled',async()=>{
  const roads=JSON.parse(await source('roads.geojson'));
  const html=detail({data:{roads},roadKind:'alley',panel:'list',list:'roads'});
  assert.match(html,/65 đoạn đường/);
  assert.equal((html.match(/openstreetmap.org\/way/g)||[]).length,25);
});
