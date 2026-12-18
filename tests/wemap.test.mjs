// Contract tests only. These never contact WeMap or verify a live map.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate as tick } from 'node:timers/promises'
import { readFileSync } from 'node:fs'
import { ids, thresholds } from '../src/domain.js'

const layers = Object.fromEntries(ids.map(id => {
  const file = id === 'companies' ? 'businesses' : id
  return [id, JSON.parse(readFileSync(new URL('../data/processed/' + file + '.geojson', import.meta.url)))]
}))
const visible = Object.fromEntries(ids.map(id => [id, true]))
const state = { layers, visible, metric: 'population', breaks: thresholds.population, selection: null }

async function setup(t, { token = 'unit-test', mode, supported = true, network = true, fail, insets, invalidMap = false, basemap } = {}) {
  const assets = [], status = [], errors = [], picks = [], camera = [], controls = [], bases = [], swaps = []
  const sources = new Map(), styles = new Map(), events = new Map(), order = []
  let removed = 0, options, square
  globalThis.document = {
    createElement: tag => ({ tag, remove() { this.removed = true } }),
    head: { append(asset) {
      assets.push(asset)
      queueMicrotask(() => network ? asset.onload() : asset.onerror())
    } }
  }
  const map = {
    on(type, listener) { events.set(type, listener) },
    off(type, listener) { assert.equal(events.get(type), listener); events.delete(type) },
    remove() { removed++ },
    resize() {},
    addControl(control) { controls.push(control) },
    getSource: id => sources.get(id),
    getLayer: id => styles.get(id),
    getStyle: () => ({ layers: [] }),
    addSource(id, spec) {
      if (id === fail) { fail = null; throw Error('source') }
      sources.set(id, { ...spec, setData(data) { this.data = data } })
    },
    addLayer(spec, before) {
      styles.set(spec.id, spec)
      order.splice(before ? order.indexOf(before) : order.length, 0, spec.id)
    },
    addImage(id, image) { square = image },
    // A full style swap drops every custom source, layer and image, as the SDK does.
    setStyle(style, opts) { swaps.push([style, opts]); sources.clear(); styles.clear(); order.length = 0; square = undefined },
    hasImage: () => !!square,
    setLayoutProperty(id, k, v) { styles.get(id).layout[k] = v },
    setPaintProperty(id, k, v) { styles.get(id).paint[k] = v },
    getZoom: () => 12,
    easeTo(target) { camera.push(target) },
    fitBounds(box) { camera.push(box) },
    zoomTo(level) { camera.push(level) },
    queryRenderedFeatures: () => map.hits
  }
  globalThis.wemapgl = {
    supported: () => supported,
    ScaleControl: class { constructor(opts) { this.opts=opts } },
    Map: invalidMap ? {} : class { constructor(config) { options = config; return map } }
  }
  const { createMap } = await import('../src/wemap.js?' + encodeURIComponent(t.name))
  const adapter = createMap({ token, mode, basemap, container: {}, insets, onStatus: s => status.push(s), onBasemap: e => bases.push(e),
    onLayerError: id => errors.push(id), onSelect: (id, hits) => picks.push([id, hits]) })
  t.after(() => {
    adapter.destroy()
    delete globalThis.wemapgl
    delete globalThis.document
  })
  const emit = (type, value = {}) => events.get(type)?.(value)
  return { adapter, events, emit, camera, errors, sources, styles, map, picks, order, assets, status, controls, bases, swaps,
    options: () => options, removed: () => removed }
}

test('blank configuration never loads external resources', async t => {
  const h = await setup(t, { token: ' ' })
  assert.deepEqual(h.status, ['missing'])
  assert.equal(h.assets.length, 0)
})

test('SDK resources pin both asset digests and a missing constructor is not readiness', async t => {
  const h = await setup(t, { invalidMap: true })
  await tick()
  assert.deepEqual(h.status, ['loading','cdn-error'])
  assert.equal(h.assets.length,2)
  for (const asset of h.assets) {
    assert.match(asset.href || asset.src, /^https:\/\/unpkg\.com\/wemap-gl-js@0\.0\.4\/dist\/wemap-gl\.(js|css)$/)
    assert.equal(asset.crossOrigin,'anonymous')
    assert.match(asset.integrity,/^sha384-[\w+/]{64}$/)
  }
})

