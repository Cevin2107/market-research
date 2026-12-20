import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {request as raw} from 'node:http';
import {gunzipSync} from 'node:zlib';
import {clean20,checkClean20} from '../scripts/data/local.mjs';
import {download} from '../src/domain.js';
const json=p=>JSON.parse(readFileSync(p)),skip=!existsSync(clean20+'manifest.json');
test('clean20 only corrects hp-fill and leaves no known bad row',{skip},()=>{
 checkClean20();
 const m=json(clean20+'manifest.json'),of=f=>json(clean20+f+'.geojson').features;
 for(const t of Object.values(m.coverage_by_ward))assert(t.poi>0);
 const poi=[...of('poi'),...of('overture')],sites=[...of('businesses'),...of('sites-cdla')];
 for(const {id,properties:p} of poi){
  const n=(p.name||'').normalize('NFC').toLowerCase();
  if(['hospital','clinic','healthcare'].includes(p.category))assert(!/thú y/u.test(n),id);
  if(p.category==='school')assert(!/mầm non|mẫu giáo/u.test(n)||/tiểu học/u.test(n),id);
 }
 for(const {id,properties:p} of [...poi,...sites]){
  assert(!/^[0-9a-f]{12,}$/i.test(p.address||'')&&!/\ufffd/.test(p.address||''),id);
  assert(!/\s\d{7}$/.test(p.name||''),id);
 }
 for(const {id,properties:p} of sites)assert(p.source_license||p.license,id);
 assert.equal(new Set(poi.filter(f=>f.properties.category==='post_office').map(f=>f.properties.ward_code)).size,114);
});
const reply=(chunks,gap,signal)=>({ok:true,body:new ReadableStream({async start(c){
 signal.addEventListener('abort',()=>c.error(signal.reason));
 for(const x of chunks){await new Promise(r=>setTimeout(r,gap));if(signal.aborted)return;c.enqueue(Uint8Array.of(x));}
 c.close();
}})});
test('a slow layer finishes, a stalled or cancelled one stops',async t=>{
 const web=globalThis.fetch;t.after(()=>{globalThis.fetch=web;});
 globalThis.fetch=async(p,o)=>reply([1,2,3,4,5,6],40,o.signal);
 assert.deepEqual([...await download('x',undefined,150)],[1,2,3,4,5,6]); // 240 ms in total, longer than the idle limit
 globalThis.fetch=async(p,o)=>reply([1,2],400,o.signal);
 await assert.rejects(download('x',undefined,60),{name:'TimeoutError'});
 const stop=new AbortController();setTimeout(()=>stop.abort(),30);
 await assert.rejects(download('x',stop.signal,5000),{name:'AbortError'});
 globalThis.fetch=async()=>({ok:false,status:503});
 await assert.rejects(download('x'),/503/);
});
test('the local server compresses layers only for clients that accept gzip',{skip:!existsSync('dist/data/manifest.json')},async t=>{
 const port=54000+process.pid%9000,server=spawn(process.execPath,['scripts/serve.mjs'],{stdio:['ignore','pipe','inherit'],env:{...process.env,PORT:String(port),WEMAP_PUBLIC_TOKEN:''}});
 t.after(()=>server.kill());
 await once(server.stdout,'data');
 const get=accept=>new Promise((done,fail)=>raw({host:'127.0.0.1',port,path:'/data/wards.geojson',headers:accept?{'Accept-Encoding':accept}:{}},r=>{
  const parts=[];r.on('data',x=>parts.push(x)).on('end',()=>done({type:r.headers['content-encoding'],body:Buffer.concat(parts)}));}).on('error',fail).end());
 const file=readFileSync('dist/data/wards.geojson');
 for(const accept of [undefined,'br','gzip;q=0']){const r=await get(accept);assert.equal(r.type,undefined);assert(r.body.equals(file));}
 for(const accept of ['gzip','br, gzip;q=0.5']){const r=await get(accept);assert.equal(r.type,'gzip');assert(gunzipSync(r.body).equals(file));assert(r.body.length<file.length/2);}
});
