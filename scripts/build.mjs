import { readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { check } from './data/check.mjs';
import { overview, checkOverview } from './data/roads-overview.mjs';

import {existsSync} from 'node:fs';
import {clean20,checkClean20,catalog,checkLocal,local,verified,expanded,checkExpanded,sites1043,checkSites,sites1136,check1136,expand17,checkExpand17,osm1218,check1218,ward18,checkWard18,gap19,checkGap19,deep19,checkDeep19,target19,checkTarget19,review19,checkReview19,full19,checkFull19,fill19,checkFill19} from './data/local.mjs';

await check();
// Newest first: clean20 > fill19 > full19 > review19 > target19 > deep19 > gap19 > ward18 > osm1218 > expand17 > sites1136 > sites1043 > coverage1011 > verified. Each flag rolls back past newer ones.
const release=process.argv.includes('--v2')?local:
  !['--verified','--coverage1011','--sites1043','--sites1136','--expand17','--osm1218','--ward18','--gap19','--deep19','--target19','--review19','--full19','--fill19'].some(flag=>process.argv.includes(flag))&&existsSync(clean20+'manifest.json')?clean20:
  !['--verified','--coverage1011','--sites1043','--sites1136','--expand17','--osm1218','--ward18','--gap19','--deep19','--target19','--review19','--full19'].some(flag=>process.argv.includes(flag))&&existsSync(fill19+'manifest.json')?fill19:
  !['--verified','--coverage1011','--sites1043','--sites1136','--expand17','--osm1218','--ward18','--gap19','--deep19','--target19','--review19'].some(flag=>process.argv.includes(flag))&&existsSync(full19+'manifest.json')?full19:
  !['--verified','--coverage1011','--sites1043','--sites1136','--expand17','--osm1218','--ward18','--gap19','--deep19','--target19'].some(flag=>process.argv.includes(flag))&&existsSync(review19+'manifest.json')?review19:
  !['--verified','--coverage1011','--sites1043','--sites1136','--expand17','--osm1218','--ward18','--gap19','--deep19'].some(flag=>process.argv.includes(flag))&&existsSync(target19+'manifest.json')?target19:
  !['--verified','--coverage1011','--sites1043','--sites1136','--expand17','--osm1218','--ward18','--gap19'].some(flag=>process.argv.includes(flag))&&existsSync(deep19+'manifest.json')?deep19:
  !['--verified','--coverage1011','--sites1043','--sites1136','--expand17','--osm1218','--ward18'].some(flag=>process.argv.includes(flag))&&existsSync(gap19+'manifest.json')?gap19:
  !['--verified','--coverage1011','--sites1043','--sites1136','--expand17','--osm1218'].some(flag=>process.argv.includes(flag))&&existsSync(ward18+'manifest.json')?ward18:
  !['--verified','--coverage1011','--sites1043','--sites1136','--expand17'].some(flag=>process.argv.includes(flag))&&existsSync(osm1218+'manifest.json')?osm1218:
  !['--verified','--coverage1011','--sites1043','--sites1136'].some(flag=>process.argv.includes(flag))&&existsSync(expand17+'manifest.json')?expand17:
  !['--verified','--coverage1011','--sites1043'].some(flag=>process.argv.includes(flag))&&existsSync(sites1136+'manifest.json')?sites1136:
  !process.argv.includes('--verified')&&!process.argv.includes('--coverage1011')&&existsSync(sites1043+'manifest.json')?sites1043:
  !process.argv.includes('--verified')&&existsSync(expanded+'manifest.json')?expanded:
  existsSync(verified+'manifest.json')?verified:local;
// Use the tracked release when it exists. data/processed/local/ is gitignored, so gating on it
// made clean checkouts (e.g. CI/Vercel) fall back to the 4-bbox pilot roads.
const useLocal=!process.argv.includes('--pilot')&&existsSync(release+'manifest.json');
const root=useLocal?release:'data/processed/';
if(useLocal)console.log('Verified',root,root===clean20?checkClean20():root===fill19?checkFill19():root===full19?checkFull19():root===review19?checkReview19():root===target19?checkTarget19():root===deep19?checkDeep19():root===gap19?checkGap19():root===ward18?checkWard18():root===osm1218?check1218():root===expand17?checkExpand17():root===sites1136?check1136():root===sites1043?checkSites():root===expanded?checkExpanded():checkLocal(root));
const manifest = JSON.parse(await readFile(root+'manifest.json'));
const files = ['index.html','atlas.css','app.js','domain.js','views.js','icons.js','wemap.js','preview.js','navigation.js','searchbox.js','trip.js'];
const docs = ['data-quality-report.md','source-registry.md'];
const index = new Map(catalog(manifest).map(l=>[l.file,l]));
const layers=[...index.keys()];
if(root===expanded||root===sites1043||root===sites1136||root===expand17||root===osm1218||root===ward18||root===gap19||root===deep19||root===target19||root===review19||root===full19||root===fill19||root===clean20)files.push('CDLA-Permissive-2.0.txt');
for (const file of files.filter(f=>f.endsWith('.js'))) {
  execFileSync(process.execPath, ['--check', 'src/' + file]);
}
// Start from an empty data folder so files from an older release (e.g. pilot roads.geojson) never linger.
await rm('dist/data', {recursive:true, force:true});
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
// Optional city-wide main-road overview, derived from this exact release (parent hash checked).
// ward18 verifies every road shard and road metadata against osm1218.
const roadRoot=(root===ward18||root===gap19||root===deep19||root===target19||root===review19||root===full19||root===fill19||root===clean20)?osm1218:root;
const overviewParent=existsSync(overview+'manifest.json')&&JSON.parse(await readFile(overview+'manifest.json')).parent?.manifest_sha256;
if(useLocal&&manifest.layers.roads.file==='wards'&&overviewParent&&overviewParent!==createHash('sha256').update(await readFile(roadRoot+'manifest.json')).digest('hex'))
  console.log('Road overview skipped: built for another release (rerun node scripts/data/roads-overview.mjs for this one)');
else if(useLocal&&manifest.layers.roads.file==='wards'&&overviewParent){
  const info=checkOverview(roadRoot);
  await writeFile('dist/data/roads-main.geojson',await readFile(overview+'roads-main.geojson'));
  const meta=JSON.parse(await readFile(overview+'manifest.json'));
  if(root===ward18||root===gap19||root===deep19||root===target19||root===review19||root===full19||root===fill19||root===clean20)meta.parent={dir:root,revision:manifest.revision.id,manifest_sha256:createHash('sha256').update(await readFile(root+'manifest.json')).digest('hex')};
  await writeFile('dist/data/roads-overview.json',JSON.stringify(meta,null,2)+'\n');
  console.log('Road overview',info);
}
// Static hosting (e.g. Vercel) has no scripts/serve.mjs, so publish the browser key as config.json
// only when the build environment provides it. Never read .env here; a missing key keeps the
// WeMap SDK on its plain local style. Use only a WeMap key meant for browsers, restricted by domain.
await rm('dist/config.json',{force:true});
const browserKey=process.env.WEMAP_PUBLIC_TOKEN?.trim();
if(browserKey)await writeFile('dist/config.json',JSON.stringify({token:browserKey}));
console.log(browserKey?'config.json written from WEMAP_PUBLIC_TOKEN':'No WEMAP_PUBLIC_TOKEN at build: WeMap SDK will use the plain local style');
console.log('Build OK · dist/ · 6 layers · initial gzip estimate (excluding SDK, roads & docs):', bytes,'bytes');
