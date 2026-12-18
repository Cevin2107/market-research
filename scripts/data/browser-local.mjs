// Scoped loopback server for repeatable browser QA. Keep existing user servers untouched.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';
const env={...process.env,PORT:'4197',WEMAP_PUBLIC_TOKEN:''};
const server=spawn(process.execPath,['scripts/serve.mjs'],{env,windowsHide:true,stdio:['ignore','pipe','inherit']});
try{
  const ready=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>false),wait(6000,false,{ref:false})]);
  assert(ready,'loopback unavailable');
  const root='http://127.0.0.1:'+env.PORT;
  const m=await (await fetch(root+'/data/manifest.json')).json();
  for(const p of ['data/staging/business/heza-internal.xlsx','data/heza-pending.json','data/raw/company-address-candidates.csv',
      ...m.version===2?['data/roads.geojson','data/99999-roads-0.geojson']:[]]){
    assert.equal((await fetch(root+'/'+p)).status,404,p);
  }
  console.log('Loopback',m.version,'private paths blocked');
  const b=spawn(process.execPath,['tests/explorer.mjs'],{env,windowsHide:true,stdio:'inherit'});
  const [status]=await once(b,'exit');
  assert.equal(status,0);
}finally{
  if(server.exitCode===null)server.kill();
}
