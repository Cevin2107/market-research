import {fold,groups,pointIds} from './domain.js';

const valid=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
const coords=xy=>xy[1].toFixed(5)+', '+xy[0].toFixed(5);
// Comparable text: no accents, no punctuation. Slashes stay because alley addresses need them (18/13).
const plain=text=>fold(text).replace(/[^\p{L}\p{N}/]+/gu,' ').trim();
const short={bv:'benh vien',dh:'dai hoc',thpt:'trung hoc pho thong',nh:'ngan hang',ks:'khach san',tttm:'trung tam thuong mai',kcn:'khu cong nghiep'};
const index=new WeakMap();

export function place(f,s){
  const p=f.properties, xy=f.geometry.coordinates;
  const name=(p.category==='rail_station'&&p.name&&!/^ga /i.test(p.name)?'Ga ':'')+(p.name||p.address||groups[p.category]||'Chưa rõ tên');
  const address=[p.address||(p.name&&groups[p.category]),s.wards.get(p.ward_code)?.properties.name].filter(Boolean).join(' · ')||coords(xy);
  return {name,xy,address,f};
}

const metres=(a,b)=>Math.hypot((a[0]-b[0])*Math.cos(a[1]*Math.PI/180),a[1]-b[1])*111320;
// The same place often appears in two layers, or in Atlas and WeMap. Branches further apart stay separate.
export function distinct(items,known=[],reach=80){
  const kept=[];
  for(const x of items){
    const title=plain(x.name);
    if(![...known,...kept].some(y=>plain(y.name)===title&&metres(x.xy,y.xy)<reach))kept.push(x);
  }
  return kept;
}

function entries(s,id){
  const data=s.data[id];
  if(!data)return [];
  const cached=index.get(data);
  if(cached?.wards===s.wards)return cached.items;
  const items=data.features.filter(f=>valid(f.geometry?.coordinates)).map(f=>{
    const item=place(f,s),p=f.properties;
    const title=plain(item.name);
    return {...item,kind:id,title,category:p.category,
      terms:' '+[title,plain(p.name),plain(p.address),plain(s.wards.get(p.ward_code)?.properties.name),plain(groups[p.category])].join(' ')};
  });
  index.set(data,{wards:s.wards,items});
  return items;
}
// "quán ăn lê chân" means a kind of place plus an area, not those words inside a name.
const everyday={'quan an':'restaurant','an uong':'restaurant','quan cafe':'cafe','cafe':'cafe','ca phe':'cafe','tiem toc':'hairdresser','cat toc':'hairdresser',
  'cay xang':'fuel','tram xang':'fuel','hieu thuoc':'pharmacy','nha tre':'kindergarten','sua xe':'car_repair','tiem vang':'jewelry','cho':'marketplace'};
const kinds=[...Object.entries(groups).map(([k,v])=>[plain(v),k]),...Object.entries(everyday)].sort((a,b)=>b[0].length-a[0].length);
function kindQuery(text){
  const hit=kinds.find(([label])=>text.startsWith(label+' '));
  if(!hit)return null;
  return {label:hit[0],cats:new Set(kinds.filter(([l])=>l===hit[0]).map(([,k])=>k)),rest:text.slice(hit[0].length).split(' ').filter(Boolean).map(w=>' '+w)};
}
export function nearby(s,text,limit=6){
  const raw=plain(text);
  if(raw.length<2)return [];
  const long=raw.split(' ').map(w=>short[w]||w).join(' ');
  const kind=kindQuery(raw)||kindQuery(long);
  const score=x=>{
    const title=' '+x.title;
    let best=kind&&kind.cats.has(x.category)&&kind.rest.every(w=>x.terms.includes(w))?2.5:Infinity;
    for(const q of new Set([raw,long])){
      const words=q.split(' ').map(w=>' '+w);
      best=Math.min(best,x.title===q?0:x.title.startsWith(q)?1:title.includes(' '+q)?2:
        words.every(w=>title.includes(w))?3:x.terms.includes(' '+q)?4:
        words.every(w=>x.terms.includes(w))?5:x.terms.includes(q)?6:Infinity);
    }
    return best;
  };
  const found=pointIds.flatMap(id=>entries(s,id)).map(x=>({x,n:score(x)})).filter(r=>r.n<Infinity)
    .sort((a,b)=>a.n-b.n||a.x.title.length-b.x.title.length).slice(0,limit*3).map(r=>r.x);
  const rows=distinct(found).slice(0,limit),key=x=>x.title+'|'+x.address;
  // Branches that would read the same get coordinates so they can be told apart.
  return rows.map(x=>rows.filter(y=>key(y)===key(x)).length>1&&!x.address.includes(coords(x.xy))?{...x,address:x.address+' · '+coords(x.xy)}:x);
}

