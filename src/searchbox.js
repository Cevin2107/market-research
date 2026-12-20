// One combobox used by the header search and by both ends of a trip.
// local(q) returns groups at once; remote(q), when given, returns a loader that appends a WeMap group.
import {esc} from './views.js';
import {icon} from './icons.js';

export function createSearchBox({input,list,local,remote,onPick,onType=()=>{}}){
  let groups=[],options=[],active=0,job,timer;
  const stop=()=>{clearTimeout(timer);job?.abort();};
  const open=()=>!list.hidden;
  function close(){
    stop();
    list.hidden=true;
    list.setAttribute('aria-busy','false');
    input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');
  }
  function highlight(){
    list.querySelectorAll('[role=option]').forEach((el,i)=>{
      el.setAttribute('aria-selected',i===active);
      if(i===active){input.setAttribute('aria-activedescendant',el.id);el.scrollIntoView({block:'nearest'});}
    });
    if(!options.length)input.removeAttribute('aria-activedescendant');
  }
  function draw(note='',busy=false){
    const shown=groups.filter(g=>g.items.length),scroll=open()?list.scrollTop:0;
    options=shown.flatMap(g=>g.items);
    let n=0;
    list.innerHTML=shown.map(g=>`<div role="group" aria-label="${esc(g.label)}"><div class="heading" aria-hidden="true">${esc(g.label)}</div>${g.items.map(x=>
      `<button type="button" role="option" tabindex="-1" id="${list.id}-${n}" data-option="${n++}"><span class="sym ${x.kind}">${icon(x.kind==='wemap'?'poi':x.kind)}</span><span>${esc(x.name)}<small>${esc(x.address)}</small></span></button>`).join('')}</div>`).join('')+
      (note?`<p role="status" class="${busy?'skeleton':''}">${esc(note)}</p>`:options.length?'':'<p role="status">Không tìm thấy địa điểm. Thử tên ngắn hơn hoặc thêm tên đường.</p>');
    list.setAttribute('aria-busy',String(busy));
    list.hidden=false;
    input.setAttribute('aria-expanded','true');
    highlight();
    list.scrollTop=scroll;
  }
  function suggest(){
    stop();
    const q=input.value.trim();
    if(!q)return close();
    active=0;groups=local(q);
    const load=q.length>=3&&remote(q);
    draw(load?'Đang tìm thêm trên WeMap…':q.length<2?'Nhập thêm ký tự để tìm.':'',!!load);
    if(!load)return;
    const mine=job=new AbortController();
    timer=setTimeout(async()=>{
      try{
        const items=await load(mine.signal,groups.flatMap(g=>g.items));
        if(mine.signal.aborted)return;
        groups=[...groups,{label:'Kết quả từ WeMap',items}];
        draw();
      }catch{
        if(!mine.signal.aborted)draw('Không lấy được kết quả WeMap. Vẫn có thể chọn địa điểm trong Atlas.');
      }
    },300);
  }
  function pick(i){
    const x=options[i];
    if(!x)return;
    close();onPick(x);
  }
  input.addEventListener('input',()=>{onType();suggest();});
  input.addEventListener('click',()=>{if(!open())suggest();});
  input.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      if(!open())return suggest();
      if(options.length)active=(active+options.length+(e.key==='ArrowDown'?1:-1))%options.length;
      highlight();
    }else if(e.key==='Enter'&&open()&&!e.isComposing){e.preventDefault();pick(active);}
    else if(e.key==='Escape'&&open()){e.preventDefault();e.stopPropagation();close();}
  });
  input.addEventListener('blur',close);
  // Keep focus in the field while an option is pressed, otherwise blur would remove the list first.
  list.addEventListener('mousedown',e=>e.preventDefault());
  list.addEventListener('click',e=>{const b=e.target.closest('[data-option]');if(b)pick(Number(b.dataset.option));});
  return {close};
}
