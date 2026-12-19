import assert from 'node:assert/strict';import {spawn} from 'node:child_process'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
// Run with the Atlas server on 127.0.0.1:4173 and a configured WeMap key.
mkdirSync('.qa',{recursive:true})
const c=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--remote-debugging-pipe','--no-default-browser-check','--disable-background-networking','--disable-extensions','--no-first-run','--user-data-dir='+resolve('.qa/proof-check-'+process.pid),'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']})
let seq=0,queue={},buf='',sid
function cmd(method,params={}){let id=++seq;c.stdio[3].write(JSON.stringify({id,method,params,sessionId:sid})+'\0');return new Promise(ok=>queue[id]=ok)}
c.stdio[4].setEncoding('utf8').on('data',s=>{buf+=s;let i;while((i=buf.indexOf('\0'))>=0){let m=JSON.parse(buf.slice(0,i));buf=buf.slice(i+1);if(m.error||m.method==='Runtime.exceptionThrown')console.log('Error',m.params?.exceptionDetails?.lineNumber);queue[m.id]?.(m.result)}})
const pause=n=>new Promise(r=>setTimeout(r,n))
const run=async expression=>{let r=await cmd('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)console.log(r.exceptionDetails.lineNumber);return r.result.value}
const click=async selector=>run('document.querySelector('+JSON.stringify(selector)+').click()')
const snap=async name=>{await pause(220);writeFileSync('.qa/'+name+'.png',Buffer.from((await cmd('Page.captureScreenshot')).data,'base64'))}
const size=async(width,height)=>cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<721})
try{
 const target=(await cmd('Target.createTarget',{url:'about:blank'})).targetId
 sid=(await cmd('Target.attachToTarget',{targetId:target,flatten:true})).sessionId
await cmd('Runtime.enable');await cmd('Page.enable');await cmd('Network.enable')
const key=async key=>{for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:{Enter:13,Escape:27,ArrowDown:40,Tab:9}[key]})}
const tap=async sel=>{
 const pos=await run(`(()=>{const b=document.querySelector(${JSON.stringify(sel)});if(!b)return null;b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`)
 if(!pos)return console.log('missing',sel)
 if(width<721){await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pos]});await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 else for(const type of ['mousePressed','mouseReleased'])await cmd('Input.dispatchMouseEvent',{...pos,type,button:'left',clickCount:1})
 await pause(250)
}
let width
const url='http://127.0.0.1:4173/'
const wait=async(p,n=110)=>{for(let i=0;i<n;i++){if(await run(p))return true;await pause(300)}console.log('WAIT FAIL',p);return false}
function monitor(){
 window.sample={shimmer:0,staticBusy:0,frames:0,geo:0,events:[],early:0}
 function frame(){
 const v=document.querySelector('#viewport'),g=document.querySelector('#mapGate'),p=document.querySelector('#preview')
 if(v&&g&&p){
 const geo=getComputedStyle(p).display!=='none'&&getComputedStyle(p).visibility!=='hidden'&&p.offsetHeight>0
 const live=v.classList.contains('live')
 const state=geo?'GeoJSON':live?'WeMap':g.innerText.slice(0,50)
 sample.frames++
 if(!g.hidden&&g.classList.contains('loading')&&document.querySelector('#map').ariaBusy==='true'){
  const css=getComputedStyle(g,'::before')
  if(css.animationName==='atlas-shimmer')sample.shimmer++
  else if(css.content!=='none')sample.staticBusy++
 }
 if(geo)sample.geo++
 if(live&&!document.querySelector('#map canvas'))sample.early++
 const sig=[state,v.clientWidth,v.clientHeight].join('/')
 if(sample.events.at(-1)?.[1]!==sig)sample.events.push([Math.round(performance.now()),sig])
 }
 requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
await cmd('Page.addScriptToEvaluateOnNewDocument',{source:'('+monitor.toString()+')()'})
const capture=async n=>{
 await pause(450);const data=await run('window.sample');console.log(n,JSON.stringify(data));await snap(n)
 assert(data.frames>0)
 if(n==='launch-360'){assert.equal(data.shimmer,0);assert(data.staticBusy>0)}
 if(n==='launch-390')assert(data.shimmer>0)
 assert.equal(await run('document.querySelector("#map").ariaBusy'),"false")
 if(n==='manual')assert(data.geo>0)
 else {
   assert.equal(data.geo,0,n)
   assert.equal(data.early,0,n)
   assert.equal(new Set(data.events.map(e=>e[1].split('/').slice(-2).join('/'))).size,1,n)
   if(n.startsWith('launch')||n==='retry')assert(data.events.at(-1)[1].startsWith('WeMap/'),n)
   else assert(await run(failed),n)
 }
 writeFileSync('.qa/'+n+'.json',JSON.stringify(data,null,2))}
const load=async w=>{
 width=w;await size(w,w===1440?900:w===390?844:800);
 await cmd('Emulation.setTouchEmulationEnabled',{enabled:w<721})
 await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:w===360?'reduce':'no-preference'}]})
 await cmd('Page.navigate',{url});await wait('!!document.querySelector("#mapGate")')
}
const ready='!!document.querySelector("#viewport.live")',failed='!!document.querySelector("#mapGate [data-act=reconnect]")'
for(const w of [1440,390,360]){
 await cmd('Network.setCacheDisabled',{cacheDisabled:w!==360})
 if(w===390)await cmd('Network.emulateNetworkConditions',{offline:false,latency:280,downloadThroughput:1600000,uploadThroughput:500000})
 await load(w);await snap('waiting-'+w);await wait(ready+'||'+failed);await capture('launch-'+w)
 if(w===390)await cmd('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
}
await cmd('Network.setCacheDisabled',{cacheDisabled:true})
await cmd('Network.setBlockedURLs',{urls:['*unpkg.com/wemap-gl-js*']})
await load(390);assert(await wait(failed,35));{
 await capture('sdk-blocked')
 await cmd('Network.setBlockedURLs',{urls:[]});await tap('[data-act=reconnect]');await wait(ready+'||'+failed);await capture('retry')
}
await cmd('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.search==='?qa=tile'){
 const real=window.fetch
 window.fetch=(u,o)=>String(u).includes('/v2/styles/')?Promise.resolve(Response.json({version:8,sources:{broken:{type:'raster',tiles:[location.origin+'/absent/{z}/{x}/{y}.png'],tileSize:256}},layers:[{id:'broken',type:'raster',source:'broken'}]})):real(u,o)
}`})
await cmd('Page.navigate',{url:url+'?qa=tile'})
assert(await wait(failed))
await capture('tile-error')
await cmd('Network.setBlockedURLs',{urls:['*config.json']});await load(360);await wait(failed,30);await capture('config-blocked')
 await tap('[data-act=fallback]');await pause(650);await capture('manual')
}finally{c.kill()}

