import {nearby,geocode,distinct,place} from './navigation.js';
import {createSearchBox} from './searchbox.js';
import {createTrip} from './trip.js';
import {ids,pointIds,search,normalize,request,loadLayer,loadRoadOverview,points,thresholds,byName} from './domain.js';
import {esc,notice,layerPanel,legend,detail,directory,sources,pointType} from './views.js';
import {icon} from './icons.js';
import {createMap,basemaps,DEFAULT_BASEMAP} from './wemap.js';

import {createPreview} from './preview.js';

const $=selector=>document.querySelector(selector);
const mobile=matchMedia('(max-width:720px)');
const input=$('#search'), suggestions=$('#suggestions'), dialog=$('#sources');
const s={loadingManifest:true,data:{},visible:{province:true,wards:true},pending:{},errors:{},filters:{poi:'',companies:''},
  wards:new Map(),pops:new Map(),metric:'population',kind:'',page:0,status:'checking',showKey:false};
let map,previousFocus,manifestError=false;
// Base map choice: only a style id from the SDK catalogue is stored, nothing personal.
const BASEMAP_KEY='atlas-hp-basemap';
function savedBasemap(){
  try{const id=localStorage.getItem(BASEMAP_KEY);return basemaps.some(b=>b.id===id)?id:DEFAULT_BASEMAP;}
  catch{return DEFAULT_BASEMAP;}
}
s.basemap={id:savedBasemap(),state:'unavailable',failed:new Set()};
// The short guide shows until it is dismissed once on this device.
const GUIDE_KEY='atlas-hp-guide';
try{s.guide=!localStorage.getItem(GUIDE_KEY);}catch{s.guide=true;}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const showingPanel=()=>['detail','list'].includes(s.panel);
const panelOf=kind=>kind==='layers'?$('#layers'):kind==='trip'?$('#trip'):$('#detail');
function replace(el,html) {
  if(el.lastRender===html)return;
  el.innerHTML=html;
  el.lastRender=html;
}
const viewport=$('#viewport'), main=$('main');
const sdkReady=()=>s.status==='ready'||s.status==='ready-local';
const preview=createPreview({canvas:$('#preview'),dropPin:at=>trip.drop(at),insets,onSelect});
const camera=()=>sdkReady()?map:s.status==='fallback'?preview:null;
// The whole-city view ignores the open panel: next to it a narrow map would zoom out to half the country.
function insets(overview){
  if(overview)return {left:12,right:16,top:16,bottom:86};
  // Use the sheet's final height even when a new choice interrupts expansion.
  const lift=mobile.matches && s.panel ? (s.compact?64:Math.min(main.parentElement.clientHeight*.41,350)) : 0;
  // Wide maps also keep the zoom buttons beside the panel clear, so they do not cover the end of a route.
  const right=!mobile.matches && s.panel && s.panel!=='layers'?panelOf(s.panel).offsetWidth+(viewport.clientWidth>700?86:34):16;
  return {left:12,right,top:16,bottom:86+lift};
}
function onSelect(id,features){
  // While planning a trip, a stray tap on a region must not replace the directions panel.
  if(id==='wards'&&s.panel==='trip')return;
  if(id==='wards')choose(features[0]);
  else if(features.length===1)choosePoint(features[0]);
  else {s.pointPage=0;s.coincident=features;s.list=id;s.point=s.place=null;openPanel('list');}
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
    // A place opened from search stays on the map even when the list filter would hide it.
    const chosen=s.point&&pointType(s.point)===id&&!cache[id].collection.features.includes(s.point)?s.point:null;
    if(cache[id].chosen!==chosen)Object.assign(cache[id],{chosen,shown:chosen?{...cache[id].collection,features:[...cache[id].collection.features,chosen]}:null});
    layers[id]=cache[id].shown||cache[id].collection;
  }
  const picked=s.point?{id:pointType(s.point),feature:s.point}:null;
  if(s.visible.roads&&s.data.roadsMain)layers.roadsMain=s.data.roadsMain;
  const state={layers,visible:{...s.visible},metric:s.metric,breaks:thresholds[s.metric],selection:s.ward,picked};
  if(s.status==='fallback')preview.update(state);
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
// The overview is a convenience: a failure only hides city-wide main roads, never ward roads.
let overviewRequest;
function syncOverview(){
  if(s.spec?.roads.file!=='wards'||!s.visible.roads||s.data.roadsMain||overviewRequest||s.overviewError)return;
  const job=overviewRequest=new AbortController();
  loadRoadOverview(s.revision,job.signal)
    .then(data=>{s.data.roadsMain=data;})
    .catch(()=>{s.overviewError=true;})
    .finally(()=>{if(overviewRequest===job){overviewRequest=null;render();}});
}
function render(){
  syncRoads();syncOverview();
  const focused=document.activeElement;
  const key=focused?.id ? '#'+focused.id : focused?.dataset?.act ?
    `[data-act="${focused.dataset.act}"]${focused.dataset.id?`[data-id="${CSS.escape(focused.dataset.id)}"]`:''}`:null;
  const scope=focused.closest('aside,header,dialog,#directory,#viewport');
  const cursor=focused.selectionStart;
  const sdk=sdkReady(), showTable=!!s.table;
  const panel=$('#detail'), sidebar=$('#layers'), table=$('#directory');
  const statusMarkup=(manifestError?'<strong>Không tải được danh mục dữ liệu.</strong><button data-act="reload">Thử lại</button>':'')+(s.status==='fallback'?notice(s.status):'');
  const fallback=s.status==='fallback',waiting=!sdk&&!fallback;
  const gate=$('#mapGate');
  gate.hidden=!waiting;
  viewport.classList.toggle('waiting',waiting);
  const loading=['checking','loading'].includes(s.status);
  gate.classList.toggle('loading',loading);
  $('#map').setAttribute('aria-busy',String(loading));
  if(waiting)replace(gate,notice(s.status));
  $('#preview').hidden=!fallback;
  $('#notice').hidden=!statusMarkup;
  replace($('#notice'),statusMarkup);
  viewport.inert=showTable;
  panel.inert=!showingPanel();
  const tripPanel=$('#trip');
  tripPanel.hidden=tripPanel.inert=s.panel!=='trip';
  sidebar.inert=mobile.matches && s.panel!=='layers';
  viewport.classList.toggle('live',sdk);
  $('#map').inert=!sdk;
  $('#preview').inert=!fallback;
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
  for(const el of [panel,sidebar,tripPanel]){
    const compact=!!(s.compact && mobile.matches && !el.hidden);
    el.classList.toggle('compact',compact);
    const toggle=el.querySelector('[data-act=collapse]');
    if(toggle){
      toggle.setAttribute('aria-expanded',!compact);
      toggle.setAttribute('aria-label',compact?'Mở rộng':'Thu gọn');
    }
  }
  $('#legend').hidden=!s.legend;
  $('#guide').hidden=!s.guide||waiting||!!s.panel||showTable||!!s.legend;
  replace($('#legend'),legend(s));
  $('#legend-toggle').setAttribute('aria-expanded',!!s.legend);
  input.disabled=!s.wards.size&&!pointIds.some(id=>s.data[id]);
  $('main').classList.toggle('with-detail',!panel.hidden||!tripPanel.hidden);
  $('main').classList.toggle('sheet',mobile.matches && !!s.panel);
  main.classList.toggle('folded',!!s.compact);
  $('[data-act=layers]').setAttribute('aria-expanded',!sidebar.hidden);
  $('[data-act=directions]').setAttribute('aria-expanded',s.panel==='trip');
  const dir=$('[data-act=directory]');
  dir.setAttribute('aria-expanded',showTable);
  replace(dir,showTable?icon('province')+'Bản đồ':icon('table')+'Danh mục');
  syncClear();
  if(!focused.isConnected && key){
    const next=scope?.querySelector(key) || $(key);
    next?.focus({preventScroll:true});
    if(cursor!=null && next?.setSelectionRange)next.setSelectionRange(cursor,cursor);
  }
  updateMap();plot();
}
function remember(){
  const trigger=document.activeElement;
  if(!s.panel || !previousFocus?.isConnected || trigger.closest('header'))previousFocus=trigger;
}
function openPanel(kind){
  remember();
  // A route being looked up keeps going behind another panel; only pinning needs the map.
  if(kind==='trip')s.trip=true;else trip.unpin();
  s.panel=kind;s.legend=false;s.table=false;s.compact=false;
  render();
  const panel=panelOf(kind);
  panel.scrollTop=0; panel.querySelector('.close')?.focus({preventScroll:true});
}
function closePanel(){
  const layers=s.panel==='layers',wasTrip=s.panel==='trip';
  if(s.panel==='trip'){trip.suspend();s.trip=false;}
  if(!layers){preview.stop();map?.stop();}
  s.compact=false;
  // Closing a place or the layer sheet returns to a trip that is still being planned.
  s.panel=s.trip?'trip':null;s.point=s.place=null;s.coincident=null;
  if (!layers && !(s.spec?.roads.file==='wards' && s.visible.roads && s.ward)) {s.ward=null; input.value='';clearSuggestions();}
  render();
  const back=previousFocus?.isConnected && previousFocus.offsetWidth && !(wasTrip && mobile.matches && previousFocus===input);
  if(back) previousFocus.focus({preventScroll:true});
  // After directions, focusing the search field would only open the on-screen keyboard on phones.
  else if(wasTrip)$('[data-act=directions]').focus({preventScroll:true});
  else input.focus({preventScroll:true});
}
function syncClear(){
  $('[data-act="clear"]').hidden=!input.value;
  $('#lookup kbd').hidden=!!input.value;
}
let providerKey='';
const atlas=q=>({label:'Địa điểm trong Atlas',items:nearby(s,q)});
const remote=q=>providerKey&&(async(signal,known)=>
  distinct(await geocode(q,providerKey,signal,s.wards),known.filter(x=>x.xy)).slice(0,6));
