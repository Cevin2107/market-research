import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {extname} from 'node:path';
import {parseEnv} from 'node:util';

async function browserKey(){
  if(process.env.WEMAP_PUBLIC_TOKEN !== undefined)return process.env.WEMAP_PUBLIC_TOKEN.trim();
  try {
    const config=parseEnv(await readFile(new URL('../.env',import.meta.url),'utf8'));
    return config.WEMAP_PUBLIC_TOKEN?.trim() || '';
  } catch { return ''; }
}
const port = Number(process.env.PORT ?? 4173);
const host = '127.0.0.1';
// Re-read the allow-list whenever dist/data/manifest.json changes, so a rebuild
// (e.g. pilot -> regional road shards) does not leave a running server serving 404s.
let allowedCache={mtime:-1,allowed:new Set()};
async function allowList(){
  const {mtimeMs}=await stat('dist/data/manifest.json');
  if(mtimeMs===allowedCache.mtime)return allowedCache.allowed;
  const allowed = new Set(['index.html','app.js','domain.js','views.js','icons.js','wemap.js','preview.js','navigation.js','atlas.css',
    'data-quality-report.md','source-registry.md','data/manifest.json',
    ...['province','wards','population','roads','poi','businesses'].map(id=>'data/'+id+'.geojson')]);
  const manifest=JSON.parse(await readFile('dist/data/manifest.json'));
  if(manifest.layers.businesses.review)allowed.add('data/sites-cdla.geojson');
  if(manifest.layers.poi.review){allowed.add('data/overture.geojson');allowed.add('CDLA-Permissive-2.0.txt');}
  if(manifest.version===2 && manifest.layers.roads.file==='wards'){
    allowed.delete('data/roads.geojson');
    allowed.add('data/roads-overview.json');allowed.add('data/roads-main.geojson');
    for(const entry of Object.values(manifest.layers.roads.by_ward)){
      for(const {file} of entry.shards){
        if(!/^\d{5}-roads-\d+\.geojson$/.test(file))throw Error('Invalid road shard');
        allowed.add('data/'+file);
      }
    }
  }
  allowedCache={mtime:mtimeMs,allowed};
  return allowed;
}
await allowList();
const mime = {'.txt':'text/plain','.html':'text/html','.js':'text/javascript','.css':'text/css','.md':'text/plain','.json':'application/json','.geojson':'application/geo+json'};
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  if (![host+':'+port,'localhost:'+port].includes(req.headers.host) || !['GET','HEAD'].includes(req.method)) {
    res.writeHead(403).end(); return;
  }
  const file = req.url.split('?')[0].slice(1) || 'index.html';
  if(file==='config.json') {
    if(req.headers['sec-fetch-site'] !== 'same-origin' || req.headers['x-atlas-config'] !== '1'){
      res.writeHead(403).end(); return;
    }
    res.writeHead(200,{'Content-Type':'application/json','Cross-Origin-Resource-Policy':'same-origin'});
    return res.end(JSON.stringify({token:await browserKey()}));
  }
  try {
    if (!(await allowList()).has(file)) throw Error();
    const body = await readFile('dist/'+file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]+'; charset=utf-8'});
    res.end(body);
  } catch {res.writeHead(404).end('Not found');}
}).listen(port,host,()=> console.log('Atlas · http://'+host+':'+port));
