// Recover an interrupted 16 Dec 2026 transfer. No overwrites, immutable ETag and bounded ranges.
import fs from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const name='vietnam-261216.osm.pbf', base='data/staging/geofabrik/2026-12-16/'+name;
const url='https://download.geofabrik.de/asia/vietnam/'+name;
const size=335823425,etag='"14044241-662c912564496"';
const prefix=base+'.download';
assert(!fs.existsSync(base));
const offset=fs.statSync(prefix).size;
assert(offset>0&&offset<size);
const length=Math.ceil((size-offset)/4);
const parts=[prefix];
async function get(start,end,file){
  for(let attempt=0;attempt<4;attempt++){
    const from=start+(fs.existsSync(file)?fs.statSync(file).size:0);
    if(from===end+1)return;
    assert(from<=end);
    const r=await fetch(url,{headers:{Range:'bytes='+from+'-'+end,'If-Match':etag}});
    assert.equal(r.status,206);
    assert.equal(r.headers.get('content-range'),'bytes '+from+'-'+end+'/'+size);
    assert.equal(r.headers.get('etag'),etag);
    try{await pipeline(r.body,fs.createWriteStream(file,{flags:'a'}));}catch(err){console.warn(err.message);}
    if(fs.statSync(file).size===end-start+1)return;
  }
  throw Error('range incomplete');
}
const requests=[];
for(let i=offset;i<size;i+=length){
  const file=base+'.from-'+i;
  parts.push(file);
  requests.push(get(i,Math.min(size,i+length)-1,file));
}
await Promise.all(requests);
assert.equal(fs.statSync(prefix).size,offset);
const md5=createHash('md5'),sha=createHash('sha256');
async function *combine(){
 for(const file of parts)for await(const buf of fs.createReadStream(file)){md5.update(buf);sha.update(buf);yield buf;}
}
const temp=base+'.assembled';
await pipeline(combine(),fs.createWriteStream(temp,{flags:'wx'}));
assert.equal(fs.statSync(temp).size,size);
const digest=md5.digest('hex');
assert.equal(digest,'aaf74f5d08effd2d339c665270e5a56d');
assert.equal(fs.readFileSync(base+'.md5','ascii').trim().split(/\s+/)[0],digest);
fs.linkSync(temp,base);
console.log('Verified',size,digest,sha.digest('hex'));
