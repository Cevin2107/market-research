// Entry-point integration with synthetic same-origin configuration, never real credentials.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';

test('fresh Atlas entry automatically mounts SDK and restores usable GeoJSON on connection failures',async t=>{
  const elements=new Map(),windowEvents=new Map(),queries=[],requests=[],maps=[];
  let mobile=false,config='configured',styleStatus=200,releaseConfig;
  const held=new Promise(resolve=>{releaseConfig=resolve});
  const classes=()=>{const set=new Set();return {toggle(k,v){if(v)set.add(k);else set.delete(k)},contains:k=>set.has(k)}};
  const element=selector=>{
    if(!elements.has(selector))elements.set(selector,{id:selector,dataset:{},style:{},classList:classes(),hidden:false,
      clientWidth:0,clientHeight:0,parentElement:{clientHeight:800},offsetWidth:310,isConnected:true,scrollTop:0,
      value:'',innerHTML:'',querySelector:()=>null,closest:()=>null,addEventListener(){},setAttribute(){},
      getContext:()=>({}),remove(){},focus(){},removeAttribute(){}});
    return elements.get(selector);
  };
  const doc={querySelector(selector){queries.push(selector);return element(selector)},querySelectorAll:()=>[],
    activeElement:element('active'),addEventListener(){},createElement:()=>({remove(){}}),
    head:{append(asset){queueMicrotask(()=>asset.onload?.())}}};
  const fakeMap=opts=>{
    const events=new Map(),sources=new Map(),styles=new Map();
    const map={opts,events,sources,styles,removed:false,on:(k,v)=>events.set(k,v),off:k=>events.delete(k),
      remove(){this.removed=true},getStyle:()=>({layers:[]}),resize(){},fitBounds(){},stop(){},hasImage:()=>true,
      getSource:k=>sources.get(k),getLayer:k=>styles.get(k),addSource(k,v){sources.set(k,{...v,setData(d){this.data=d}})},
      addLayer:s=>styles.set(s.id,s),setLayoutProperty(k,p,v){styles.get(k).layout[p]=v},
      setPaintProperty(k,p,v){styles.get(k).paint[p]=v},dragPan:{enable(){}}};
    maps.push(map);return map;
  };
  const mocks={document:doc,window:{addEventListener:(k,v)=>windowEvents.set(k,v)},
    wemapgl:{supported:()=>true,Map:class{constructor(opts){return fakeMap(opts)}}},
    matchMedia:q=>({get matches(){return q.includes('max-width')?mobile:true},addEventListener(){}}),
    devicePixelRatio:1,ResizeObserver:class{observe(){}},Path2D:class{moveTo(){}lineTo(){}closePath(){}},
    requestAnimationFrame:()=>1,cancelAnimationFrame(){},
    fetch:async (input,options)=>{
      const u=String(input);requests.push(u.includes('apis.wemap.asia')?'style':u);
      if(u==='./config.json'){
        assert.equal(options.cache,'no-store');assert.equal(options.redirect,'error');
        assert.equal(options.headers['X-Atlas-Config'],'1');
        if(config==='configured'){await held;return Response.json({token:'test-fixture-only'})}
        if(config==='missing')return Response.json({token:''});
        return new Response(null,{status:503});
      }
      if(u.includes('apis.wemap.asia'))return Response.json({version:8,sources:{fixture:{type:'vector'}},layers:[]},{status:styleStatus});
      if(u.startsWith('./data/'))return new Response(readFileSync(new URL('../data/processed/sites1136/'+u.slice(7),import.meta.url)));
      throw Error('unexpected request');
    }
  };
  const old=new Map();for(const [k,v] of Object.entries(mocks)){old.set(k,Object.getOwnPropertyDescriptor(globalThis,k));Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true})}
  t.after(()=>{windowEvents.get('pagehide')?.();for(const [k,d] of old){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}});
  const wait=async predicate=>{for(let i=0;i<200;i++){if(predicate())return;await sleep(10)}assert.fail('Timed out waiting for app state')};
  await import('../src/app.js');
  assert.match(element('#notice').innerHTML,/kiểm tra cấu hình WeMap/);
  assert.equal(element('#viewport').classList.contains('live'),false);
  // Opening sources during configuration must not cancel the automatic connection.
  element('#sources').open=true;releaseConfig();
  await wait(()=>maps.length===1);maps[0].events.get('load')();
  await wait(()=>!element('#search').disabled);
  await wait(()=>maps[0].sources.has('hp-ward-lines'));
  assert.equal(element('#viewport').classList.contains('live'),true);
  assert.equal(element('#notice').hidden,true);
  assert.ok(maps[0].opts.style.sources.fixture);
  assert.equal(maps[0].opts.dragPan,true);
  for(const m of [false,true]){
    mobile=m;
    const markup=element('#layers').innerHTML;
    assert.equal((markup.match(/role="switch"/g)||[]).length,6);
    assert.doesNotMatch(markup,/data-act="(?:basemap|help|sdk-local|sdk-preview|restore-base)"/);
    // Keyed WeMap style: the six base style choices are enabled, the default one checked.
    assert.match(markup,/Bản đồ nền WeMap/);
    assert.equal((markup.match(/name="basemap"/g)||[]).length,6);
    assert.doesNotMatch(markup,/name="basemap"[^>]*disabled/);
    assert.match(markup,/value="osm-bright" checked/);
  }
  assert(!queries.some(q=>/browser-credential|connection-mode|connect-map/.test(q)));
  assert(!requests.some(u=>u.includes('roads')));
  // Real adapter denial path after the synthetic key is returned.
  windowEvents.get('pagehide')();styleStatus=403;windowEvents.get('pageshow')({persisted:true});
  await wait(()=>element('#notice').innerHTML.includes('401/403'));
  assert.equal(element('#viewport').classList.contains('live'),false);assert.equal(maps.length,1);assert.ok(maps[0].removed);
  assert.equal(element('#search').disabled,false);
  // No key: project layers still render through WeMap GL JS on a plain local style.
  windowEvents.get('pagehide')();config='missing';windowEvents.get('pageshow')({persisted:true});
  await wait(()=>maps.length===2);
  assert.equal(maps[1].opts.accessToken,undefined);assert.equal(maps[1].opts.style.sources.fixture,undefined);
  maps[1].events.get('load')();
  await wait(()=>element('#notice').innerHTML.includes('Chưa cấu hình khóa WeMap'));
  assert.match(element('#notice').innerHTML,/WeMap SDK · Nền trơn/);
  // Plain local style: the picker stays visible but disabled, with the reason in text.
  assert.equal((element('#layers').innerHTML.match(/name="basemap"[^>]*disabled/g)||[]).length,6);
  assert.match(element('#layers').innerHTML,/Chưa cấu hình khóa WeMap: đang dùng nền trơn/);
  assert.equal(element('#viewport').classList.contains('live'),true);
  await wait(()=>maps[1].sources.has('hp-wards'));
  // Configuration error and an SDK that cannot start: keep the Canvas preview, name the key problem.
  globalThis.wemapgl.supported=()=>false;
  windowEvents.get('pagehide')();config='error';windowEvents.get('pageshow')({persisted:true});
  await wait(()=>element('#notice').innerHTML.includes('Không đọc được cấu hình'));
  assert.match(element('#notice').innerHTML,/GeoJSON/);
  assert.equal(element('#viewport').classList.contains('live'),false);
  assert.equal((element('#layers').innerHTML.match(/role="switch"/g)||[]).length,6);
  assert.equal((element('#layers').innerHTML.match(/name="basemap"[^>]*disabled/g)||[]).length,6);
});
