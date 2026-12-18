// CDN smoke only. Chrome receives two source modules, no config or project data.
// Run from the project root. This test never creates a map or verifies a token.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'

const folder = 'data/staging/atlas-sdk'
mkdirSync(folder, { recursive: true })
const profile = mkdtempSync(resolve(folder, 'profile-'))
const js = readFileSync('src/wemap.js', 'utf8')
const cdn = js.match(/const CDN = '(https:\/\/unpkg\.com\/wemap-gl-js@[^']+)'/)[1]
const assets = [cdn + '.js', cdn + '.css']
const report = { time:new Date().toISOString(), check:'WeMap CSS + JS + wemapgl.Map only', live:false, token:false,
  assets:[], rejected:[], errors:[], pass:false }
const audit = folder + '/sdk-' + Date.now() + '.json'
const server = createServer((req, res) => {
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self' " + assets[0] +
    "; style-src " + assets[1] + "; img-src data:; connect-src 'none'; worker-src 'none'")
  if (req.url === '/') {
    res.setHeader('Content-Type','text/html')
    return res.end('<!doctype html><meta charset=utf-8><title>SDK smoke</title><link rel="icon" href="data:,">')
  }
  if (req.url === '/wemap.js' || req.url === '/domain.js') {
    res.setHeader('Content-Type','text/javascript')
    return res.end(readFileSync('src' + req.url))
  }
  res.writeHead(404).end()
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const origin = 'http://127.0.0.1:' + server.address().port
const args = ['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking',
  '--disable-sync','--disable-component-update','--remote-debugging-pipe','--user-data-dir=' + profile,
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE unpkg.com']
if (process.env.QA_CHROME_NO_SANDBOX === '1') args.push('--no-sandbox')
report.chromeSandboxDisabled = args.includes('--no-sandbox')
const child = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [...args,'about:blank'], {stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true})
const pending = new Map()
let n = 0, buf = '', sessionId
function send(method, params = {}, session = sessionId) {
  const id = ++n
  return new Promise((ok, fail) => {
    const timer = setTimeout(() => fail(Error(method + ' timeout')), method === 'Runtime.evaluate' ? 25000 : 9000)
    pending.set(id, m => { clearTimeout(timer); m.error ? fail(Error(m.error.message)) : ok(m.result) })
    child.stdio[3].write(JSON.stringify({ id, method, params, sessionId:session }) + '\0')
  })
}
child.stdio[4].setEncoding('utf8').on('data', chunk => {
  buf += chunk
  while (buf.includes('\0')) {
    const end = buf.indexOf('\0'), m = JSON.parse(buf.slice(0,end))
    buf = buf.slice(end+1)
    const data = m.params
    if (m.method === 'Fetch.requestPaused') {
      const { requestId,request:{url} } = data
      const allowed = assets.includes(url) || [origin+'/',origin+'/wemap.js',origin+'/domain.js'].includes(url)
      if (!allowed) report.rejected.push(new URL(url).origin)
      void send(allowed ? 'Fetch.continueRequest' : 'Fetch.failRequest',
        allowed ? {requestId} : {requestId,errorReason:'BlockedByClient'})
    }
    if (m.method === 'Network.responseReceived' && assets.includes(data.response.url)) {
      const {url,status,mimeType} = data.response
      report.assets.push({url,status,mimeType})
    }
    if (m.method === 'Network.loadingFailed') report.errors.push(data.errorText)
    if (m.method === 'Runtime.exceptionThrown') report.errors.push(data.exceptionDetails.text)
    pending.get(m.id)?.(m)
    pending.delete(m.id)
  }
})
try {
  report.chrome = (await send('Browser.getVersion')).product
  const {targetId} = await send('Target.createTarget',{url:'about:blank'})
  sessionId = (await send('Target.attachToTarget',{targetId,flatten:true})).sessionId
  await send('Runtime.enable')
  await send('Network.enable')
  await send('Network.setCacheDisabled',{cacheDisabled:true})
  await send('Fetch.enable',{patterns:[{urlPattern:'*'}]})
  await send('Page.navigate',{url:origin+'/'})
  const result = await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`
    (async()=>{
      try {
        const {loadSDK}=await import('/wemap.js')
        const gl=await loadSDK()
        const css=Array.from(document.styleSheets).find(s=>s.href?.startsWith('https://unpkg.com/'))
        return {map:typeof globalThis.wemapgl?.Map, identity:gl===globalThis.wemapgl,
          cssRules:css?.cssRules.length, methods:['fitBounds','stop','easeTo','zoomTo','resize','on','off']
            .filter(k=>typeof gl.Map.prototype[k]==='function')}
      } catch (err) {return {error:err.message || err.type || 'SDK failed'}}
    })()`})
  report.exports = result.result.value
  if (result.exceptionDetails) report.errors.push(result.exceptionDetails.text)
  assert.equal(report.exports?.map,'function')
  assert(report.exports.identity && report.exports.cssRules>0)
  assert.equal(report.exports.methods.length,7)
  for (const url of assets) assert(report.assets.some(s=>s.url===url && s.status===200))
  assert.deepEqual(report.errors,[])
  report.pass = true
} catch (e) {
  report.errors.push(e.message)
  process.exitCode = 1
} finally {
  try { await send('Browser.close') } catch { child.kill() }
  server.close()
  writeFileSync(audit,JSON.stringify(report,null,2)+'\n')
  console.log(audit,report)
}