const boxes=new WeakMap();
function bounds(rings){
  let l=Infinity,b=Infinity,r=-Infinity,t=-Infinity;
  for(const ring of rings)for(const [x,y] of ring){l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);}
  return [l,b,r,t];
}
function inside([x,y],rings){
  let odd=false;
  for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,ay]=ring[i],[bx,by]=ring[j];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)odd=!odd;
  }
  return odd;
}
// WeMap still labels results with units from before 01/07/2025, so the current ward comes from Atlas boundaries.
export function wardAt(xy,wards){
  for(const f of wards.values()){
    const g=f.geometry;
    if(!g)continue;
    if(!boxes.has(f))boxes.set(f,(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(rings=>({rings,box:bounds(rings)})));
    if(boxes.get(f).some(({rings,box:[l,b,r,t]})=>xy[0]>=l&&xy[0]<=r&&xy[1]>=b&&xy[1]<=t&&inside(xy,rings)))return f;
  }
  return null;
}

async function api(path,params,key,signal,wait=10000){
  if(!key)throw Error('WeMap chưa có khóa.');
  const query=new URLSearchParams(params);
  query.set('key',key);
  const r=await fetch('https://apis.wemap.asia/'+path+'?'+query,{
    signal:AbortSignal.any([signal,AbortSignal.timeout(wait)]),redirect:'error',referrerPolicy:'no-referrer',credentials:'omit',cache:'no-store'
  });
  if(!r.ok)throw Object.assign(Error('WeMap '+r.status),{status:r.status});
  return r.json();
}
// Autocomplete answers while typing and understands unaccented text. Search v2 is slower, so it only backs it up.
async function autocomplete(q,key,signal){
  const data=await api('geocode-1/autocomplete',{text:q,size:20,'focus.point.lat':20.8561,'focus.point.lon':106.687,
    'boundary.rect.min_lat':20.123,'boundary.rect.min_lon':106.124,'boundary.rect.max_lat':21.238,'boundary.rect.max_lon':107.743},key,signal,7000);
  return (data.features||[]).map(({geometry,properties:p={}})=>({
    name:p.name,xy:geometry?.coordinates,
    street:[p.housenumber,p.street].filter(Boolean).join(' '),
    local:['Hai Phong','Hai Duong'].includes(p.region)
  }));
}
async function searchV2(q,key,signal){
  const data=await api('v2/geocode-2/search',{q:/hai (phong|duong)/.test(fold(q))?q:q+', Hải Phòng',limit:8,viewbox:'106.124,20.123,107.743,21.238'},key,signal);
  return (Array.isArray(data)?data:[]).filter(x=>x.display_name).map(x=>({
    name:x.name||x.display_name.split(', ')[0],xy:[Number(x.lon),Number(x.lat)],
    street:[x.address?.house_number,x.address?.road].filter(Boolean).join(' '),
    local:/thành phố hải phòng/i.test(x.display_name)
  }));
}
// Map data holds several points for one house. Same number, street and ward is one address, not several results.
function oneHouse(rows){
  const seen=new Set();
  return rows.filter(x=>{
    const title=plain(x.name);
    if(!x.ward||!/^\d/.test(title))return true;
    const key=x.ward+'|'+title.replace(/ (pho|duong) /,' ');
    return !seen.has(key)&&!!seen.add(key);
  });
}
export async function geocode(q,key,signal,wards=new Map()){
  // Emoji or punctuation alone would only match the ", Hải Phòng" added below.
  if(!/[\p{L}\p{N}]/u.test(q))return [];
  const tidy=rows=>distinct(oneHouse(rows.filter(x=>x.name&&valid(x.xy)).map(({name,xy,street,local})=>{
    const ward=wardAt(xy,wards);
    const road=street&&!plain(name).includes(plain(street))?street:'';
    return {kind:'wemap',name,xy,ward:ward?.id,local:local||!!ward,
      address:[road,ward?.properties.name].filter(Boolean).join(' · ')||coords(xy)};
  }).filter(x=>x.local)));
  let failure;
  try{
    const rows=tidy(await autocomplete(q,key,signal));
    if(rows.length)return rows;
  }catch(e){
    if(signal.aborted||[401,403].includes(e.status))throw e;
    failure=e;
  }
  try{return tidy(await searchV2(q,key,signal));}
  catch(e){
    // An empty answer from autocomplete is still an answer; only report an error when both calls failed.
    if(signal.aborted||failure)throw e;
    return [];
  }
}

export const distanceLabel=m=>m<995?Math.max(10,Math.round(m/10)*10)+' m':(m/1000).toLocaleString('vi-VN',{maximumFractionDigits:1})+' km';
export function durationLabel(ms){
  const n=Math.max(1,Math.ceil(ms/60000)),h=Math.floor(n/60);
  return h?h+' giờ'+(n%60?' '+n%60+' phút':''):n+' phút';
}
// WeMap puts "vào đường" before names that already start with their own kind, and leaves ferry steps in English.
export function stepText(text){
  const t=String(text).trim()
    .replace(/^attention,\s*/i,'')
    .replace(/^take ferry(?:\s*\((.+)\))?/i,(_,name)=>'Lên phà'+(name?' '+name.replace(/bach long vi/i,'Bạch Long Vĩ'):''))
    .replace(/^leave ferry(?:\s+and\s+|,?\s*$)/i,m=>/and/i.test(m)?'Rời phà, ':'Rời phà')
    .replace(/rẽ lối rẽ (\d+)/i,'đi theo lối ra thứ $1')
    .replace(/^ở bên (phải|trái)/i,'Đi về bên $1')
    .replace(/(vào|đến|trên) đường (?=(?:đường|phố|ngõ|ngách|hẻm|kiệt|đại lộ|quốc lộ|tỉnh lộ|cao tốc|cầu|hầm)\s|(?:ql|đt|tl|đh|ct)\.?\s?\d)/iu,'$1 ');
  return t.charAt(0).toUpperCase()+t.slice(1);
}
// The group key only opens the car profile, so no other vehicle is offered.
export async function directions(a,b,key,signal){
  const point=p=>['point',p.xy[1]+','+p.xy[0]];
  const data=await api('v2/route-api/route',[point(a),point(b),['profile','car'],['points_encoded','false'],['instructions','true'],['locale','vi']],key,signal);
  const path=data.paths?.[0],line=path?.points?.coordinates;
  if(!Array.isArray(line)||line.length<2||!line.every(valid)||![path.distance,path.time].every(n=>Number.isFinite(n)&&n>0))throw Error('route');
  const steps=(Array.isArray(path.instructions)?path.instructions:[]).filter(x=>x?.text).map(x=>({
    text:x.sign===4?'Đến nơi':stepText(x.text),distance:x.distance>0?distanceLabel(x.distance):''}));
  const ferry=(path.instructions||[]).some(x=>/take ferry/i.test(x?.text||''));
  return {line,steps,ferry,distance:distanceLabel(path.distance),duration:durationLabel(path.time)};
}
