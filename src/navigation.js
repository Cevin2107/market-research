import {fold,pointIds} from './domain.js';

const valid=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
const index=new WeakMap();
export function place(f,s){
  const p=f.properties, xy=f.geometry.coordinates;
  const name=(p.category==='rail_station'&&!/^ga /i.test(p.name)?'Ga ':'')+(p.name||p.address||'Chưa rõ tên');
  const address=[p.address,s.wards.get(p.ward_code)?.properties.name,xy.map(x=>x.toFixed(5)).join(', ')].filter(Boolean).join(' · ');
  return {name,xy,address,f};
}
export function nearby(s,text){
  const q=fold(text);
  if(q.length<2)return [];
  return pointIds.flatMap(id=>{
    const data=s.data[id];
    if(!data)return [];
    if(!index.has(data))index.set(data,data.features.filter(f=>valid(f.geometry?.coordinates)).map(f=>{
      const item=place(f,s);
      return {...item,title:fold(item.name),terms:fold(item.name+' '+item.address),source:id==='poi'?'Atlas · Tiện ích':'Atlas · Doanh nghiệp'};
    }));
    return index.get(data);
  }).filter(x=>x.terms.includes(q)).sort((a,b)=>rank(a)-rank(b)).slice(0,10);
  function rank(x){return x.title===q?0:x.title.startsWith(q)?1:x.title.includes(q)?2:3;}
}
async function api(path,params,key,signal){
  if(!key)throw Error('WeMap chưa có khóa.');
  const query=new URLSearchParams(params);
  query.set('key',key);
  const r=await fetch('https://apis.wemap.asia/v2/'+path+'?'+query,{
    signal:AbortSignal.any([signal,AbortSignal.timeout(10000)]),redirect:'error',referrerPolicy:'no-referrer',credentials:'omit',cache:'no-store'
  });
  if(!r.ok)throw Error('WeMap '+r.status);
  return r.json();
}
export async function geocode(q,key,signal){
  const data=await api('geocode-2/search',{q:/hai phong/.test(fold(q))?q:q+', Hải Phòng',limit:8,viewbox:'106.124,20.123,107.743,21.238'},key,signal);
  return data.filter(x=>x.display_name&&x.lon&&x.lat).map(x=>{
    const [name,...rest]=x.display_name.split(', ');
    return {name,address:rest.join(', '),xy:[Number(x.lon),Number(x.lat)],source:'WeMap'};
  }).filter(x=>valid(x.xy));
}
export async function directions(a,b,key,signal){
  const point=p=>['point',p.xy[1]+','+p.xy[0]];
  const data=await api('route-api/route',[point(a),point(b),['profile','car'],['points_encoded','false'],['instructions','false']],key,signal);
  const path=data.paths?.[0],line=path?.points?.coordinates;
  if(!Array.isArray(line)||line.length<2||!line.every(valid)||![path.distance,path.time].every(n=>Number.isFinite(n)&&n>0))throw Error('route');
  return {line,summary:'Ô tô · '+(path.distance/1000).toLocaleString('vi-VN',{maximumFractionDigits:2})+' km · '+Math.ceil(path.time/60000)+' phút · WeMap'};
}
