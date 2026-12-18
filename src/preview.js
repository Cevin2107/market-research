// Local GeoJSON preview, independent of the WeMap GL JS instance. No network access.
import {ramp,administrativeStrokes,administrativeInk} from './domain.js';

const rad = Math.PI/180;
const project = ([lon,lat]) => [lon-106, 21-Math.asinh(Math.tan(lat*rad))/rad];
const clamp = (x,min,max) => Math.max(min,Math.min(max,x));
const teal = '#007f80';
const islandId = '11948';
const font = '"Segoe UI", Arial, sans-serif';
const priority = ['10525','11329','11914','10546','11455','10675','11239','11560','11824','11629','10813','11203','10903','11755','10804','10606','11443','10999','11680','11593','10714'];
const shortName = f => f.properties.name.replace(/^(Phường|Xã|Đặc khu) /,'');

// Pick a label anchor inside the largest outer ring, respecting any holes.
// Sample several horizontal sections and prefer a long span near mid-height.
function insideLabel(polygons) {
  const area = ([ring]) => Math.abs(ring.slice(1).reduce((n,[x,y],i) => n+ring[i][0]*y-x*ring[i][1],0));
  const poly = polygons.reduce((a,b)=>area(a)>=area(b)?a:b);
  const ys = poly[0].map(p=>p[1]), lo=Math.min(...ys), hi=Math.max(...ys);
  let best=-1,anchor=poly[0][0];
  for(let j=1;j<=13;j++) {
    const y=lo+(hi-lo)*j/14, cuts=[];
    for(const ring of poly)for(let i=1;i<ring.length;i++){
      const [a,b]=ring[i-1], [c,d]=ring[i];
      if((b>y)!==(d>y))cuts.push(a+(c-a)*(y-b)/(d-b));
    }
    cuts.sort((a,b)=>a-b);
    for(let k=1;k<cuts.length;k+=2){
      const score=(cuts[k]-cuts[k-1])*(1-.09*Math.abs(j-7));
      if(score>best){best=score;anchor=[(cuts[k]+cuts[k-1])/2,y];}
    }
  }
  return anchor;
}
function polygon(f) {
  const {coordinates,type}=f.geometry;
  const polys=(type==='Polygon'?[coordinates]:coordinates).map(p=>p.map(r=>r.map(project)));
  const path=new Path2D();
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
  for(const poly of polys)for(const ring of poly){
    path.moveTo(...ring[0]);
    for(const [x,y] of ring){
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
      path.lineTo(x,y);
    }
    path.closePath();
  }
  return {f,path,l,r,t,b,anchor:insideLabel(polys)};
}
function lines(collection){
  const main=new Path2D(),minor=new Path2D();
  for(const {geometry:g,properties:p} of collection.features){
    const path=/^(motorway|trunk|primary|secondary|tertiary)(?:_link)?$/.test(p.highway)?main:minor;
    for(const line of g.type==='LineString'?[g.coordinates]:g.coordinates){
      path.moveTo(...project(line[0]));
      for(let i=1;i<line.length;i++)path.lineTo(...project(line[i]));
    }
  }
  return {main,minor};
}

