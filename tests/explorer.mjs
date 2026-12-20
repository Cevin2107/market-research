// Local-only Chrome CDP acceptance test. No credentials, external requests or live WeMap.
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {once} from 'node:events';
import {mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs';
import {hash} from 'node:crypto';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';

const port=Number(process.env.PORT||43000+process.pid%10000);
const origin='http://127.0.0.1:'+port;
const chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
assert(existsSync(chrome),'Set CHROME_PATH to the browser executable');
const output='data/staging/atlas-qa/run-'+new Date().toISOString().replace(/\D/g,'');
mkdirSync(output,{recursive:true});
console.log('Chrome evidence',output);
const log={started:new Date().toISOString(),origin,checks:[],shots:[],roads:[],exceptions:[],external:[],sdkBlocked:[],live:false};
let server,manifest,regional,wards;
function pass(check,details={}){
  log.checks.push({check,...details});
  console.log('PASS',check);
}

// One isolated browser per viewport. CDP state and request timelines must stay separate.
async function browser(width,height){
  let chromeProcess,n=0,buf='',sessionId,failOnce=width===1440,holdPath,held,failRoad,retried=width!==1440;
  const roads=[],pending=new Map();
  function send(method,params={}) {
    const id=++n;
    return new Promise((ok,fail)=>{
      const timer=setTimeout(()=>{pending.delete(id);fail(Error('Timeout: '+method));},12000);
      pending.set(id,m=>{clearTimeout(timer);pending.delete(id);m.error?fail(Error(m.error.message)):ok(m.result);});
      chromeProcess.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
    });
  }
  async function route({requestId,request}){
    const url=new URL(request.url);
    if(url.origin!==origin){
      if (['https://unpkg.com/wemap-gl-js@0.0.4/dist/wemap-gl.js','https://unpkg.com/wemap-gl-js@0.0.4/dist/wemap-gl.css'].includes(request.url)) log.sdkBlocked.push({width,path:url.pathname});
      else log.external.push(url.origin);
      return send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});
    }
    if(/\/(?:raw|staging)\/|\.xlsx|\.pbf/.test(url.pathname))throw Error('Unreleased data requested');
    if(regional&&url.pathname==='/data/roads.geojson')throw Error('Monolithic roads requested');
    if(/^\/data\/\d{5}-roads-\d+\.geojson$/.test(url.pathname)){
      roads.push(url.pathname);
      if(url.pathname===holdPath){held=requestId;holdPath=null;return;}
      if(url.pathname===failRoad){
        failRoad=null;
        return send('Fetch.fulfillRequest',{requestId,responseCode:404});
      }
    }
    if(url.pathname==='/config.json')return send('Fetch.fulfillRequest',{requestId,responseCode:200,body:Buffer.from('{"token":"atlas-qa-fixture"}').toString('base64')});
    if(failOnce&&url.pathname==='/data/poi.geojson'){
      failOnce=false;return send('Fetch.fulfillRequest',{requestId,responseCode:404});
    }
    return send('Fetch.continueRequest',{requestId});
  }
  function data(chunk){
    buf+=chunk;
    while(buf.includes('\0')){
      const end=buf.indexOf('\0'), m=JSON.parse(buf.slice(0,end));
      buf=buf.slice(end+1);
      if(m.method==='Runtime.exceptionThrown')log.exceptions.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
      if(m.method==='Fetch.requestPaused')void route(m.params).catch(e=>log.exceptions.push(e.message));
      pending.get(m.id)?.(m);
    }
  }
  async function evaluate(expression){
    const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    assert(!r.exceptionDetails,r.exceptionDetails?.exception?.description);
    return r.result.value;
  }
  async function until(expression){
    for(let i=0;i<120;i++){if(await evaluate(expression))return;await wait(45);}
    assert.fail(expression);
  }
  const element=q=>'document.querySelector('+JSON.stringify(q)+')';
  const preview=element('#preview');
  const detail=element('#detail');
  const camera=()=>evaluate(preview+'.dataset.camera');
  const stable=async()=>{
    await until(preview+'.dataset.moving==="false" && document.getAnimations().every(a=>a.playState!=="running"||a.transitionProperty==="background-color"||a.transitionProperty==="color")');
    await evaluate('new Promise(resolve=>requestAnimationFrame(()=>resolve(true)))');
  };
  async function click(q){
    await stable();
    const pos=await evaluate('(()=>{const b='+element(q)+';if(!b)throw Error("Missing control "+'+JSON.stringify(q)+');b.scrollIntoView({block:"center",behavior:"instant"});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height}})()');
    assert(pos.width&&pos.height,'Hidden '+q);
    for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{x:pos.x,y:pos.y,type,button:'left',clickCount:1});
  }
  async function key(key){
    for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:{Tab:9,Enter:13,Escape:27,ArrowDown:40,ArrowUp:38}[key]});
  }
  async function snap(name){
    await stable();
    await until('document.documentElement.scrollWidth<=innerWidth && !document.querySelector("#map canvas")');
    const bytes=Buffer.from((await send('Page.captureScreenshot')).data,'base64');
    writeFileSync(output+'/'+name+'.png',bytes);
    log.shots.push({name,width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),sha256:hash('sha256',bytes)});
  }
  async function select(text){
    await evaluate('document.querySelector("#search").focus();document.querySelector("#search").select()');
    await send('Input.insertText',{text});
    await until('document.querySelector("#search").ariaExpanded==="true"');
    await key('Enter');
  }
  async function change(selector,value){
    await evaluate('(()=>{const s='+element(selector)+';s.value='+JSON.stringify(value)+';s.dispatchEvent(new Event("change",{bubbles:true}));})()');
    await stable();
    // Canvas cross-fades are driven by requestAnimationFrame independently of CSS.
    if(selector==='#metric')await wait(180);
  }
  function expected(code){return manifest.layers.roads.by_ward[code].shards.map(s=>'/data/'+s.file)}
  async function ward(code){
    await until(preview+'.dataset.ward==="'+code+'" && !'+detail+'.hidden && '+detail+'.innerText.includes("'+code+'")');
    await stable();
  }
  async function sample(){
    return evaluate('('+function(){
      const c=document.querySelector('#preview'),rect=c.getBoundingClientRect(),d=document.querySelector('#detail');
      const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      const box=d.hidden?null:d.getBoundingClientRect();
      let hash=0,highlight=0,visible=0;
      const colors=new Set();
      for(let i=0;i<data.length;i+=4){
        const rgb=data[i]*65536+data[i+1]*256+data[i+2];
        hash=(Math.imul(31,hash)+rgb)|0;
        if(i%128===0)colors.add(rgb);
        if(rgb!==0x007f80)continue;
        highlight++;
        const x=rect.left+i/4%c.width*rect.width/c.width,y=rect.top+Math.floor(i/4/c.width)*rect.height/c.height;
        if(x>0&&x<innerWidth&&y>0&&y<innerHeight&&(!box||x<box.left||x>box.right||y<box.top||y>box.bottom))visible++;
      }
      return {hash,highlight,visible,colors:colors.size,viewport:[innerWidth,innerHeight],camera:c.dataset.camera};
    }.toString()+')()');
  }
  async function verifyFit(code){
    // Project every source vertex into the canvas. No vertex may hide under the sheet.
    const {box,card,camera}=await evaluate('({box:'+preview+'.getBoundingClientRect().toJSON(),card:'+detail+'.getBoundingClientRect().toJSON(),camera:JSON.parse('+preview+'.dataset.camera)})');
    const [cx,cy,k]=camera,rad=Math.PI/180;
    const geom=wards.find(f=>f.id===code).geometry;
    const vertices=geom.coordinates.flat(geom.type==='Polygon'?1:2);
    for(const [lon,lat] of vertices){
      const x=box.x+box.width/2+(lon-106-cx)*k;
      const y=box.y+box.height/2+(21-Math.asinh(Math.tan(lat*rad))/rad-cy)*k;
      assert(x>box.left&&x<box.right&&y>box.top&&y<box.bottom,code+' outside viewport');
      assert(x<card.left||x>card.right||y<card.top||y>card.bottom,code+' hidden by detail');
    }
    return vertices.length;
  }
  async function openLayers(){
    if(await evaluate('document.querySelector("#layers").hidden'))await click('[data-act=layers]');
    await stable();
  }
  async function clearSelection(){
    if(await evaluate('!!document.querySelector("[data-act=clear]:not([hidden])")'))await click('[data-act=clear]');
    else if(await evaluate('!'+detail+'.hidden'))await key('Escape');
    await stable();
  }
  async function loadScreen(width,height,mode='no-preference'){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<721,deviceScaleFactor:1});
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:mode}]});
    const start=roads.length;
    await send('Page.navigate',{url:origin+'/?screen='+width+'-'+mode});
    await until('document.URL.endsWith("screen='+width+'-'+mode+'") && document.querySelector("#search:enabled") && document.querySelector("#mapGate").innerText.includes("Không tải được WeMap SDK")');
    assert(await evaluate('document.querySelector("#preview").hidden && document.querySelector("[data-act=reconnect]")!==null'));
    await click('[data-act=fallback]');
    await until('document.querySelector("#preview").dataset.camera && !document.querySelector("#preview").hidden');
    await evaluate('('+function(){
      window.motionQA=[];
      for(const type of ['animationstart','transitionstart'])document.addEventListener(type,e=>{
        if(!e.target.matches('#detail,#layers,#legend'))return;
        for(const effect of e.target.getAnimations()){
          const duration=effect.effect.getTiming().duration;
          window.motionQA.push({id:e.target.id,duration,type});
        }
      });
    }.toString()+')()');
    if(failOnce||!retried){
      await until('document.querySelector(".retry[data-id=poi]")');
      assert(await evaluate('!document.querySelector("#search").disabled'));
      await click('.retry[data-id=poi]');
      await until('!document.querySelector(".retry")');
      retried=true;
      pass(width+' · 404 POI retry with search still enabled');
    }
    await until('!document.querySelector("#layers").innerText.includes("Đang tải…")');
    await stable();
    assert.equal(roads.length,start,'Unexpected initial road fetch');
    assert(await evaluate('document.querySelector("#directory").hidden && document.body.innerText.includes("WeMap") && /xem trước|GeoJSON/i.test(document.body.innerText)'));
    const pixels=await sample();
    assert.deepEqual(pixels.viewport,[width,height]);assert(pixels.colors>8);
    pass(width+'×'+height+' '+mode+' · manual preview visible, no initial road requests',pixels);
  }

  async function screen(width,height){
    const mobile=width<721;
    await loadScreen(width,height);
    await snap('atlas-'+width);
    await key('Tab');assert(await evaluate('document.activeElement!==document.body'));
    // CDN denied automatically after the intercepted same-origin fixture; no UI control.
    assert(await evaluate('!document.querySelector("#viewport").classList.contains("live") && !document.querySelector("[data-act=basemap],[data-act=help],[data-act=sdk-local],[data-act=sdk-preview],#browser-credential,#connection-mode")'));
    assert(await evaluate('document.querySelector("#search:enabled")!==null && document.querySelectorAll("#layers [role=switch]").length===6'));
    assert(log.sdkBlocked.some(x=>x.width===width||width===1440));
    await snap('sdk-cdn-fallback-'+width);
    pass(width+' · automatic SDK request blocked, manual GeoJSON fallback');
    await click('[data-act=directory]');
    await until('!document.querySelector("#directory").hidden && document.querySelector("#directory .grid[data-id]")');
    assert(await evaluate('document.querySelector("#directory").innerText.includes("114")'));
    await snap('directory-'+width);
    await click('[data-act=directory]');
    await until('document.querySelector("#directory").hidden');
    const home=await camera();
    await click('#search');
    await send('Input.insertText',{text:'Hai Duong'});
    await key('ArrowDown');await key('ArrowUp');await key('Enter');
    await ward('10525');
    const text=await evaluate(detail+'.innerText');
    assert(text.includes('51.522 người')&&text.includes(regional?'OSM':'Chưa khảo sát'),text);
    assert(await evaluate('document.activeElement.matches("#detail .close")'));
    const focused=await sample();
    focused.verticesInView=await verifyFit('10525');
    assert.notEqual(focused.camera,home);
    assert(focused.visible>50,'Teal border is not visible above the sheet');
    await snap('detail-'+width);
    if(mobile){
      const h=await evaluate(detail+'.getBoundingClientRect().height');
      await click('#detail [data-act=collapse]');
      await until(detail+'.classList.contains("compact")');await stable();
      assert(await evaluate(detail+'.getBoundingClientRect().height<'+h));
      assert((await sample()).visible>50);
      await verifyFit('10525');
      await snap('compact-'+width);
      await click('#detail [data-act=collapse]');
      await until('!'+detail+'.classList.contains("compact")');
      await stable();
    }
    await key('Escape');
    await until(detail+'.hidden && document.activeElement.id==="search"');
    pass(width+' · directory, keyboard selection and restored focus'+(mobile?', compact sheet':''),focused);
    await select('Bach Long Vi');await ward('11948');
    const island=await evaluate(detail+'.innerText');
    const islandCount=manifest.coverage_by_ward?.['11948']?.poi;
    const islandPOI=islandCount?islandCount+' / '+islandCount+' điểm':'0 điểm trong bản trích OSM';
    assert(island.includes('686 người')&&(!regional||island.includes(islandPOI))&&island.includes('Chưa khảo sát'),island);
    await click('#detail .close');await until(detail+'.hidden && document.activeElement.id==="search"');
    await click('[data-act=home]');await stable();
    const roadStart=roads.length;
    await openLayers();
    assert.equal(await evaluate('document.querySelectorAll("[role=switch]").length'),6);
    if(mobile){
      await click('#layers [data-act=collapse]');await until('document.querySelector("#layers.compact")');
      await click('#layers [data-act=collapse]');await stable();
    }
    for(const id of ['province','wards','poi','population','companies','roads']){
      const q='[role=switch][data-id='+id+']';
      const before=await evaluate(element(q)+'.ariaChecked'),c=await camera();
      await click(q);await stable();
      assert.notEqual(await evaluate(element(q)+'.ariaChecked'),before,id);
      assert.equal(await camera(),c,'Camera moved on '+id);
      if(before==='true')await click(q);
    }
    assert.equal(roads.length,roadStart,'Roads loaded before selecting a ward');
    assert(await evaluate('!document.querySelector("#layers .basemaps, #layers [name=basemap]")'));
    if(regional)assert(await evaluate('document.querySelector("#layers").innerText.includes("Chọn xã")'));
    const people=await sample();
    await change('#metric','density_km2');
    const density=await sample();
    assert.notEqual(density.hash,people.hash,'Population metric did not repaint the map');
    assert.equal(density.camera,people.camera);
    assert.equal(await evaluate(preview+'.dataset.metric'),'density_km2');
    if(!await evaluate('document.querySelector(".sideLegend").open'))await click('.sideLegend summary');
    assert(await evaluate('document.querySelector(".sideLegend").innerText.includes("Người/km²")'));
    await change('#metric','population');
    assert(await evaluate('!document.querySelector("#legend").textContent.includes("Người/km²")'));
    await change('#metric','density_km2');
    assert(await evaluate('document.querySelector("#legend").textContent.includes("Người/km²")'));
    pass(width+' · six switches, color and legend sync, no camera drift, 0 POI vs unknown businesses',{population:people.hash,density:density.hash});
    if(mobile)await key('Escape');
    await stable();
    await click('#legend-toggle');
    await until('!document.querySelector("#legend").hidden');
    await snap('legend-'+width);
    await key('Escape');
    const motion=await evaluate('window.motionQA');
    assert(motion.every(({duration})=>duration<=260),'Long transition: '+JSON.stringify(motion));
    log.checks.push({check:width+' · CSS motion',motion});
    if(regional){
      await select('10525');await ward('10525');
      await until('document.querySelector("#detail [data-act=roads]")');
      assert.deepEqual(roads.slice(roadStart),expected('10525'));
      await click('#detail [data-act=roads]');
      await change('#road-kind','alley');
      assert(await evaluate('document.querySelector("#detail").innerText.includes("Phường Hải Dương")'));
      assert(await evaluate('document.querySelector("#road-kind [value=allAlleys]")!==null'));
      await clearSelection();
    }else{
      await openLayers();
      await click('#layers [data-act=roads]');
      await change('#road-kind','alley');
      assert(await evaluate('document.querySelector("#detail").innerText.includes("65 đoạn")'));
      await key('Escape');
    }
    await openLayers();
    await change('#poi-filter','bank');
    await click('#layers [data-act=list][data-id=poi]');
    await until('document.querySelector("#detail .result")');
    assert(await evaluate('Array.from(document.querySelectorAll("#detail .result")).every(row=>row.innerText.includes("Ngân hàng"))'));
    await click('#detail .result');
    // The first bank by name can come from either open source; the panel must name which one.
    assert(await evaluate('/OpenStreetMap|Overture Places/.test(document.querySelector("#detail").innerText)'));
    await key('Escape');await stable();
    await openLayers();
    assert.equal(await evaluate('document.querySelector("#poi-filter").value'),'bank');
    await click('#companies-filter');await send('Input.insertText',{text:'zzz'});
    assert(await evaluate('document.querySelector("#layers").innerText.includes("0 điểm khớp bộ lọc trong mẫu")'));
    await click('[data-act=reset][data-id=companies]');
    if(regional){await click('#companies-filter');await send('Input.insertText',{text:'hong phat'});}
    await click('#layers [data-act=list][data-id=companies]');
    await click('[data-act=point][data-id="way/743224594"]');
    await until('document.querySelector("#detail").innerText.includes("94 Trần Phú")');
    assert(await evaluate('document.querySelector("#detail .warn").innerText.length>0'));
    // Chosen point is highlighted on the map, not only listed in the panel.
    await until('document.querySelector("#preview").dataset.point==="way/743224594"');
    await snap('hong-phat-'+width);
    await click('header [data-act=sources]');
    assert(await evaluate('document.querySelector("#sources").open'));
    if(manifest.revision?.sites?.linked_poi)assert(await evaluate('document.querySelector("#sources").innerText.includes("Có '+manifest.revision.sites.linked_poi.toLocaleString('vi-VN')+' điểm đã tính ở lớp tiện ích.")'));
    await key('Escape');
    pass(width+' · '+(regional?'regional roads only':'pilot roads')+', alleys, POI and business filters, sources, no overflow',{requests:roads.slice(roadStart)});
  }
  async function rapid(){
    await loadScreen(1440,900);
    await click('[role=switch][data-id=roads]');
    const i=roads.length;
    holdPath=expected('10525')[0];
    await select('10525');
    for(let k=0;k<50&&!held;k++)await wait(10);
    assert(held,'A was not delayed');
    await select('11914');
    await until('document.querySelector("#detail [data-act=roads]")');
    await ward('11914');
    const c=await camera();
    await verifyFit('11914');
    await send('Fetch.continueRequest',{requestId:held}).catch(e=>{
      if(!/invalid interceptionid|invalid requestid|invalid interception id/i.test(e.message))throw e;
    });
    await wait(300);await ward('11914');
    assert.equal(await camera(),c);
    assert.deepEqual(roads.slice(i),expected('10525').concat(expected('11914')));
    assert(await evaluate(detail+'.innerText.includes("1.259")&&!document.querySelector("#detail [data-act=retry]")'));
    pass('Delayed A → B · B stays selected with all its road shards',{paths:roads.slice(i)});
    const j=roads.length;
    failRoad=expected('11560')[1];
    await select('11560');
    await until('document.querySelector("#detail [data-act=retry][data-id=roads]")');
    assert(!failRoad&&!await evaluate('!!document.querySelector("#detail [data-act=roads]")'));
    await click('#detail [data-act=retry][data-id=roads]');
    await until('document.querySelector("#detail [data-act=roads]")');
    assert.deepEqual(roads.slice(j),[...expected('11560'),...expected('11560')]);
    pass('Second road shard 404 and retry without partial data',{paths:roads.slice(j)});
    await click('[role=switch][data-id=roads]');
    await select('11948');
    await until(preview+'.dataset.moving==="true"');
    const pos=await evaluate('(()=>{const r='+preview+'.getBoundingClientRect();return {x:r.left+r.width*0.39,y:r.top+r.height*0.45}})()');
    await send('Input.dispatchMouseEvent',{type:'mousePressed',...pos,button:'left',buttons:1,clickCount:1});
    for(const dx of [12,48])await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:pos.x+dx,y:pos.y,button:'left',buttons:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:pos.x+48,y:pos.y,button:'left',buttons:0});
    await until(preview+'.dataset.moving==="false"');
    await stable();
    const stop=await camera();await wait(460);
    assert.equal(await camera(),stop);
    pass('Manual pan interrupts camera',{camera:stop});
  }
  async function reduced(width,height){
    await loadScreen(width,height,'reduce');
    assert(await evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches'));
    const c=await camera();
    await select('10525');
    assert(await evaluate(preview+'.dataset.moving==="false"'));
    assert.equal(await evaluate('document.getAnimations().filter(a=>a.playState==="running"&&a.effect.getTiming().duration>1).length'),0);
    await ward('10525');
    assert.notEqual(c,await camera());
    await snap('reduced-'+width);
    assert((await evaluate('window.motionQA')).every(({duration})=>duration<=1));
    pass(width+' · reduced motion, no in-flight camera or sheet animation');
  }

  try {
    const args=['--remote-debugging-pipe','--headless=new','--disable-gpu','--disable-background-networking',
      '--disable-extensions','--no-first-run','--disable-sync','--no-default-browser-check','--disable-component-update',
      '--proxy-server=127.0.0.1:9','--proxy-bypass-list=127.0.0.1','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
      '--user-data-dir='+resolve(output+'/explorer-profile-'+width)];
    log.noSandbox=process.env.QA_CHROME_NO_SANDBOX==='1';
    if(log.noSandbox)args.push('--no-sandbox');
    chromeProcess=spawn(chrome,[...args,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
    chromeProcess.stdio[4].setEncoding('utf8').on('data',data);
    log.chrome=(await send('Browser.getVersion')).product;
    const {targetId}=await send('Target.createTarget',{url:'about:blank'});
    sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
    await send('Runtime.enable');await send('Fetch.enable',{patterns:[{urlPattern:'*'}]});
    await screen(width,height);
    if(width===1440&&regional)await rapid();
    await reduced(width,height);
    assert(!failOnce);
  } catch(e) {
    if(sessionId){
      try{
        console.log('Failed on',width,await evaluate('document.body.innerText.slice(0,1200)'));
        writeFileSync(output+'/failure-'+width+'.png',Buffer.from((await send('Page.captureScreenshot')).data,'base64'));
      }catch{}
    }
    throw e;
  } finally {
    log.roads.push({width,paths:roads});
    if(chromeProcess){try{await send('Browser.close');}catch{chromeProcess.kill();}}
  }
}

try {
  if(!process.env.PORT){
    const env={...process.env,WEMAP_PUBLIC_TOKEN:'',PORT:String(port)};
    server=spawn(process.execPath,['scripts/serve.mjs'],{env,windowsHide:true,stdio:['ignore','pipe','inherit']});
    assert(await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>false),wait(6000,false,{ref:false})]),'Loopback unavailable');
  }
  const m=await (await fetch(origin+'/data/manifest.json')).text();
  manifest=JSON.parse(m);
  regional=manifest.version===2&&manifest.layers.roads.file==='wards';
  assert([1,2].includes(manifest.version));
  if(manifest.version===2){
    assert(regional);
    assert.equal(manifest.profile,'hp-local-2');
  }
  const sha256=hash('sha256',m);
  assert.equal(sha256,hash('sha256',readFileSync('data/processed/'+(manifest.revision?.id==='hp-clean-20261220'?'clean20/':manifest.revision?.id==='hp-fill-20261219'?'fill19/':manifest.revision?.id==='hp-full-20261219'?'full19/':manifest.revision?.id==='hp-review-20261219'?'poi_review19/':manifest.revision?.id==='hp-target-20261219'?'target19/':manifest.revision?.id==='hp-deep-20261219'?'deep19/':manifest.revision?.id==='hp-gap-20261219'?'gap19/':manifest.revision?.id==='hp-ward-20261218-18'?'ward18/':manifest.revision?.id==='hp-osm-20261218-1218'?'osm1218/':manifest.revision?.id==='hp-expand-20261218-17'?'expand17/':manifest.revision?.id==='hp-sites-20261218-1136'?'sites1136/':manifest.layers.businesses.review?'sites1043/':manifest.layers.poi.review?'coverage1011/':manifest.revision?'verified/':regional?'local/':'')+'manifest.json')));
  log.manifest={version:manifest.version,profile:manifest.profile,sha256,counts:Object.fromEntries(Object.entries(manifest.layers).map(([id,layer])=>[id,layer.count]))};
  wards=JSON.parse(readFileSync('dist/data/wards.geojson')).features;
  log.build={};
  for(const file of ['index.html','atlas.css','app.js','domain.js','views.js','preview.js','icons.js','wemap.js','navigation.js','searchbox.js','trip.js']){
    const response=await fetch(origin+'/'+file);
    assert.equal(response.status,200,file);
    log.build[file]=hash('sha256',new Uint8Array(await response.arrayBuffer()));
    assert.equal(log.build[file],hash('sha256',readFileSync('src/'+file)),file+' requires rebuild');
  }
  for(const p of ['data/staging/business/heza-internal.xlsx','data/heza-pending.json','data/raw/company-address-candidates.csv',
    ...regional?['data/roads.geojson','data/99999-roads-0.geojson']:[]])assert.equal((await fetch(origin+'/'+p)).status,404,p);
  pass('Current build and manifest v'+manifest.version+' verified, private data blocked',log.manifest);
  const results=await Promise.allSettled([[1440,900],[390,844],[360,800]].map(([w,h])=>browser(w,h)));
  const errors=results.filter(r=>r.status==='rejected').map(r=>r.reason);
  if(errors.length){log.failures=errors.map(e=>e.stack);throw errors[0];}
  assert.deepEqual(log.exceptions,[]);assert.deepEqual(log.external,[]);
  log.pass=true;
  console.log('PASS no uncaught exceptions or unexpected external requests. CDN fallback exercised. WeMap live not tested.');
} catch(e) {
  log.pass=false;log.error=e.stack;
  console.error(e);process.exitCode=1;
} finally {
  log.finished=new Date().toISOString();
  writeFileSync(output+'/report.json',JSON.stringify(log,null,2)+'\n');
  if(server&&server.exitCode===null)server.kill();
}
