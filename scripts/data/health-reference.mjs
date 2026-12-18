import fs from 'node:fs';
import {hash} from 'node:crypto';
const dir='data/staging/verified/health/';
fs.mkdirSync(dir,{recursive:true});
for(const slug of ['danh-sach-co-so-kham-chua-benh-tren-dia-ban-thanh-pho-2025','co-so-kham-chua-benh-trong-va-ngoai-cong-lap-khu-vuc-tay-hp','co-so-kham-chua-benh-bhyt-thoi-gian-truoc-va-sau-01-7-2025']){
const base='https://data.haiphong.gov.vn/api/3/action/package_show?id='+slug;
const m=(await(await fetch(base)).json()).result;
for(const r of m.resources){
console.log(r.url);
if(!r.url.startsWith('https://data.haiphong.gov.vn/')||!/xlsx$/i.test(r.url))continue;
const buf=Buffer.from(await(await fetch(r.url)).arrayBuffer());
if(buf[0]!==80)continue;
fs.writeFileSync(dir+r.id+'.xlsx',buf,{flag:'wx'});
fs.writeFileSync(dir+r.id+'.json',JSON.stringify({source:base,url:r.url,date:r.last_modified,checked:'2026-12-18',license:m.license_title||'internal only',sha256:hash('sha256',buf)}));
}}