export function createPreview({canvas,onSelect,insets=()=>({})}){
  const ctx=canvas.getContext('2d');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const signal=new AbortController();
  const cache=new WeakMap(),pointers=new Map();
  const memo = (obj,fn)=>{
    if(!cache.has(obj))cache.set(obj,fn(obj));
    return cache.get(obj);
  };
  let state={layers:{},visible:{}}, w=0,h=0,ratio=1;
  let cam,frame,flight,overview=false,lock,fade,drag,hover,marks=[],inset,labelHits=[];
  const screen=([x,y])=>[w/2+(x-cam.x)*cam.k,h/2+(y-cam.y)*cam.k];
  const geo=([x,y])=>[cam.x+(x-w/2)/cam.k,cam.y+(y-h/2)/cam.k];
  const areas=()=> (state.layers.wards||state.layers.population)?.features.map(f=>memo(f,polygon))||[];
  const view=()=>{
    const {left=0,right=0,top=0,bottom=0}=insets();
    const width=Math.max(80,w-left-right),height=Math.max(80,h-top-bottom);
    return {left,top,width,height,cx:left+width/2,cy:top+height/2};
  };
  function target(f){
    const {width,height,cx,cy}=view();
    const bounds=f?[memo(f,polygon)]:areas().filter(p=>p.f.id!==islandId);
    // A failed ward layer must not suppress the city or any loaded point layer.
    if(!bounds.length){
      if(!Object.keys(state.layers).length)return;
      const [l,t]=project([106.124,21.238]),[r,b]=project([107.743,20.123]);
      bounds.push({l,t,r,b});
    }
    const l=Math.min(...bounds.map(p=>p.l)),r=Math.max(...bounds.map(p=>p.r));
    const t=Math.min(...bounds.map(p=>p.t)),b=Math.max(...bounds.map(p=>p.b));
    const k=Math.min(width/(r-l),height/(b-t))*(f?.id ? .78 : .93);
    return {x:(l+r)/2+(w/2-cx)/k,y:(t+b)/2+(h/2-cy)/k,k};
  }
  function focusTarget(f){
    if(!f||f.geometry.type!=='Point')return target(f);
    const [x,y]=project(f.geometry.coordinates),{cx,cy}=view();
    const k=Math.max(24000,cam?.k||0);
    return {x:x+(w/2-cx)/k,y:y+(h/2-cy)/k,k};
  }
  function transform(c=cam,x=w/2,y=h/2){
    ctx.setTransform(ratio*c.k,0,0,ratio*c.k,ratio*(x-c.k*c.x),ratio*(y-c.k*c.y));
  }
  function pixels(){ctx.setTransform(ratio,0,0,ratio,0,0);}
  function stroke(path,color,width,k=cam.k){
    ctx.lineWidth=width/k;ctx.strokeStyle=color;ctx.stroke(path);
  }
  function color(p){
    if(!state.visible.population||!state.layers.population)return '#c9e8df';
    const props=memo(state.layers.population,fc=>new Map(fc.features.map(f=>[f.id,f.properties])));
    const n=props.get(p.f.id)?.[state.metric];
    return Number.isFinite(n)?ramp[state.breaks.filter(b=>n>=b).length]:'#cbd5e1';
  }
  function grid(){
    // Graticule in degrees. No inferred roads, rivers or neighboring boundaries.
    ctx.fillStyle='#e7f3f7';ctx.fillRect(0,0,w,h);
    const [l,t]=geo([0,0]), [r,b]=geo([w,h]);
    const step=[.001,.002,.005,.01,.02,.05,.1,.2,.5,1,2].find(s=>s*cam.k>=80)||2;
    ctx.beginPath();
    for(let x=Math.ceil(l/step)*step;x<=r;x+=step) {
      const sx=Math.round(screen([x,0])[0])+.5;
      ctx.moveTo(sx,0);ctx.lineTo(sx,h);
    }
    const latitude=y=>Math.atan(Math.sinh((21-y)*rad))/rad;
    for(let lat=Math.ceil(latitude(b)/step)*step;lat<=latitude(t);lat+=step){
      const sy=Math.round(screen(project([106,lat]))[1])+.5;
      ctx.moveTo(0,sy);ctx.lineTo(w,sy);
    }
    ctx.lineWidth=1;ctx.strokeStyle='#d8e9ef';ctx.stroke();
  }
  function paintAdministrative(k=cam.k){
    const {city,wards,showCity,showShared,showExterior}=administrativeStrokes(state.layers,state.visible);
    ctx.lineJoin='round';ctx.lineCap='butt';
    function draw(fc,kind,ink){
      const paths=memo(fc,collection=>new Map(collection.features.map(f=>{
        const path=new Path2D();
        for(const line of f.geometry.coordinates){
          path.moveTo(...project(line[0]));
          for(let i=1;i<line.length;i++)path.lineTo(...project(line[i]));
        }
        return [f.properties.kind,path];
      })));
      if(paths.has(kind))stroke(paths.get(kind),ink.color,ink.width,k);
    }
    if(showShared)draw(wards,'shared',administrativeInk.ward);
    if(showExterior)draw(wards,'exterior',administrativeInk.ward);
    if(showCity)draw(city,'city',administrativeInk.city);
  }
  function paintRegions(regions){
    const {visible:v,layers:l,selection:s}=state;
    const fill=(v.population&&l.population)||(v.wards&&l.wards);
    const city = l.province?.features[0];
    transform();
    if(v.province&&city){
      const outline=memo(city,polygon).path;
      ctx.fillStyle='#d7ebe7';ctx.fill(outline,'evenodd');
    }
    const [left,top]=geo([0,0]),[right,bottom]=geo([w,h]);
    const seen=regions.filter(p=>p.r>=left&&p.l<=right&&p.b>=top&&p.t<=bottom);
    if(fill)for(const p of seen){
      ctx.fillStyle=color(p);ctx.fill(p.path,'evenodd');
      if(p.f.id===hover){ctx.fillStyle='rgba(0,118,130,.13)';ctx.fill(p.path,'evenodd');}
    }
    paintAdministrative();
    if(v.roads&&l.roads){
      const {main,minor}=memo(l.roads,lines);
      const weight=clamp(cam.k/12000,.25,2);
      stroke(minor,'#74879b',weight*.8);
      stroke(main,'#ffffff',weight*2.3);
      stroke(main,'#425b76',weight*1.2);
    }
    if(s){
      const {path}=memo(s,polygon);
      if(!v.population||!l.population){ctx.fillStyle='rgba(12,175,154,.22)';ctx.fill(path,'evenodd');}
      stroke(path,'#ffffff',6);stroke(path,teal,3);
    }
    pixels();
    return seen;
  }
  function markPoints(){
    marks=[];
    for(const id of ['poi','companies']){
      const fc=state.layers[id];
      if(!fc||!state.visible[id])continue;
      const grouped=new Map();
      const spacing=cam.k>=50000?12:32;
      for(const f of fc.features){
        const [x,y]=screen(memo(f,r=>project(r.geometry.coordinates)));
        if(x<0||y<0||x>w||y>h)continue;
        const key=Math.floor(x/spacing)+':'+Math.floor(y/spacing);
        if(!grouped.has(key))grouped.set(key,{id,items:[],x:0,y:0});
        const g=grouped.get(key);
        g.items.push(f);g.x+=x;g.y+=y;
      }
      for(const g of grouped.values()){
        const count=g.items.length;
        const x=g.x/=count,y=g.y/=count,r=g.r=count>1?(count>99?16:12):5;
        ctx.beginPath();
        if(id==='poi')ctx.arc(x,y,r,0,Math.PI*2);
        else ctx.roundRect(x-r,y-r,r*2,r*2,2.5);
        ctx.fillStyle=id==='poi'?'#b45309':'#6d28d9';ctx.fill();
        ctx.strokeStyle='#fff';ctx.lineWidth=1.8;ctx.stroke();
        if(count>1){
          ctx.font='600 11px '+font;ctx.fillStyle='#fff';ctx.fillText(String(count),x,y);
        }
        marks.push(g);
      }
    }
  }
  function drawInset(regions){
    inset=null;
    const {visible:v,layers:l}=state;
    if(!overview||!(v.wards&&l.wards||v.population&&l.population||v.province&&l.province))return;
    const p=regions.find(p=>p.f.id===islandId);
    const box=view();
    if(!p||box.height<225||box.width<255)return;
    const width=box.width>550?140:106,height=box.width>550?124:96;
    const x=box.left+box.width-width-6,y=box.top+6;
    const k=Math.min((width-24)/(p.r-p.l),(height-54)/(p.b-p.t));
    inset={x,y,width,height,f:p.f};
    ctx.beginPath();ctx.roundRect(x,y,width,height,10);
    ctx.fillStyle='#f8fcfd';ctx.fill();
    ctx.lineWidth=1;ctx.strokeStyle='#afccd2';ctx.stroke();
    ctx.save();
    ctx.beginPath();ctx.rect(x+2,y+2,width-4,height-40);ctx.clip();
    transform({x:(p.l+p.r)/2,y:(p.b+p.t)/2,k},x+width/2,y+height/2-18);
    ctx.fillStyle=color(p);ctx.fill(p.path,'evenodd');paintAdministrative(k);
    ctx.restore();pixels();
    ctx.fillStyle='#20515a';ctx.font='600 12px '+font;
    ctx.fillText('Bạch Long Vĩ',x+width/2,y+height-28);
    ctx.fillStyle='#476579';ctx.font='11px '+font;
    ctx.fillText('Tỉ lệ riêng',x+width/2,y+height-13);
  }
  function labels(regions) {
    labelHits=[];
    if(!(state.visible.wards&&state.layers.wards||state.visible.population&&state.layers.population))return;
    const occupied=marks.map(({x,y,r})=>[x-r,y-r,x+r,y+r]);
    const box=view();
    if(inset)occupied.push([inset.x,inset.y,inset.x+inset.width,inset.y+inset.height]);
    const selected=state.selection?.id;
    const rank=p=>p.f.id===selected?-2:p.f.id===hover?-1:
      priority.includes(p.f.id)?priority.indexOf(p.f.id):100-p.f.properties.area_km2/100;
    const detailed=cam.k>1800;
    for(const p of regions.sort((a,b)=>rank(a)-rank(b))){
      const active=selected===p.f.id,highlighted=active||p.f.id===hover;
      const [x,y]=screen(p.anchor);
      if(!highlighted&&!detailed&&!priority.includes(p.f.id))continue;
      const prominent=priority.indexOf(p.f.id)>=0&&priority.indexOf(p.f.id)<3;
      const text=active?p.f.properties.name:shortName(p.f);
      const size=active?16:prominent||detailed?13:11.5;
      ctx.font=(active||prominent?'700 ':'600 ')+size+'px '+font;
      const rw=ctx.measureText(text).width/2+6, rh=size*.85;
      if(x-rw<0||x+rw>w||y-rh<0||y+rh>h)continue;
      if(!highlighted&&occupied.some(([l,t,r,b])=>x+rw>=l&&x-rw<=r&&y+rh>=t&&y-rh<=b))continue;
      if(!highlighted&&cam.k<480&&!prominent&&rank(p)>9)continue;
      const bounds=[x-rw,y-rh,x+rw,y+rh];
      occupied.push(bounds);
      labelHits.push({bounds,f:p.f});
      ctx.strokeStyle='rgba(255,255,255,.93)';ctx.lineWidth=active?5:3;
      ctx.strokeText(text,x,y);
      ctx.fillStyle=active?'#005b5c':prominent?'#143e4c':'#335866';
      ctx.fillText(text,x,y);
    }
    if(overview&&box.width>490){
      const [x,y]=screen(project([106.99,20.63]));
      if(y<box.top+box.height-12&&x<box.left+box.width-80){
        ctx.font='italic 14px '+font;ctx.fillStyle='#527e92';
        ctx.fillText('Vịnh Bắc Bộ',x,y);
      }
    }
  }
  function scaleBar(){
    const {left,top,height}=view(),x=left+13,y=top+height-10;
    const m=111319.49/Math.cosh((21-cam.y)*rad)/cam.k;
    const target=80*m,power=10**Math.floor(Math.log10(target));
    const value=[5,2,1].find(t=>power*t<=target)*power;
    const length=value/m;
    ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x,y);ctx.lineTo(x+length,y);ctx.lineTo(x+length,y-4);
    ctx.lineWidth=4;ctx.strokeStyle='white';ctx.stroke();
    ctx.lineWidth=1.5;ctx.strokeStyle='#345568';ctx.stroke();
    const text=value>=1000?value/1000+' km':value+' m';
    ctx.font='600 11px '+font;ctx.lineWidth=3;ctx.strokeStyle='white';ctx.fillStyle='#345568';
    ctx.strokeText(text,x+length/2,y-12);ctx.fillText(text,x+length/2,y-12);
  }
  function paint(time=performance.now()){
    if(!w||!h||!cam)return;
    canvas.dataset.camera=JSON.stringify([cam.x,cam.y,cam.k]);
    const regions=areas();
    pixels();ctx.lineJoin='round';ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle';
    grid();
    const seen=paintRegions(regions);
    markPoints();drawInset(regions);labels(seen);scaleBar();
    if(fade){
      const opacity=1-(time-fade.start)/150;
      if(opacity>0){
        ctx.globalAlpha=clamp(opacity,0,1);
        ctx.drawImage(fade.before,0,0,w,h);ctx.globalAlpha=1;
      }else fade=null;
    }
  }
  function tick(time){
    frame=null;
    if(flight){
      const {from,to,start}=flight;
      const t=clamp((time-start)/250,0,1),a=1-(1-t)**3;
      // Interpolate in screen space to keep an already visible target in view.
      const k=from.k*(1-a)+to.k*a, pan=to.k*a/k;
      cam={x:from.x+(to.x-from.x)*pan,y:from.y+(to.y-from.y)*pan,k};
      if(t===1){cam=to;flight=null;canvas.dataset.moving='false';}
    }
    paint(time);
    if(flight||fade)schedule();
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(tick);}
  function stop(){
    flight=fade=null;canvas.dataset.moving='false';
    if(frame)cancelAnimationFrame(frame);
    frame=null;
  }
  function move(to,animate=true){
    stop();
    if(!to)return;
    hover=null;
    if(!cam||motion.matches||!animate){
      cam=to;paint();return;
    }
    flight={from:cam,to,start:performance.now()};
    canvas.dataset.moving='true';
    schedule();
  }
  function resize(){
    const width=canvas.clientWidth,height=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
    if(!width||!height||width===w&&height===h&&dpr===ratio)return;
    w=width;h=height;ratio=dpr;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    if(lock||overview||!cam){
      overview=!lock;
      move(focusTarget(lock),false);
    }else paint();
  }
  function update(next){
    const firstBoundary=!(state.layers.wards||state.layers.population)&&(next.layers.wards||next.layers.population);
    const changed=next.metric!==state.metric||Object.keys(next.visible).some(k=>next.visible[k]!==state.visible[k]);
    const adminChanged=['province','wards'].some(id=>next.visible[id]!==state.visible[id]||next.layers[id]!==state.layers[id]);
    // Do not cross-fade obsolete outlines over the new administrative combination.
    if(adminChanged)fade=null;
    if(changed&&!adminChanged&&cam&&w&&h&&!flight&&!motion.matches&&state.layers.wards){
      const before=document.createElement('canvas');
      before.width=canvas.width;before.height=canvas.height;
      before.getContext('2d').drawImage(canvas,0,0);
      fade={before,start:performance.now()};
    }
    state=next;
    canvas.dataset.ward=state.selection?.id||'';
    canvas.dataset.metric=state.metric;
    if(!state.selection&&lock?.geometry.type!=='Point')lock=null;
    resize();
    if(!cam||overview&&firstBoundary){
      const initial=focusTarget(lock);
      if(initial){overview=!lock;move(initial,false);}
    }
    if(motion.matches&&!flight)paint();else schedule();
  }
  function focus(f){
    resize();overview=false;lock=f;
    move(focusTarget(f));
  }
  function home(){
    resize();lock=null;overview=true;
    move(target());
  }
  function zoomAt(factor,origin,to=origin,animate=false){
    if(!cam)return;
    const [x,y]=geo(origin),k=clamp(cam.k*factor,Math.min(w,h)/2.5,200000);
    const next={x:x-(to[0]-w/2)/k,y:y-(to[1]-h/2)/k,k};
    lock=null;overview=false;
    // User gestures interrupt in-flight fits without restoring an older selection.
    if(animate)move(next);
    else {stop();cam=next;hover=null;schedule();}
  }
  function hit([x,y]){
    if(inset&&x>inset.x&&y>inset.y&&x<inset.x+inset.width&&y<inset.y+inset.height)
      return {id:'wards',items:[inset.f]};
    for(let i=marks.length-1;i>=0;i--){
      const m=marks[i];
      if(Math.hypot(m.x-x,m.y-y)<m.r+6)return m;
    }
    for(const {bounds:[l,t,r,b],f} of labelHits){
      if(x>l&&x<r&&y>t&&y<b)return {id:'wards',items:[f]};
    }
    if(!state.visible.wards&&!state.visible.population)return;
    const [a,b]=geo([x,y]);
    ctx.save();ctx.resetTransform();
    const found=areas().find(p=>a>=p.l&&a<=p.r&&b>=p.t&&b<=p.b&&ctx.isPointInPath(p.path,a,b,'evenodd'));
    ctx.restore();
    if(found)return {id:'wards',items:[found.f]};
  }
  function location(e){
    const box=canvas.getBoundingClientRect();
    return [e.clientX-box.left,e.clientY-box.top];
  }
  function gesture(){
    const [a,b]=pointers.values();
    return !b?{point:a}:{point:[(a[0]+b[0])/2,(a[1]+b[1])/2],distance:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))};
  }
  const listen=(name,fn,opts={})=>canvas.addEventListener(name,fn,{...opts,signal:signal.signal});
  listen('pointerdown',e=>{
    if(!cam||e.button!==0)return;
    stop();paint();canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,location(e));
    drag={...gesture(),moved:pointers.size>1};
  });
  listen('pointermove',e=>{
    if(!cam)return;
    const point=location(e);
    if(!pointers.has(e.pointerId)){
      if(flight||drag||e.pointerType!=='mouse')return;
      const m=hit(point);
      canvas.style.cursor=m?'pointer':'grab';
      const id=m?.id==='wards'?m.items[0].id:null;
      if(hover!==id){hover=id;schedule();}
      return;
    }
    pointers.set(e.pointerId,point);
    const next=gesture();
    if(!drag.moved&&Math.hypot(drag.point[0]-point[0],drag.point[1]-point[1])<4)return;
    canvas.style.cursor='grabbing';
    zoomAt(next.distance&&drag.distance?next.distance/drag.distance:1,drag.point,next.point);
    drag={...next,moved:true};
  });
  function end(e){
    if(!pointers.delete(e.pointerId))return;
    const click=!drag.moved&&e.type==='pointerup';
    drag=pointers.size?{...gesture(),moved:true}:null;
    canvas.style.cursor='grab';
    if(click){
      const m=hit(location(e));
      if(m)onSelect(m.id,m.items);
    }
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(name,end);
  listen('pointerleave',()=>{if(hover){hover=null;schedule();}});
  listen('wheel',e=>{
    if(!cam||e.ctrlKey)return;
    e.preventDefault();
    zoomAt(2**clamp(-e.deltaY*(e.deltaMode?16:1)/360,-1,1),location(e));
  },{passive:false});
  motion.addEventListener('change',()=>{
    if(!motion.matches)return;
    if(flight)cam=flight.to;
    stop();paint();
  },{signal:signal.signal});
  canvas.dataset.moving='false';
  canvas.style.touchAction='none';canvas.style.cursor='grab';
  resize();
  return {update,resize,focus,home,stop,
    zoom(delta){const {cx,cy}=view();zoomAt(2**delta,[cx,cy],[cx,cy],true);},
    destroy(){stop();signal.abort();pointers.clear();}
  };
}