test('last explicit area wins before and after load, drag interrupts, layer changes do not pan', async t => {
  const h = await setup(t,{insets:()=>({left:300,right:340,top:50,bottom:0})})
  const [a,b]=layers.wards.features
  const stops=t.mock.fn(), fits=t.mock.fn()
  h.map.stop=stops
  h.map.fitBounds=fits
  h.adapter.focus(a)
  h.adapter.focus(b)
  await tick()
  h.emit('load')
  assert.deepEqual(h.controls,[])
  assert.equal(fits.mock.callCount(),1)
  const [target,opts]=fits.mock.calls[0].arguments
  assert.deepEqual(opts.padding,{left:324,right:364,top:74,bottom:24})
  assert.equal(opts.duration,240)
  h.adapter.focus(a)
  h.adapter.focus(b)
  assert.notDeepEqual(fits.mock.calls[1].arguments[0],target)
  assert.deepEqual(fits.mock.calls[2].arguments[0],target)
  assert.equal(stops.mock.callCount(),3)
  h.adapter.update(state)
  h.adapter.update({...state, visible:{...visible, roads:false}, metric:'density_km2', breaks:thresholds.density_km2})
  h.adapter.resize()
  assert.equal(stops.mock.callCount(),3)
  assert.equal(fits.mock.callCount(),3)
  assert.equal(h.options().dragPan,true)
  assert.equal(h.options().interactive,true)
  const before=stops.mock.callCount()
  h.emit('dragstart')
  assert.equal(stops.mock.callCount(),before)
  h.adapter.stop()
  assert.equal(stops.mock.callCount(),before+1)
})

test('reduced motion applies to bounds, points, clusters, zoom and home', async t => {
  const h=await setup(t,{insets:()=>({bottom:260})})
  await tick()
  globalThis.matchMedia=query=>({matches:query==='(prefers-reduced-motion: reduce)'})
  t.after(()=>{ delete globalThis.matchMedia })
  const fit=t.mock.fn(), ease=t.mock.fn(), zoom=t.mock.fn()
  Object.assign(h.map,{fitBounds:fit,easeTo:ease,zoomTo:zoom})
  h.adapter.update(state)
  h.emit('load')
  h.adapter.focus(layers.wards.features[0])
  h.adapter.focus(layers.poi.features[0])
  h.map.hits=[{source:'hp-poi', properties:{cluster:true}, geometry:layers.poi.features[0].geometry}]
  h.emit('click')
  h.adapter.zoom(1)
  h.adapter.home()
  assert.deepEqual(fit.mock.calls.map(c=>c.arguments[1].duration),[0,0,0])
  assert.deepEqual(ease.mock.calls.map(c=>c.arguments[0].duration),[0,0])
  assert.deepEqual(ease.mock.calls[0].arguments[0].offset,[0,-130])
  assert.equal(zoom.mock.calls[0].arguments[1].duration,0)
})

test('blocked CDN cleans up assets', async t => {
  const h = await setup(t, { network: false })
  await tick()
  assert.deepEqual(h.status, ['loading', 'cdn-error'])
  assert.ok(h.assets.every(a => a.removed))
})

test('unsupported WebGL reports a distinct state', async t => {
  const h = await setup(t, { supported: false })
  await tick()
  assert.deepEqual(h.status, ['loading', 'webgl'])
  assert.equal(h.options(), undefined)
})

test('destroy before SDK initialization prevents a late mount', async t => {
  const h = await setup(t)
  h.adapter.destroy()
  await tick()
  assert.equal(h.options(), undefined)
  assert.equal(h.events.size, 0)
})