const lookup=createSearchBox({input,list:suggestions,remote,onPick:pick,onType:syncClear,local:q=>[
  {label:'Xã, phường, đặc khu',items:search([...s.wards.values()],q).slice(0,5).map(f=>({ward:f,kind:'wards',name:f.properties.name,address:'Mã '+f.id}))},
  atlas(q)]});
function clearSuggestions(){lookup.close();syncClear();}
function pick(x){
  if(x.ward&&!x.xy)return choose(x.ward);
  input.value=x.name;syncClear();
  const ward=s.ward;
  s.ward=null;
  if(x.f)return choosePoint(x.f,ward);
  s.point=null;s.coincident=null;s.table=false;s.place=x;
  openPanel('detail');focusSelection({geometry:{type:'Point',coordinates:x.xy}});
}
const trip=createTrip({local:q=>[atlas(q)],remote,getKey:()=>providerKey,getWards:()=>s.wards,onChange:plot,
  onRoute:line=>{if(s.panel==='trip')focusSelection({geometry:{type:'LineString',coordinates:line}});}});
// Markers are rebuilt only when the trip, the chosen place or the renderer changes.
let plotted=[];
function plot(){
  const view=camera();
  if(!view)return;
  const next=[view,s.trip&&trip.stops[0],s.trip&&trip.stops[1],s.trip?trip.line:null,s.panel==='detail'&&s.place||null];
  if(next.every((x,i)=>x===plotted[i]))return;
  plotted=next;
  view.itinerary(next.slice(1,3),next[3],next[4]);
}
function openTrip(end,x){
  s.table=false;
  openPanel('trip');trip.resume();
  if(x)trip.set(end,x);
  else if(!mobile.matches)trip.focus();
}
// What the reader is looking at, used to restore the view after the renderer changes.
function current(){
  if(s.panel==='trip')return trip.line&&{geometry:{type:'LineString',coordinates:trip.line}};
  return s.place?{geometry:{type:'Point',coordinates:s.place.xy}}:s.point||s.ward;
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
  s.ward=f;s.point=s.place=null;s.coincident=null;s.table=false;
  input.value=f.properties.name;clearSuggestions();
  openPanel('detail');focusSelection(f);

}
function choosePoint(f,ward=s.ward) {
  if(!f)return;
  // Keep the list the reader came from; opening further places from search must not lose it.
  if(s.panel==='list')s.returnList={id:s.list,ward,scroll:$('#detail').scrollTop};
  else if(s.panel!=='detail'||!s.point)s.returnList=null;
  const id=pointType(f);
  s.visible[id]=true;s.point=f;s.place=null;s.coincident=null;s.table=false;
  openPanel('detail');focusSelection(f);
}
document.addEventListener('keydown',e=>{
  if(dialog.open)return;
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches('input,select,textarea')){
    e.preventDefault();input.focus();input.select();return;
  }
  if(e.key!=='Escape')return;
  if(trip.pinning)trip.unpin();
  else if(s.legend){s.legend=false;render();$('#legend-toggle').focus();}
  else if(s.panel)closePanel();
  else if(s.table){s.table=false;render();$('[data-act=directory]').focus();}
});
function filter(id,value){
  s.filters[id]=value;s.pointPage=0;
  if(s.coincident?.some(f=>pointType(f)===id) || (s.point && pointType(s.point)===id)){
    s.point=s.place=null;s.coincident=null;s.list=id;s.panel='list';
  }
  render();
}
document.addEventListener('change',e=>{
  if(e.target.id==='poi-filter')filter('poi',e.target.value);
  if(e.target.id==='metric'){s.metric=e.target.value;render();}
  if(e.target.id==='kind'){s.kind=e.target.value;s.page=0;render();$('.rows').scrollTop=0;}
  if(e.target.id==='road-kind'){s.roadKind=e.target.value;s.roadPage=0;render();}
  if(e.target.name==='basemap'&&e.target.checked)chooseBasemap(e.target.value);
});
document.addEventListener('input',e=>{if(e.target.id==='companies-filter'&&!e.isComposing)filter('companies',e.target.value);});
document.addEventListener('compositionend',e=>{if(e.target.id==='companies-filter')filter('companies',e.target.value);});
$('#layers').addEventListener('toggle',e=>{if(e.target.matches('details'))s.showKey=e.target.open;},true);
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');
  if(!b)return;
  const {act,id,kind}=b.dataset;
  switch(act) {
    case 'reconnect':autoConnect();input.focus({preventScroll:true});break;
    case 'fallback':
      resetConnection();s.status='fallback';render();preview.resize();
      if(current())preview.focus(current());
      $('#preview').focus({preventScroll:true});break;
    case 'collapse':
      s.compact=!s.compact;
      if(s.compact)b.closest('aside').scrollTop=0;
      render();break;
    case 'clear':
      // Clearing text typed next to an open list keeps the list; only a chosen ward or place is dropped with its name.
      if(s.panel==='list'&&!(s.ward&&input.value===s.ward.properties.name)){input.value='';clearSuggestions();input.focus();break;}
      preview.stop();map?.stop();input.value='';clearSuggestions();s.ward=null;s.point=s.place=null;s.panel=s.trip?'trip':null;s.coincident=null;render();input.focus();break;
    case 'directions':if(s.panel==='trip')closePanel();else openTrip();break;
    case 'trip':openTrip(Number(id),s.place||place(s.point,s));break;
    case 'ward':choose(s.wards.get(id));break;
    case 'layers':if(s.panel==='layers')closePanel();else openPanel('layers');break;
    case 'list':
      {const back=s.point&&s.returnList?.id===id?s.returnList:null;
      if(back)s.ward=back.ward;else s.pointPage=0;
      s.point=s.place=null;s.list=id;s.coincident=null;s.returnList=null;s.visible[id]=true;openPanel('list');
      if(back)$('#detail').scrollTop=back.scroll;}
      break;
    case 'point':choosePoint(s.data[kind].features.find(f=>String(f.id)===id));break;
    case 'close':if(dialog.open)dialog.close();else closePanel();break;
    case 'roads':s.coincident=null;s.point=s.place=null;s.list='roads';s.roadPage=0;openPanel('list');break;
    case 'more-points':s.pointPage+=Number(id);render();$('#detail').scrollTop=0;break;
    case 'more-roads':s.roadPage+=Number(id);render();$('#detail').scrollTop=0;break;
    case 'sources':dialog.innerHTML=sources(s);dialog.showModal();dialog.scrollTop=0;break;
    case 'reload':boot();break;
    case 'retry':
      if(id==='roads'&&s.spec.roads.file==='wards'){syncRoads(true);render();}
      else load(id);
      break;
    case 'retry-overview':s.overviewError=false;render();break;
    case 'guide':s.guide=true;s.legend=false;s.table=false;if(s.panel)closePanel();render();$('#guideTitle').focus({preventScroll:true});break;
    case 'guide-close':s.guide=false;try{localStorage.setItem(GUIDE_KEY,'1');}catch{}
      render();(mobile.matches?$('[data-act=layers]'):input).focus({preventScroll:true});break;
    case 'switch':
      s.visible[id]=!s.visible[id];
      if(id==='roads')s.overviewError=false;
      if(!s.visible[id] && (s.coincident?.some(f=>pointType(f)===id) || (s.point && pointType(s.point)===id) || (s.panel==='list'&&s.list===id))){
        s.point=s.place=null;s.coincident=null;s.panel=s.ward?'detail':s.trip?'trip':null;
      }
      if(s.visible[id] && !s.data[id] && s.spec[id].file!=='wards')load(id);else render();
      break;
    case 'reset':filter(id,'');break;
    case 'next':case 'back':s.page+=act==='next'?1:-1;render();$('.rows').scrollTop=0;break;
    case 'legend':s.legend=!s.legend;render();break;
    case 'directory':
      s.table=!s.table;s.panel=null;s.trip=false;trip.suspend();s.point=s.place=null;s.coincident=null;s.legend=false;s.compact=false;
      render();if(s.table)$('#kind')?.focus();break;
    case 'plus':case 'minus':camera()?.zoom(act==='plus'?1:-1);break;
    case 'home':map?.stop();s.panel=s.trip?'trip':null;s.ward=null;s.point=s.place=null;s.page=0;input.value='';clearSuggestions();render();camera()?.home();break;
  }
});
async function load(id) {
  if(s.pending[id])return render();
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
  manifestError=false;s.loadingManifest=true;render();
  try{
    const manifest=await (await request('./data/manifest.json')).json();
    s.spec=normalize(manifest);s.revision=manifest.revision?.id;
    s.local=manifest.version===2;
    if(s.local){
      const coverage=Object.values(manifest.coverage_by_ward);
      s.coverage=Object.fromEntries(['roads','poi','businesses'].map(id=>
        [id,coverage.filter(c=>c[id]>0).length+'/'+coverage.length]));
    }
  }
  catch{manifestError=true;s.loadingManifest=false;render();return;}
  s.loadingManifest=false;
  await Promise.all(ids.filter(id=>id!=='roads'||(s.visible.roads && s.spec.roads.file!=='wards')).map(load));
}
// The only entry point is the same-origin configuration, never a manual picker.
// Invalidate late callbacks on navigation (including back/forward cache).
let connectionEpoch=0, configRequest;
function connectMap(token,epoch,keyIssue){
  providerKey=token;
  if(keyIssue){s.status=keyIssue;render();return;}
  const mode='auto';
  s.keyIssue=keyIssue;
  s.basemap.state='unavailable';s.basemap.pending=null;
  map=createMap({container:$('#map'),mode,token,insets,onSelect,dropPin:at=>trip.drop(at),basemap:s.basemap.id,
    onBasemap:event=>{if(epoch===connectionEpoch)onBasemap(event);},
    onStatus:(status,stage)=>{
      // A remembered non-default style that failed to start must not break every later visit.
      if(['tile-error','style-error','error'].includes(status)&&s.basemap.id!==DEFAULT_BASEMAP){
        s.basemap.id=DEFAULT_BASEMAP;try{localStorage.removeItem(BASEMAP_KEY);}catch{}
      }
      if(epoch!==connectionEpoch)return;
      if(keyIssue&&!['loading','ready-local'].includes(status))status=keyIssue;
      s.connectionStage=stage;s.status=status;
      if(!sdkReady()&&status!=='loading')for(const id of ids)if(s.errors[id]==='map')delete s.errors[id];
      render();
      if(sdkReady()&&current())map?.focus(current());
    },
    onLayerError:id=>{if(epoch===connectionEpoch){s.errors[id]='map';render();}}
  });
  updateMap();
  if(s.panel==='trip')trip.resume();
  if(s.status==='loading'&&current())map.focus(current());
}
function chooseBasemap(id){
  if(!map?.basemap?.().available||s.basemap.state==='switching')return render();
  map.setBasemap(id);
}
function onBasemap({status,id,failed}){
  const b=s.basemap,switched=b.state==='switching';
  if(failed)b.failed.add(failed);
  b.state=status;b.lastFailed=failed;
  if(status==='switching')b.pending=id;
  else{
    b.pending=null;
    if(id)b.id=id;
    // Only a switch the reader made and the SDK drew is remembered; the initial 'ready' fires before load.
    if(switched&&(status==='ready'||(status==='error'&&id))){try{localStorage.setItem(BASEMAP_KEY,b.id);}catch{}}
  }
  render();
}
function resetConnection(){
  const epoch=++connectionEpoch;
  configRequest?.abort();configRequest=null;
  map?.destroy();map=null;
  for(const id of ids)if(s.errors[id]==='map')delete s.errors[id];
  return epoch;
}
mobile.addEventListener('change',()=>{s.compact=false;if(!mobile.matches&&s.panel==='layers')s.panel=s.trip?'trip':null;render();});
new ResizeObserver(()=>{preview.resize();map?.resize();}).observe($('#viewport'));
window.addEventListener('pagehide',()=>{resetConnection();$('#preview').hidden=true;});
window.addEventListener('pageshow',e=>{if(e.persisted)autoConnect();});
async function autoConnect(){
  const epoch=resetConnection();
  preview.stop();s.status='checking';s.connectionStage=undefined;render();
  const controller=configRequest=new AbortController();
  try {
    const response=await fetch('./config.json',{cache:'no-store',redirect:'error',
      headers:{'X-Atlas-Config':'1'},signal:AbortSignal.any([controller.signal,AbortSignal.timeout(3500)])});
    if(epoch!==connectionEpoch)return;
    if(!response.ok)throw Error('configuration');
    const {token}=await response.json();
    if(epoch!==connectionEpoch)return;
    if(typeof token==='string'&&token.trim())connectMap(token,epoch);
    else connectMap('',epoch,'missing');
  } catch {
    if(epoch!==connectionEpoch)return;
    connectMap('',epoch,'config-error');
  } finally {if(configRequest===controller)configRequest=null;}
}
render();boot();autoConnect();
