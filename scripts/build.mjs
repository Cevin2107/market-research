import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { check } from './data/check.mjs';

import {existsSync} from 'node:fs';
import {catalog,checkLocal,local,verified,expanded,checkExpanded,sites1043,checkSites,sites1136,check1136,expand17,checkExpand17} from './data/local.mjs';

await check();
const useLocal=!process.argv.includes('--pilot')&&existsSync(local+'manifest.json');
const release=process.argv.includes('--v2')?local:
  !['--verified','--coverage1011','--sites1043','--sites1136'].some(flag=>process.argv.includes(flag))&&existsSync(expand17+'manifest.json')?expand17:
  !['--verified','--coverage1011','--sites1043'].some(flag=>process.argv.includes(flag))&&existsSync(sites1136+'manifest.json')?sites1136:
  !process.argv.includes('--verified')&&!process.argv.includes('--coverage1011')&&existsSync(sites1043+'manifest.json')?sites1043:
  !process.argv.includes('--verified')&&existsSync(expanded+'manifest.json')?expanded:
  existsSync(verified+'manifest.json')?verified:local;
const root=useLocal?release:'data/processed/';
if(useLocal)console.log('Verified',root,root===expand17?checkExpand17():root===sites1136?check1136():root===sites1043?checkSites():root===expanded?checkExpanded():checkLocal(root));
const manifest = JSON.parse(await readFile(root+'manifest.json'));
const files = ['index.html','atlas.css','app.js','domain.js','views.js','icons.js','wemap.js','preview.js'];
const docs = ['data-quality-report.md','source-registry.md'];
const index = new Map(catalog(manifest).map(l=>[l.file,l]));
const layers=[...index.keys()];
if(root===expanded||root===sites1043||root===sites1136||root===expand17)files.push('CDLA-Permissive-2.0.txt');
for (const file of files.filter(f=>f.endsWith('.js'))) {
  execFileSync(process.execPath, ['--check', 'src/' + file]);
}
await mkdir('dist/data', {recursive:true});
let bytes = 0;
for (const [base,list,target] of [['src/',files,''],['docs/data/',docs,''],[root, [...layers, 'manifest.json'], 'data/']]) {
  for (const file of list) {
    const buf = await readFile((file==='CDLA-Permissive-2.0.txt'?root:base) + file);
    if (layers.includes(file)) {
      const meta = index.get(file);
      if (createHash('sha256').update(buf).digest('hex') !== meta.sha256) throw Error(file);
    }
    await writeFile('dist/' + target + file,buf);
    if (!docs.includes(file) && !/(?:^|-)roads(?:-\d+)?\.geojson$/.test(file)) bytes += gzipSync(buf).length;
  }
}
console.log('Build OK · dist/ · 6 layers · initial gzip estimate (excluding SDK, roads & docs):', bytes,'bytes');