test('load gate, independent visibility, data updates, camera and cleanup', async t => {
  const h = await setup(t)
  h.adapter.update(state)
  await tick()
  assert.equal(h.options().style, undefined)
  assert.equal(h.options().accessToken,'unit-test')
  assert.equal(h.options().attributionControl, true)
  assert.equal(h.sources.size, 0)
  h.emit('load')
  assert.deepEqual(h.status, ['loading', 'ready'])
  assert.equal(h.sources.size, 7)
  assert.ok(h.sources.get('hp-companies').cluster)
  assert.ok(h.sources.get('hp-poi').cluster)
  assert.ok(h.camera[0][1][0] >= 107.742818)
  const selected = layers.wards.features[0]
  h.adapter.update({ ...state, selection: selected, visible: { ...visible, wards: false },
    layers: { ...layers, poi: { ...layers.poi, features: [] } },
    metric: 'density_km2', breaks: thresholds.density_km2 })
  assert.equal(h.camera.length, 1)
  assert.equal(h.sources.get('hp-poi').data.features.length, 0)
  assert.equal(h.styles.get('hp-labels').layout.visibility, 'none')
  assert.equal(h.styles.get('hp-focus').layout.visibility, 'visible')
  assert.equal(h.styles.get('hp-population').layout.visibility, 'visible')
  assert.match(JSON.stringify(h.styles.get('hp-population').paint), /density_km2/)
  h.adapter.focus(selected)
  h.adapter.zoom(1)
  h.adapter.home()
  assert.deepEqual(h.camera[0], h.camera.at(-1))
  assert.equal(h.camera[2], 13)
  assert.deepEqual(h.errors, [])
  h.adapter.destroy()
  h.adapter.destroy()
  assert.equal(h.events.size, 0)
  assert.equal(h.removed(), 1)
})

test('a delayed layer keeps its position and source errors stay isolated', async t => {
  const h = await setup(t, { fail: 'hp-roads' })
  await tick()
  h.emit('load')
  h.adapter.update({ ...state, layers: { poi: layers.poi } })
  h.adapter.update(state)
  h.emit('error', { sourceId: 'hp-companies' })
  await tick()
  assert.deepEqual(h.errors, ['roads', 'companies'])
  assert.ok(h.order.indexOf('hp-population') < h.order.indexOf('hp-poi'))
  h.adapter.update(state)
  assert.equal(h.sources.size, 6)
  h.adapter.update({ ...state, layers: { ...layers, roads: { ...layers.roads } } })
  assert.equal(h.sources.size, 7)
  assert.ok(h.order.indexOf('hp-main') < h.order.indexOf('hp-poi'))
  assert.equal(h.status.at(-1), 'ready')
  h.emit('webglcontextlost')
  assert.equal(h.status.at(-1), 'webgl')
  assert.equal(h.removed(), 1)
})

test('authorization errors stop a map before readiness and ignore late load events', async t => {
  const h = await setup(t)
  await tick()
  h.emit('error', { error: { status: 403 } })
  h.emit('load')
  assert.deepEqual(h.status, ['loading', 'denied'])
  assert.equal(h.events.size, 0)
  assert.equal(h.removed(), 1)
})

test('clusters zoom and overlapping points return original records ahead of areas', async t => {
  const h = await setup(t)
  await tick()
  h.adapter.update(state)
  h.emit('load')
  h.map.hits = [{ source: 'hp-poi', properties: { cluster: true }, geometry: layers.poi.features[0].geometry }]
  h.emit('click')
  assert.equal(h.camera.at(-1).zoom, 14)
  assert.equal(h.picks.length, 0)
  const area = { source: 'hp-population', properties: layers.population.features[0].properties }
  const point = { source: 'hp-poi', ...h.sources.get('hp-poi').data.features[0] }
  h.map.hits = [area, point, point, { source: 'hp-companies', ...h.sources.get('hp-companies').data.features[0] }]
  h.emit('click')
  assert.deepEqual(h.picks[0], ['poi', [layers.poi.features[0], layers.companies.features[0]]])
  h.map.hits = [area]
  h.emit('click')
  assert.deepEqual(h.picks[1], ['wards', [layers.wards.features[0]]])
})

