import {hash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const dir='data/staging/business/';
const sources=JSON.parse(readFileSync(dir+'audit.json'));
const list=[...JSON.parse(readFileSync(dir+'screened.geojson')).features.map(f=>f.properties),...sources.held,...sources.pilot];
const out=[];
for (const rec of list) {
 const url=rec.address_source_url.split('#')[0];
 let result={url,date:'2026-12-18'};
 try {
  const r=await fetch(url,{signal:AbortSignal.timeout(20000)});
  const bytes=Buffer.from(await r.arrayBuffer());
  const pdf=url.endsWith('.pdf');
  const valid=r.ok&&(pdf ? bytes.subarray(0,5).toString()==='%PDF-' && bytes.subarray(-1024).includes('%%EOF') : r.headers.get('content-type')?.includes('html'));
  Object.assign(result,{status:r.status,bytes:bytes.length,content_type:r.headers.get('content-type'),valid_container:valid,sha256:valid?hash('sha256',bytes):null});
 } catch(e){ result.error=e.cause?.code||e.message; }
 out.push(result);
 console.log(result);
 writeFileSync(dir+'source-byte-check.json', JSON.stringify(out,null,2)+'\n');
}
