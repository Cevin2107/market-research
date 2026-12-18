import {readFileSync,writeFileSync} from 'node:fs';
import {hash} from 'node:crypto';
const m=JSON.parse(readFileSync('data/staging/monitoring.json'));
const checks=[];
for(const [row,[x,y,url]] of Object.entries(m.gem)){
 try{
 const r=await fetch(url,{signal:AbortSignal.timeout(16000)});
 const raw=Buffer.from(await r.arrayBuffer());
 const body=raw.toString('utf8').replace(/<[^>]*>/g,' ');
 const valid=r.ok&&body.includes(x.toString())&&body.includes(y.toString());
 checks.push({url,row,status:r.status,bytes:raw.length,sha256:hash('sha256',raw),coordinates_found:valid});
 console.log(row,r.status,valid);
 }catch(e){console.warn(row,e.cause?.code||e.message)}
}
writeFileSync('data/staging/business/gem.json',JSON.stringify(checks,null,2)+'\n');