test('explicit local SDK uses no provider key or glyph resources and renders six data layers plus derived linework', async t => {
  const h = await setup(t, { token: ' ', mode: 'local' })
  h.adapter.update(state)
  await tick()
  assert.deepEqual(h.status, ['loading'])
  assert.equal(Object.hasOwn(h.options(), 'accessToken'), false)
  assert.deepEqual(h.controls,[])
  const style = h.options().style
  assert.equal(style.version, 8)
  assert.deepEqual(style.sources, {})
  assert.equal(style.layers[0].type, 'background')
  assert.equal(style.glyphs, undefined)
  assert.equal(style.sprite, undefined)
  h.emit('load')
  assert.deepEqual(h.status, ['loading','ready-local'])
  assert.deepEqual([...h.sources.keys()].sort(), [...ids,'ward-lines'].map(k=>'hp-'+k).sort())
  assert.equal(h.styles.has('hp-labels'), false)
  assert.equal(h.styles.has('hp-count'), false)
  assert.equal(h.styles.get('hp-group').layout['text-field'],undefined)
  assert.ok(h.styles.has('hp-poi') && h.styles.has('hp-companies'))
  const point=layers.companies.features[0]
  h.map.hits=[{source:'hp-companies',properties:{hp_id:String(point.id)},geometry:point.geometry}]
  h.emit('click')
  assert.equal(h.picks[0][1][0].id,point.id)
  h.emit('webglcontextlost')
  assert.deepEqual(h.status,['loading','ready-local','webgl'])
  assert.equal(h.removed(),1)
})

test('local SDK asset failure retains preview-capable error, not readiness', async t => {
  const h = await setup(t, { token: '', mode: 'local', network: false })
  await tick()
  assert.deepEqual(h.status,['loading','error'])
  assert.ok(!h.options())
  assert.ok(h.assets.every(a=>a.removed))
})

test('REST loads a style object directly without copying credentials to child URLs',async t=>{
  const style={version:8,sources:{base:{type:'vector',url:'https://apis.wemap.asia/v2/tiles'}},layers:[]}
  const calls=[]
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    calls.push([url,options])
    return {ok:true,status:200,json:async()=>style}
  })
  const h=await setup(t,{mode:'rest'})
  await tick()
  assert.equal(calls.length,1)
  assert.equal(calls[0][0].origin,'https://apis.wemap.asia')
  assert.equal(calls[0][0].searchParams.get('key'),'unit-test')
  assert.equal(calls[0][1].cache,'no-store')
  assert.equal(h.options().style,style)
  assert.equal(h.options().accessToken,undefined)
  assert.equal(style.sources.base.url,'https://apis.wemap.asia/v2/tiles')
  assert.deepEqual(h.status,['loading'])
})
for (const [name,status] of [['403','denied'],['CORS','style-error']]){
  test('REST fallback '+name,async t=>{
    t.mock.method(globalThis,'fetch',async()=>{
      if(name==='CORS')throw new TypeError('fetch failed')
      return {status:403,ok:false}
    })
    const h=await setup(t,{mode:'rest'})
    await tick()
    assert.equal(h.options(),undefined)
    assert.deepEqual(h.status,['loading',status])
  })
}
test('cancelled REST does not mount a late map', async t=>{
  let finish,signal
  t.mock.method(globalThis,'fetch',(_,opts)=>{signal=opts.signal;return new Promise(resolve=>{finish=resolve})})
  const h=await setup(t,{mode:'rest'})
  await tick()
  h.adapter.destroy()
  assert(signal.aborted)
  finish({status:403})
  await tick()
  assert.equal(h.options(),undefined)
  assert.deepEqual(h.status,['loading'])
})

test('automatic mode tries the official SDK once on a browser transport error',async t=>{
  const request=t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('network')})
  const h=await setup(t,{mode:'auto'})
  await tick()
  assert.equal(request.mock.callCount(),1)
  assert.equal(h.options().accessToken,'unit-test')
  assert.equal(h.options().style,undefined)
  h.emit('error',{tile:{},error:{}})
  assert.equal(h.status.at(-1),'tile-error')
  assert.equal(h.removed(),1)
})
test('automatic mode stops on an explicit access denial',async t=>{
  t.mock.method(globalThis,'fetch',async()=>({status:403,ok:false}))
  const h=await setup(t,{mode:'auto'})
  await tick()
  assert.equal(h.options(),undefined)
  assert.deepEqual(h.status,['loading','denied'])
})

