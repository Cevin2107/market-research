import test from 'node:test';
import assert from 'node:assert/strict';
import {groups,themes,ids} from '../src/domain.js';
import {stepText,distanceLabel,directions,geocode} from '../src/navigation.js';
import {layerPanel,legend} from '../src/views.js';

test('route steps read as Vietnamese, without doubled words or English ferry text',()=>{
 for(const [from,to] of [
  ['Tại vòng xoay, rẽ lối rẽ 2 vào đường Đường Đà Nẵng','Tại vòng xoay, đi theo lối ra thứ 2 vào Đường Đà Nẵng'],
  ['Tại vòng xoay, rẽ lối rẽ 5 vào đường Phố Lê Lai','Tại vòng xoay, đi theo lối ra thứ 5 vào Phố Lê Lai'],
  ['Tại vòng xoay, rẽ lối rẽ 2 vào đường ĐT.356','Tại vòng xoay, đi theo lối ra thứ 2 vào ĐT.356'],
  ['Attention, take ferry (Hải Phòng - Bach Long Vi)','Lên phà Hải Phòng - Bạch Long Vĩ'],
  ['Attention, take ferry','Lên phà'],
  ['Leave ferry and tiếp tục đến ĐT.356','Rời phà, tiếp tục đến ĐT.356'],
  ['Ở bên phải vào Đường Đình Vũ','Đi về bên phải vào Đường Đình Vũ'],
  // Names that are not a kind of road keep the word before them.
  ['Rẽ trái vào đường Lê Lợi','Rẽ trái vào đường Lê Lợi'],
  ['Rẽ trái vào đường Phố Nối','Rẽ trái vào Phố Nối'],
  ['Rẽ trái vào đường Cầuvồng','Rẽ trái vào đường Cầuvồng'],
  ['Rẽ phải','Rẽ phải']])assert.equal(stepText(from),to);
});
test('a ferry is named in the route summary',async t=>{
 const reply=text=>async()=>Response.json({paths:[{distance:1234,time:60000,points:{coordinates:[[106.6,20.8],[106.7,20.9]]},instructions:[{text,sign:0,distance:3}]}]});
 const go=()=>directions({xy:[106.6,20.8]},{xy:[106.7,20.9]},'test',new AbortController().signal);
 t.mock.method(globalThis,'fetch',reply('Attention, take ferry (A)'));assert.equal((await go()).ferry,true);
 globalThis.fetch=reply('Rẽ trái');assert.equal((await go()).ferry,false);
});
test('short and near-kilometre distances have sensible labels',()=>{
 assert.deepEqual([3,104,994,995,999,1000,1234].map(distanceLabel),['10 m','100 m','990 m','1 km','1 km','1 km','1,2 km']);
});
test('a search without letters or digits never reaches WeMap',async t=>{
 const call=t.mock.method(globalThis,'fetch',async()=>{throw Error('called');});
 assert.deepEqual(await geocode('😀 !!!','test',new AbortController().signal),[]);
 assert.equal(call.mock.callCount(),0);
});
test('every kind of place sits under exactly one heading, in Vietnamese order',()=>{
 const all=Object.values(themes).flat();
 assert.deepEqual([...all].sort(),Object.keys(groups).sort());
 const s={visible:{poi:true},errors:{},pending:{},filters:{poi:'cafe',companies:''},wards:new Map(),data:{poi:{features:[]}},metric:'population',
  spec:Object.fromEntries(ids.map(id=>[id,{count:1,...(id==='poi'&&{categories:{cafe:1234,bar:2,bank:5}})}]))};
 const html=layerPanel(s);
 assert.match(html,/<optgroup label="Ăn uống"><option value="bar" >Quán bar \(2\)<\/option><option value="cafe" selected>Quán cà phê \(1\.234\)<\/option><\/optgroup>/);
 assert.equal(html.split('<optgroup').length-1,2,'empty headings are left out');
 s.ward={id:'1',properties:{name:'A'}};
 assert.doesNotMatch(layerPanel(s),/Quán bar \(/,'city-wide counts are not shown for one ward');
});
test('main roads appear in the legend before a ward is chosen',()=>{
 const s={visible:{roads:true},errors:{},data:{roadsMain:{features:[]}},metric:'population',status:'ready'};
 assert.match(legend(s),/Đường chính/);assert.doesNotMatch(legend(s),/Ngõ, ngách/);
});
