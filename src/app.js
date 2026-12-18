import {ids,pointIds,search,normalize,request,loadLayer,points,thresholds,byName} from './domain.js';
import {esc,notice,layerPanel,legend,detail,directory,sources,pointType} from './views.js';
import {icon} from './icons.js';
import {createMap} from './wemap.js';

import {createPreview} from './preview.js';

const $=selector=>document.querySelector(selector);
const mobile=matchMedia('(max-width:720px)');
const input=$('#search'), suggestions=$('#suggestions'), dialog=$('#sources');
const s={data:{},visible:{province:true,wards:true},pending:{},errors:{},filters:{poi:'',companies:''},
  wards:new Map(),pops:new Map(),metric:'population',kind:'',page:0,status:'checking',showKey:false};
let map,previousFocus,options=[],active=0,manifestError=false;
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const showingPanel=()=>['detail','list'].includes(s.panel);
function replace(el,html) {
  if(el.lastRender===html)return;
  el.innerHTML=html;
  el.lastRender=html;
}
const viewport=$('#viewport'), main=$('main');
const sdkReady=()=>s.status==='ready'||s.status==='ready-local';
const preview=createPreview({canvas:$('#preview'),insets,onSelect});
const camera=()=>sdkReady()?map:preview;
function insets(){
  const panel=s.panel==='layers'?$('#layers'):$('#detail');
  // Use the sheet's final height even when a new choice interrupts expansion.
  const lift=mobile.matches && s.panel ? (s.compact?64:Math.min(main.parentElement.clientHeight*.41,350)) : 0;
  const right=!mobile.matches && showingPanel()?panel.offsetWidth+34:16;
  return {left:12,right,top:16,bottom:86+lift};
}
function onSelect(id,features){
  if(id==='wards')choose(features[0]);
  else if(features.length===1)choosePoint(features[0]);
  else {s.pointPage=0;s.coincident=features;s.list=id;s.point=null;openPanel('list');}
}
const cache={};
function updateMap() {
  const layers={...s.data};
  for(const id of pointIds) {
    const data=s.data[id];
    if(!data)continue;
    const key=[s.filters[id],s.ward?.id].join('|');
    if (cache[id]?.key!==key || cache[id]?.data!==data)
      cache[id]={key,data,collection:{...data,features:points(s.data,id,s.filters,s.ward?.id).matches}};
    layers[id]=cache[id].collection;
  }
  const state={layers,visible:{...s.visible},metric:s.metric,breaks:thresholds[s.metric],selection:s.ward};
  if(!sdkReady())preview.update(state);
  if(s.status==='loading'||sdkReady())map?.update(state);
}
// Track the selected ward independently of pending requests and filters.
let roadRequest;
function syncRoads(force=false) {
  if (s.spec?.roads.file!=='wards')return;
  const code=s.visible.roads?s.ward?.id:null;
  if(!force && roadRequest?.code===code)return;
  roadRequest?.controller.abort();
  roadRequest=null;
  delete s.data.roads;
  delete s.errors.roads;
  s.roadPage=0;
  s.pending.roads=!!code;
  if(!code)return;
  const job=roadRequest={code,controller:new AbortController()};
  loadLayer('roads',s.spec.roads,code,job.controller.signal)
    .then(data=>{if(job===roadRequest)s.data.roads=data;})
    .catch(()=>{if(job===roadRequest)s.errors.roads='load';})
    .finally(()=>{
      if(job!==roadRequest)return;
      s.pending.roads=false;
      render();
    });
}
function render(){
  syncRoads();
  const focused=document.activeElement;
  const key=focused?.id ? '#'+focused.id : focused?.dataset?.act ?
    `[data-act="${focused.dataset.act}"]${focused.dataset.id?`[data-id="${CSS.escape(focused.dataset.id)}"]`:''}`:null;
  const scope=focused.closest('aside,header,dialog,#directory,#viewport');
  const cursor=focused.selectionStart;
  const sdk=sdkReady(), showTable=!!s.table;
  const panel=$('#detail'), sidebar=$('#layers'), table=$('#directory');
  const statusMarkup=(manifestError?'<strong>Không tải được danh mục dữ liệu.</strong><button data-act="reload">Thử lại</button>':'')+notice(s.status,s.connectionStage);
  $('#notice').hidden=!statusMarkup;
  replace($('#notice'),statusMarkup);
  viewport.inert=showTable;
  panel.inert=!showingPanel();
  sidebar.inert=mobile.matches && s.panel!=='layers';
  viewport.classList.toggle('live',sdk);
  $('#map').inert=!sdk;
  $('#preview').inert=sdk;
  table.hidden=!showTable;
  if(showTable)replace(table,directory(s));
  $('#active').textContent=ids.filter(id=>s.visible[id]).length;
  sidebar.hidden=mobile.matches && s.panel!=='layers';
  const scroll=sidebar.scrollTop;
  const keyOpen=sidebar.querySelector('details')?.open;
  if(keyOpen!=null)s.showKey=keyOpen;
  replace(sidebar,layerPanel(s));
  sidebar.scrollTop=scroll;
  panel.hidden=!showingPanel();
  if (!panel.hidden)replace(panel,detail(s));
  for(const el of [panel,sidebar]){
    const compact=!!(s.compact && mobile.matches && !el.hidden);
    el.classList.toggle('compact',compact);
    const toggle=el.querySelector('[data-act=collapse]');
    if(toggle){
      toggle.setAttribute('aria-expanded',!compact);
      toggle.setAttribute('aria-label',compact?'Mở rộng':'Thu gọn');
    }
  }
  $('#legend').hidden=!s.legend;
  replace($('#legend'),legend(s));
  $('#legend-toggle').setAttribute('aria-expanded',!!s.legend);
  input.disabled=!s.wards.size;
  $('main').classList.toggle('with-detail',!panel.hidden);
  $('main').classList.toggle('sheet',mobile.matches && !!s.panel);
  main.classList.toggle('folded',!!s.compact);
  $('[data-act=layers]').setAttribute('aria-expanded',!sidebar.hidden);
  const dir=$('[data-act=directory]');
  dir.setAttribute('aria-expanded',showTable);
  replace(dir,showTable?icon('province')+'Bản đồ':icon('table')+'Danh mục');
  $('#lookup kbd').hidden=!!input.value;
  if(!focused.isConnected && key){
    const next=scope?.querySelector(key) || $(key);
    next?.focus({preventScroll:true});
    if(cursor!=null && next?.setSelectionRange)next.setSelectionRange(cursor,cursor);
  }
  updateMap();
}
function remember(){
  const trigger=document.activeElement;
  if(!s.panel || !previousFocus?.isConnected || trigger.closest('header'))previousFocus=trigger;
}
function openPanel(kind){
  remember();s.panel=kind;s.legend=false;s.table=false;s.compact=false;
  render();
  const panel=kind==='layers'?$('#layers'):$('#detail');
  panel.scrollTop=0; panel.querySelector('.close')?.focus({preventScroll:true});
}
function closePanel(){
  const layers=s.panel==='layers';
  if(!layers){preview.stop();map?.stop();}
  s.compact=false;
  s.panel=null;s.point=null;s.coincident=null;
  if (!layers && !(s.spec?.roads.file==='wards' && s.visible.roads && s.ward)) {s.ward=null; input.value='';clearSuggestions();}
  render();
  if(previousFocus?.isConnected && previousFocus.offsetWidth) previousFocus.focus({preventScroll:true});
  else input.focus({preventScroll:true});
}
function clearSuggestions(){
  suggestions.hidden=true; input.setAttribute('aria-expanded','false');
  input.removeAttribute('aria-activedescendant');
  $('[data-act="clear"]').hidden=!input.value;
  $('#lookup kbd').hidden=!!input.value;
}
function suggest() {
  options=search([...s.wards.values()],input.value).slice(0,8);active=0;
  suggestions.innerHTML=options.map((f,i)=>`<button type="button" id="opt${i}" role="option" tabindex="-1" data-act="ward" data-id="${f.id}">${esc(f.properties.name)}<small>${f.id}</small></button>`).join('')||'<p>Không tìm thấy đơn vị phù hợp.</p>';
  $('[data-act="clear"]').hidden=!input.value;
  $('#lookup kbd').hidden=!!input.value;
  suggestions.hidden=false;input.setAttribute('aria-expanded','true');highlight();
}
function highlight(){
  const selected=$('#opt'+active);
  suggestions.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b===selected));
  if (selected) {input.setAttribute('aria-activedescendant',selected.id);selected.scrollIntoView({block:'nearest'});}
  else input.removeAttribute('aria-activedescendant');
}
function focusSelection(f){
  camera()?.focus(f);
  if(s.status==='loading')map?.focus(f);
}
function choose(f){
  if(!f)return;
  if (s.kind && f.properties.kind!==s.kind)s.kind='';
  const sorted=[...s.wards.values()].filter(x=>!s.kind || x.properties.kind===s.kind).sort(byName);
  const pos=sorted.findIndex(x=>x.id===f.id);
  s.page=Math.max(0,Math.floor(pos/15));
  s.ward=f;s.point=null;s.coincident=null;s.table=false;
  input.value=f.properties.name;clearSuggestions();
  openPanel('detail');focusSelection(f);

}
function choosePoint(f) {
  if(!f)return;
  s.returnList=s.panel==='list';
  const id=pointType(f);
  s.visible[id]=true;s.point=f;s.coincident=null;s.table=false;
  openPanel('detail');focusSelection(f);
}
input.addEventListener('input',suggest);
input.addEventListener('click',suggest);
input.addEventListener('keydown',e=>{
  if(['ArrowDown','ArrowUp'].includes(e.key)) {
    e.preventDefault();
    if(suggestions.hidden)return suggest();
    if (options.length)active=(active+options.length+(e.key==='ArrowDown'?1:-1))%options.length;
    highlight();
  }else if(e.key==='Enter'&&!suggestions.hidden){e.preventDefault();choose(options[active]);}
});
$('#lookup').addEventListener('focusout',e=>{if(!$('#lookup').contains(e.relatedTarget))clearSuggestions();});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#lookup'))clearSuggestions();});
document.addEventListener('keydown',e=>{
  if(dialog.open)return;
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches('input,select,textarea')){
    e.preventDefault();input.focus();input.select();return;
  }
  if(e.key!=='Escape')return;
  if(!suggestions.hidden)clearSuggestions();
  else if(s.legend){s.legend=false;render();$('#legend-toggle').focus();}
  else if(s.panel)closePanel();
  else if(s.table){s.table=false;render();$('[data-act=directory]').focus();}
});
function filter(id,value){
  s.filters[id]=value;s.pointPage=0;
  if(s.coincident?.some(f=>pointType(f)===id) || (s.point && pointType(s.point)===id)){
    s.point=null;s.coincident=null;s.list=id;s.panel='list';
  }
  render();
}
document.addEventListener('change',e=>{
  if(e.target.id==='poi-filter')filter('poi',e.target.value);
  if(e.target.id==='metric'){s.metric=e.target.value;render();}
  if(e.target.id==='kind'){s.kind=e.target.value;s.page=0;render();$('.rows').scrollTop=0;}
  if(e.target.id==='road-kind'){s.roadKind=e.target.value;s.roadPage=0;render();}
});
document.addEventListener('input',e=>{if(e.target.id==='companies-filter'&&!e.isComposing)filter('companies',e.target.value);});
document.addEventListener('compositionend',e=>{if(e.target.id==='companies-filter')filter('companies',e.target.value);});
$('#layers').addEventListener('toggle',e=>{if(e.target.matches('details'))s.showKey=e.target.open;},true);
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');
  if(!b)return;
  const {act,id,kind}=b.dataset;
  switch(act) {
    case 'collapse':
      s.compact=!s.compact;
      if(s.compact)b.closest('aside').scrollTop=0;
      render();break;
    case 'clear':preview.stop();map?.stop();input.value='';clearSuggestions();s.ward=null;s.point=null;s.panel=null;s.coincident=null;render();input.focus();break;
    case 'ward':choose(s.wards.get(id));break;
    case 'layers':if(s.panel==='layers')closePanel();else openPanel('layers');break;
    case 'list':
      if(!s.point||s.list!==id||!s.returnList)s.pointPage=0;
      s.point=null;s.list=id;s.coincident=null;s.visible[id]=true;openPanel('list');break;
    case 'point':choosePoint(s.data[kind].features.find(f=>String(f.id)===id));break;
    case 'close':if(dialog.open)dialog.close();else closePanel();break;
    case 'roads':s.coincident=null;s.point=null;s.list='roads';s.roadPage=0;openPanel('list');break;
    case 'more-points':s.pointPage+=Number(id);render();$('#detail').scrollTop=0;break;
    case 'more-roads':s.roadPage+=Number(id);render();$('#detail').scrollTop=0;break;
    case 'sources':dialog.innerHTML=sources(s);dialog.showModal();dialog.scrollTop=0;break;
    case 'reload':boot();break;
    case 'retry':
      if(id==='roads'&&s.spec.roads.file==='wards'){syncRoads(true);render();}
      else load(id);
      break;
    case 'switch':
      s.visible[id]=!s.visible[id];
      if(!s.visible[id] && (s.coincident?.some(f=>pointType(f)===id) || (s.point && pointType(s.point)===id) || (s.panel==='list'&&s.list===id))){
        s.point=null;s.coincident=null;s.panel=s.ward?'detail':null;
      }
      if(s.visible[id] && !s.data[id] && s.spec[id].file!=='wards')load(id);else render();
      break;
    case 'reset':filter(id,'');break;
    case 'next':case 'back':s.page+=act==='next'?1:-1;render();$('.rows').scrollTop=0;break;
    case 'legend':s.legend=!s.legend;render();break;
    case 'directory':
      s.table=!s.table;s.panel=null;s.point=null;s.coincident=null;s.legend=false;s.compact=false;
      render();if(s.table)$('#kind')?.focus();break;
    case 'plus':case 'minus':camera()?.zoom(act==='plus'?1:-1);break;
    case 'home':map?.stop();s.panel=null;s.ward=null;s.point=null;input.value='';clearSuggestions();render();camera()?.home();break;
  }
});
async function load(id) {
  if(s.pending[id])return;
  if(s.errors[id]==='map')delete s.data[id];
  s.pending[id]=true;delete s.errors[id];render();
  try {
    const fc=await loadLayer(id,s.spec[id]);
    s.data[id]=fc;
    if(id==='population')s.pops=new Map(fc.features.map(f=>[f.properties.ward_code,f]));
    if(id==='wards'||id==='population'){
      s.wards=new Map((s.data.wards || s.data.population).features.map(f=>[f.properties.ward_code,f]));
      if(s.ward)s.ward=s.wards.get(s.ward.id);
    }
  } catch {s.errors[id]='load';}
  finally {s.pending[id]=false;render();}
}
async function boot(){
  manifestError=false;
  try{
    const manifest=await (await request('./data/manifest.json')).json();
    s.spec=normalize(manifest);
    s.local=manifest.version===2;
    if(s.local){
      const coverage=Object.values(manifest.coverage_by_ward);
      s.coverage=Object.fromEntries(['roads','poi','businesses'].map(id=>
        [id,coverage.filter(c=>c[id]>0).length+'/'+coverage.length]));
    }
  }
  catch{manifestError=true;render();return;}
  await Promise.all(ids.filter(id=>id!=='roads'||(s.visible.roads && s.spec.roads.file!=='wards')).map(load));
}
// The only entry point is the same-origin configuration, never a manual picker.
// Invalidate late callbacks on navigation (including back/forward cache).
let connectionEpoch=0, configRequest;
function connectMap(token,epoch){
  map=createMap({container:$('#map'),mode:'auto',token,insets,onSelect,onStatus:(status,stage)=>{
      if(epoch!==connectionEpoch)return;
      s.connectionStage=stage;s.status=status;
      if(!sdkReady()&&status!=='loading')for(const id of ids)if(s.errors[id]==='map')delete s.errors[id];
      render();
      if(!sdkReady()&&status!=='loading'&&(s.point||s.ward))preview.focus(s.point||s.ward);
    },
    onLayerError:id=>{if(epoch===connectionEpoch){s.errors[id]='map';render();}}
  });
  updateMap();
  if(s.status==='loading'&&(s.ward||s.point))map.focus(s.point||s.ward);
}
function resetConnection(){
  const epoch=++connectionEpoch;
  configRequest?.abort();configRequest=null;
  map?.destroy();map=null;
  for(const id of ids)if(s.errors[id]==='map')delete s.errors[id];
  return epoch;
}
mobile.addEventListener('change',()=>{s.compact=false;if(!mobile.matches&&s.panel==='layers')s.panel=null;render();});
new ResizeObserver(()=>{preview.resize();map?.resize();}).observe($('#viewport'));
window.addEventListener('pagehide',resetConnection);
window.addEventListener('pageshow',e=>{if(e.persisted)autoConnect();});
async function autoConnect(){
  const epoch=resetConnection();
  s.status='checking';s.connectionStage=undefined;render();
  const controller=configRequest=new AbortController();
  try {
    const response=await fetch('./config.json',{cache:'no-store',redirect:'error',
      headers:{'X-Atlas-Config':'1'},signal:AbortSignal.any([controller.signal,AbortSignal.timeout(3500)])});
    if(epoch!==connectionEpoch)return;
    if(!response.ok)throw Error('configuration');
    const {token}=await response.json();
    if(epoch!==connectionEpoch)return;
    if(typeof token==='string'&&token.trim())connectMap(token,epoch);
    else {s.status='missing';render();}
  } catch {
    if(epoch!==connectionEpoch)return;
    s.status='config-error';render();
  } finally {if(configRequest===controller)configRequest=null;}
}
render();boot();autoConnect();