test('all statuses have six switches, no renderer picker or manual credential controls',async()=>{
  const {notice,layerPanel,sources}=await import('../src/views.js')
  for(const status of ['checking','loading','missing','config-error','cdn-error','denied','style-error','tile-error','webgl','error','ready','ready-local']){
    const s={status,metric:'population',visible:{},data:{},errors:{},pending:{},filters:{}}
    const markup=layerPanel(s)+notice(status)+sources(s)
    assert.equal((markup.match(/role="switch"/g)||[]).length,6)
    assert.doesNotMatch(markup,/data-act="(?:basemap|help|sdk-local|sdk-preview|restore-base)"|browser-credential|connection-mode/)
    // The base style picker is always labelled; it is usable only on a keyed WeMap style.
    assert.match(markup,/<legend>Bản đồ nền WeMap<\/legend>/)
    const radios=markup.match(/<input type="radio" name="basemap"[^>]*>/g)
    assert.equal(radios.length,6)
    assert.ok(radios.every(r=>/disabled/.test(r)))
    assert.match(markup,status==='ready-local'?/Chưa cấu hình khóa WeMap/:status==='ready'?/nền WeMap mặc định/:/GeoJSON/)
    if(status==='ready')assert.equal(notice(status),'')
    else if(!['checking','loading','ready-local'].includes(status))assert.match(notice(status),/GeoJSON/)
  }
})
test('touch and mouse drag do not reset the active SDK gesture',async t=>{
  const h=await setup(t,{mode:'local'})
  await tick()
  h.emit('load')
  assert.equal(h.options().touchZoomRotate,true)
  const stop=t.mock.fn()
  h.map.stop=stop
  h.emit('dragstart')
  h.emit('dragstart')
  assert.equal(stop.mock.callCount(),0)
})

for (const mode of ['local','provider']) {
  test(mode+' administrative strokes respect all combinations and delayed data', async t=>{
    const h=await setup(t,{mode})
    const next=(province,wards,data=layers,selection=null)=>h.adapter.update({...state,
      layers:data,visible:{...visible,province,wards},selection})
    const vis=id=>h.styles.get('hp-'+id)?.layout.visibility
    const check=(city,shared,exterior)=>{
      assert.deepEqual(['province','boundaries','ward-exterior'].map(vis),
        [city,shared,exterior].map(v=>v?'visible':'none'))
      assert.equal(vis('population'),'visible')
    }
    const delayed={...layers,province:undefined}
    // Without province.geojson the city outline is still drawn from the wards' outer edges.
    next(true,true,delayed);await tick();h.emit('load')
    assert.equal(vis('province'),'visible')
    assert.equal(vis('boundaries'),'visible')
    assert.equal(vis('ward-exterior'),'none')
    next(true,true);check(true,true,false)
    const linework=h.sources.get('hp-ward-lines').data
    assert.equal(h.sources.get('hp-wards').data,layers.wards)
    assert.equal(h.sources.get('hp-population').data,layers.population)
    assert.deepEqual(h.styles.get('hp-boundaries').filter,['==','kind','shared'])
    assert.deepEqual(h.styles.get('hp-ward-exterior').filter,['==','kind','exterior'])
    const camera=h.camera.length
    for(const [p,w] of [[false,true],[true,false],[false,false],[true,true]]){
      next(p,w);check(p,w,w&&!p)
      assert.equal(h.sources.get('hp-ward-lines').data,linework)
      assert.equal(vis('wards'),w?'visible':'none')
      for(const id of ['main','poi','companies'])assert.equal(vis(id),'visible')
    }
    next(true,true,delayed);check(true,true,false)
    next(true,false);check(true,false,false)
    const island=layers.wards.features.find(f=>f.id==='11948')
    assert.ok(island);next(false,false,layers,island);check(false,false,false)
    assert.equal(vis('focus'),'visible')
    h.map.hits=[{source:'hp-population',properties:island.properties}]
    h.emit('click');assert.equal(h.picks.at(-1)[1][0].id,island.id)
    assert.equal(h.camera.length,camera)
    h.adapter.update({...state,visible:{...visible,province:false,wards:false,population:false,roads:false,poi:false,companies:false}})
    for(const id of ['province','boundaries','ward-exterior','wards','population','main','poi','companies'])
      assert.equal(vis(id),'none')
    next(true,true);check(true,true,false)
    assert.equal(h.camera.length,camera)
    assert.deepEqual(h.errors,[])
  })
}

