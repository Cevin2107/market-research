// Directions as a feature of its own: two fields, map pins and a route. It never touches the header search.
import {directions,wardAt} from './navigation.js';
import {createSearchBox} from './searchbox.js';
import {esc} from './views.js';

const $=selector=>document.querySelector(selector);
const ends=['điểm đi','điểm đến'];
export function createTrip({local,remote,getKey,getWards,onChange,onRoute}){
  const inputs=[$('#trip-a'),$('#trip-b')],lists=[$('#trip-a-list'),$('#trip-b-list')];
  const status=$('#tripStatus'),result=$('#tripResult');
  const stops=[null,null];
  let route=null,job=null,pin=null,failed=false,hint='';

  function draw(){
    inputs.forEach((input,i)=>{
      // Text the reader is still typing is left alone; a chosen stop always shows its own name.
      if(stops[i]&&document.activeElement!==input)input.value=stops[i].name;
      input.title=stops[i]?.address||'';
    });
    document.querySelectorAll('[data-wipe]').forEach((b,i)=>b.hidden=!inputs[i].value);
    document.querySelectorAll('[data-pin]').forEach((b,i)=>b.setAttribute('aria-pressed',String(pin===i)));
    const both=stops.every(Boolean);
    status.setAttribute('aria-busy',String(!!job));
    status.textContent=hint||(pin!==null?'Chạm vào bản đồ để đặt '+ends[pin]+'.':job?'Đang tìm đường…':
      failed?'Không lấy được tuyến từ WeMap. Thử lại hoặc đổi điểm.':
      both&&!getKey()?'Chưa có khóa WeMap nên chưa tìm được tuyến.':
      route?'':'Nhập '+ends.filter((_,i)=>!stops[i]).join(' và ')+', hoặc ghim trên bản đồ.');
    status.hidden=!status.textContent;
    $('#tripRetry').hidden=!failed;
    result.hidden=!route;
    result.innerHTML=route?`<div class="highlight"><strong>${route.duration}</strong><span>${route.distance} · Ô tô${route.ferry?' và phà':''}</span><small>Thời gian ước tính của WeMap, chưa tính tắc đường${route.ferry?' và giờ chờ phà':''}.</small></div>`+
      (route.steps.length?`<h3>Các bước đi</h3><ol>${route.steps.map(x=>`<li>${esc(x.text)}${x.distance?`<small>${x.distance}</small>`:''}</li>`).join('')}</ol>`:''):'';
  }
  function cancel(){job?.abort();job=null;route=null;failed=false;hint='';pin=null;}
  async function go(){
    cancel();
    if(!stops.every(Boolean)||!getKey()){draw();return onChange();}
    if(stops[0].xy.every((n,i)=>n===stops[1].xy[i])){hint='Điểm đi và điểm đến đang trùng nhau.';draw();return onChange();}
    const mine=job=new AbortController();
    draw();onChange();
    try{
      const found=await directions(...stops,getKey(),mine.signal);
      if(mine!==job)return;
      route=found;
    }catch{
      if(mine!==job)return;
      failed=true;
    }
    job=null;draw();onChange();
    if(route)onRoute(route.line);
  }
  function set(i,x){
    stops[i]=x;
    inputs[i].value=x?.name||'';
    const next=stops.findIndex(x=>!x);
    if(next<0){$('#tripTitle').focus({preventScroll:true});go();}
    else{cancel();draw();onChange();inputs[next].focus({preventScroll:true});}
  }
  inputs.forEach((input,i)=>{
    createSearchBox({input,list:lists[i],local,remote,onPick:x=>set(i,x),onType(){
      if(!input.value&&stops[i]){stops[i]=null;cancel();onChange();}
      draw();
    }});
    input.addEventListener('blur',draw);
  });
  document.querySelectorAll('[data-wipe]').forEach((b,i)=>b.onclick=()=>{
    stops[i]=null;inputs[i].value='';cancel();draw();onChange();inputs[i].focus({preventScroll:true});
  });
  document.querySelectorAll('[data-pin]').forEach((b,i)=>b.onclick=()=>{
    pin=pin===i?null:i;hint='';
    b.focus({preventScroll:true});draw();
  });
  $('#swap').onclick=()=>{
    const text=inputs.map(x=>x.value);
    stops.reverse();inputs.forEach((x,i)=>x.value=stops[i]?.name||text[1-i]);go();
  };
  $('#tripRetry').onclick=()=>{$('#tripTitle').focus({preventScroll:true});go();};

  return {
    stops,set,
    get line(){return route?.line||null;},
    get pinning(){return pin!==null;},
    unpin(){pin=null;hint='';draw();},
    focus(){inputs[Math.max(0,stops.findIndex(x=>!x))].focus({preventScroll:true});},
    // Called when the panel opens or the key arrives: finish a route that was interrupted.
    resume(){if(stops.every(Boolean)&&!route&&!job)go();else draw();},
    suspend(){if(job)cancel();pin=null;hint='';draw();},
    drop({lng,lat}){
      if(pin===null)return false;
      if(lng===undefined){hint='Hãy ghim trên bản đồ chính, không ghim trong khung phụ.';draw();return true;}
      const ward=wardAt([lng,lat],getWards()),at=lat.toFixed(5)+', '+lng.toFixed(5);
      set(pin,{kind:'pin',name:ward?'Điểm ghim · '+ward.properties.name:'Điểm ghim · '+at,address:at,xy:[lng,lat]});
      return true;
    }
  };
}
