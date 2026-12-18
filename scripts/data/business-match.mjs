// Exact name screening for private review only. Do not infer site identity from a name.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
import {hash} from 'node:crypto';
const base='data/staging/business/', inputs=base+'heza-pending.json';
const file=process.argv[2]+'/business-candidates.json';
const sha=f=>hash('sha256',read(f));
assert.equal(sha(inputs),JSON.parse(read(base+'heza-summary.json')).internal_queue.sha256);
const candidates=JSON.parse(read(file)),groups=JSON.parse(read(inputs)).groups;
function key(s){
 return s.toLowerCase().normalize('NFC').replace(/[.,()\-]/g,' ').replace(/\s+/g,' ').trim()
  .replace(/^(?:công ty|cty) (?:tnhh |cổ phần |cp )?/,'').replace(/\bvn$/,'việt nam');
}
const matches=[];
for(const [i,g] of groups.entries()){
 const label=key(g.organization_label);
 if(label.length<5)continue;
 const refs=candidates.filter(f=>key(f.name)===label);
 if(refs.length)matches.push({group_index:i,source_rows:g.source_rows,ids:refs.map(r=>r.id),status:'name_only_not_geocoded'});
}
const result={sha256:{heza_groups:sha(inputs),osm_candidates:sha(file)},groups:groups.length,
  candidates:candidates.length,groups_with_name_match:matches.length,mapped:0,matches};
write(base+'match-internal.json',JSON.stringify(result,null,2)+'\n');
console.log('HEZA name matches for review',matches.length,'of',groups.length,'OSM candidates',candidates.length);