test('selected point gets a highlight above clusters, hidden with its layer or when cleared', async t => {
  const h = await setup(t)
  await tick()
  h.emit('load')
  h.adapter.update(state)
  assert.equal(h.sources.has('hp-picked'), false)
  const feature = layers.poi.features[0]
  h.adapter.update({ ...state, picked: { id: 'poi', feature } })
  assert.deepEqual(h.sources.get('hp-picked').data.features[0].geometry, feature.geometry)
  assert.equal(h.sources.get('hp-picked').data.features[0].properties.kind, 'poi')
  assert.deepEqual(h.order.slice(-3), ['hp-picked-halo', 'hp-picked-ring', 'hp-picked'])
  assert.equal(h.styles.get('hp-picked').layout.visibility, 'visible')
  h.adapter.update({ ...state, visible: { ...visible, poi: false }, picked: { id: 'poi', feature } })
  assert.equal(h.styles.get('hp-picked').layout.visibility, 'none')
  const site = layers.companies.features[0]
  h.adapter.update({ ...state, picked: { id: 'companies', feature: site } })
  assert.equal(h.sources.get('hp-picked').data.features[0].properties.kind, 'companies')
  assert.equal(h.styles.get('hp-picked-halo').layout.visibility, 'visible')
  h.adapter.update({ ...state, picked: null })
  assert.equal(h.styles.get('hp-picked').layout.visibility, 'none')
  assert.deepEqual(h.errors, [])
})

test('city-wide main roads render below ward roads and follow the roads switch', async t => {
  const h = await setup(t)
  await tick()
  h.emit('load')
  const roadsMain = { type: 'FeatureCollection', features: layers.roads.features.slice(0, 3) }
  h.adapter.update({ ...state, layers: { ...layers, roadsMain } })
  assert.equal(h.sources.get('hp-roadsMain').data, roadsMain)
  assert.ok(h.order.indexOf('hp-overview') < h.order.indexOf('hp-side'))
  assert.ok(h.order.indexOf('hp-overview') < h.order.indexOf('hp-main'))
  assert.equal(h.styles.get('hp-overview').layout.visibility, 'visible')
  h.adapter.update({ ...state, visible: { ...visible, roads: false }, layers: { ...layers, roadsMain } })
  assert.equal(h.styles.get('hp-overview').layout.visibility, 'none')
  assert.deepEqual(h.errors, [])
})

// Base style switching (contract only, synthetic styles; WeMap live not contacted).
function styleServer(t, statuses = {}) {
  const asked = []
  t.mock.method(globalThis, 'fetch', async url => {
    const id = url.pathname.split('/')[3]
    asked.push(id)
    if (statuses[id]) return { ok: false, status: statuses[id] }
    return { ok: true, status: 200, json: async () => ({ version: 8, center: [0, 0], zoom: 2,
      sources: { base: { type: 'vector', url: 'https://apis.wemap.asia/v2/tiles/' + id } },
      layers: [{ id: 'road-label', type: 'symbol', layout: { 'text-font': [id + ' Regular'] } }] }) }
  })
  return asked
}

test('switching base style re-adds every project layer in order and keeps the camera', async t => {
  const asked = styleServer(t)
  const h = await setup(t, { mode: 'rest' })
  await tick()
  h.emit('load')
  h.adapter.update({ ...state, picked: { id: 'poi', feature: layers.poi.features[0] } })
  const before = [...h.order], sourcesBefore = [...h.sources.keys()].sort(), moves = h.camera.length
  assert.ok(before.includes('hp-picked') && h.map.hasImage('hp-square'))
  assert.deepEqual(h.adapter.basemap(), { id: 'osm-bright', available: true, switching: false })
  assert.equal(await h.adapter.setBasemap('tomtom-night'), true)
  assert.deepEqual(asked, ['osm-bright', 'tomtom-night'])
  const [style, opts] = h.swaps[0]
  assert.equal(opts.diff, false)
  assert.equal(style.center, undefined)
  assert.equal(style.zoom, undefined)
  // Updates while the new style loads wait for style.load, then everything comes back.
  h.adapter.update({ ...state, picked: { id: 'poi', feature: layers.poi.features[0] } })
  assert.equal(h.order.length, 0)
  h.emit('style.load')
  assert.deepEqual(h.order, before)
  assert.deepEqual([...h.sources.keys()].sort(), sourcesBefore)
  assert.ok(h.map.hasImage('hp-square'))
  assert.equal(h.styles.get('hp-picked').layout.visibility, 'visible')
  assert.equal(h.camera.length, moves)
  assert.equal(h.removed(), 0)
  assert.deepEqual(h.bases.map(b => b.status), ['ready', 'switching', 'ready'])
  assert.equal(h.adapter.basemap().id, 'tomtom-night')
})

test('a failing or denied base style keeps the previous one and the project layers', async t => {
  styleServer(t, { carto: 404, tomtom: 403 })
  const h = await setup(t, { mode: 'rest' })
  await tick()
  h.emit('load')
  h.adapter.update(state)
  const before = [...h.order]
  assert.equal(await h.adapter.setBasemap('carto'), false)
  assert.equal(await h.adapter.setBasemap('tomtom'), false)
  assert.equal(h.swaps.length, 0)
  assert.deepEqual(h.order, before)
  assert.deepEqual(h.bases.slice(-4).map(b => [b.status, b.id, b.failed]), [
    ['switching', 'carto', undefined], ['error', 'osm-bright', 'carto'],
    ['switching', 'tomtom', undefined], ['denied', 'osm-bright', 'tomtom']])
  // A missing tile (osm-liberty's third-party relief raster 404s) while loading is not a style failure.
  await h.adapter.setBasemap('osm-liberty')
  const previous = h.options().style
  h.emit('error', { error: { status: 404 }, tile: {}, sourceId: 'natural_earth_shaded_relief' })
  assert.equal(h.swaps.length, 1)
  // The style itself fails while loading: swap back to the previous style object.
  h.emit('error', { error: { status: 404 } })
  assert.equal(h.swaps.length, 2)
  assert.equal(h.swaps[1][0], previous)
  h.emit('style.load')
  assert.deepEqual(h.order, before)
  assert.equal(h.adapter.basemap().id, 'osm-bright')
  assert.deepEqual(h.bases.at(-1), { status: 'error', id: 'osm-bright', failed: 'osm-liberty' })
  assert.equal(h.removed(), 0)
  assert.equal(h.status.at(-1), 'ready')
})

test('remembered base style is fetched first and falls back to the default when missing', async t => {
  const asked = styleServer(t, { carto: 404 })
  const h = await setup(t, { mode: 'rest', basemap: 'carto' })
  await tick()
  assert.deepEqual(asked, ['carto', 'osm-bright'])
  assert.ok(h.options().style)
  assert.equal(h.options().style.center, undefined)
  h.emit('load')
  assert.equal(h.adapter.basemap().id, 'osm-bright')
  assert.equal(h.bases[0].failed, 'carto')
})

test('no key or local style: base switching is unavailable; destroy removes the style listener', async t => {
  const asked = styleServer(t)
  const h = await setup(t, { mode: 'local' })
  await tick()
  h.emit('load')
  assert.equal(h.adapter.basemap().available, false)
  assert.equal(await h.adapter.setBasemap('tomtom-night'), false)
  assert.deepEqual(asked, [])
  assert.deepEqual(h.bases, [{ status: 'unavailable', id: undefined }])
  assert.ok(h.events.has('style.load'))
  h.adapter.destroy()
  assert.equal(h.events.size, 0)
  assert.equal(await h.adapter.setBasemap('osm-bright'), false)
})

test('after start, base tile errors never stop WeMap or swap the chosen style back', async t => {
  const h = await setup(t, { mode: 'provider' })
  await tick()
  h.emit('load')
  h.adapter.update(state)
  const before = [...h.order], status = h.status.length
  h.emit('error', { tile: {}, error: { status: 404 }, sourceId: 'openmaptiles' })
  h.emit('error', { tile: {}, error: { status: 503 } })
  h.emit('error', { error: { message: 'sprite' } })
  assert.equal(h.removed(), 0)
  assert.equal(h.status.length, status)
  assert.deepEqual(h.order, before)
  assert.deepEqual(h.errors, [])
})
