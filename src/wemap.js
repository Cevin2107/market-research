import { pointIds as POINTS, ramp as COLORS, administrativeStrokes, administrativeInk } from './domain.js'

// https://docs.wemap.asia/web-sdk/guides
const CDN = 'https://unpkg.com/wemap-gl-js@0.0.4/dist/wemap-gl'
// Enclose both administrative snapshots, including Bạch Long Vĩ.
const OVERVIEW = [[106.124, 20.123], [107.743, 21.238]]
const NO_DATA = '#CBD5E1'
const localStyle = () => ({ version: 8, sources: {}, layers: [
  { id: 'hp-background', type: 'background', paint: { 'background-color': '#EAF1F5' } }
] })
let sdk

export function loadSDK() {
  if (sdk) return sdk
  const css = document.createElement('link')
  css.rel = 'stylesheet'
  css.crossOrigin = 'anonymous'
  css.integrity = 'sha384-W1ML+uebA2Rvudvq50HfdGyCybJ2qpSachcdPYlkBu2wnAkxG3wy4b30LTFAA4br'
  css.href = CDN + '.css'
  const js = document.createElement('script')
  js.crossOrigin = 'anonymous'
  js.integrity = 'sha384-36gC+xGQrJdTFRRU3SLPe6TriOu0JcKt1jbk67c8bS88FuMF5T4BdMLccbkHro7N'
  js.src = CDN + '.js'
  const assets = [css, js]
  const pending = assets.map(asset => new Promise((resolve, reject) => {
    asset.onload = resolve
    asset.onerror = reject
    document.head.append(asset)
  }))
  let timer
  const timeout = new Promise((_, reject) => { timer = setTimeout(reject, 15000) })
  sdk = Promise.race([Promise.all(pending), timeout]).then(() => {
    if (typeof globalThis.wemapgl?.Map !== 'function') throw new Error('WeMap GL JS')
    return globalThis.wemapgl
  }).catch(error => {
    assets.forEach(asset => asset.remove())
    sdk = undefined
    throw error
  }).finally(() => {
    clearTimeout(timer)
    for (const asset of assets) asset.onload = asset.onerror = null
  })
  return sdk
}

function populationColor(metric, breaks) {
  if (breaks?.length !== 4 || !breaks.every(Number.isFinite)) return NO_DATA
  const value = ['get', metric]
  // Descending lower bounds also handle coincident quantiles.
  const color = ['case', ['!=', ['typeof', value], 'number'], NO_DATA]
  for (let i = 3; i >= 0; i--) {
    color.push(['>=', ['number', value], breaks[i]], COLORS[i + 1])
  }
  return [...color, COLORS[0]]
}

function squareIcon() {
  const data = new Uint8Array(40 * 40 * 4).fill(255)
  for (let y = 3; y < 37; y++) {
    for (let x = 3; x < 37; x++) data.set([109, 40, 217], 4 * (y * 40 + x))
  }
  return { data, width: 40, height: 40 }
}

function styles({ metric, breaks }, font, local) {
  const major = ['in', 'highway', 'motorway', 'trunk', 'primary', 'secondary', 'tertiary',
    'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']
  const cluster = ['has', 'point_count']
  const count = {
    ...font, 'text-field': '{point_count_abbreviated}', 'text-size': 13,
    'text-allow-overlap': true, 'text-ignore-placement': true
  }
  const line = (id, source, color, width) => ({
    id, source, type: 'line', paint: { 'line-color': color, 'line-width': width }
  })
  const square = {
    'icon-image': 'hp-square', 'icon-allow-overlap': true, 'icon-ignore-placement': true
  }
  const layers = [
    { id: 'population', source: 'population', type: 'fill', paint: {
      'fill-color': populationColor(metric, breaks), 'fill-opacity': 0.69, 'fill-outline-color': 'rgba(0,0,0,0)'
    } },
    { id: 'wards', source: 'wards', type: 'fill', paint: { 'fill-color': '#087F8C', 'fill-opacity': 0.03, 'fill-outline-color': 'rgba(0,0,0,0)' } },
    { ...line('boundaries', 'ward-lines', administrativeInk.ward.color, administrativeInk.ward.width),
      filter: ['==', 'kind', 'shared'], layout: {'line-join':'round','line-cap':'butt'} },
    { ...line('ward-exterior', 'ward-lines', administrativeInk.ward.color, administrativeInk.ward.width),
      filter: ['==', 'kind', 'exterior'], layout: {'line-join':'round','line-cap':'butt'} },
    { ...line('province', 'province', administrativeInk.city.color, administrativeInk.city.width),
      layout: {'line-join':'round','line-cap':'butt'} },
    { ...line('side', 'roads', '#74879B', ['interpolate', ['linear'], ['zoom'], 14, 1, 18, 3]),
      filter: ['none', major], minzoom: 14 },
    { ...line('main', 'roads', '#425B76', ['interpolate', ['linear'], ['zoom'], 9, 1, 17, 4]),
      filter: major, minzoom: 9 },
    line('halo', 'selection', '#FFFFFF', 6),
    line('focus', 'selection', '#087F8C', 3),
    { id: 'labels', source: 'wards', type: 'symbol', minzoom: 10,
      layout: { ...font, 'text-field': '{name}', 'text-size': 13 },
      paint: { 'text-color': '#14283F', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 } },
    { id: 'poi', source: 'poi', type: 'circle', paint: {
      'circle-radius': ['case', cluster, 15, 6], 'circle-color': '#B45309',
      'circle-stroke-width': 2, 'circle-stroke-color': '#FFFFFF'
    } },
    { id: 'count', source: 'poi', type: 'symbol', filter: cluster,
      layout: count, paint: { 'text-color': '#FFFFFF' } },
    { id: 'companies', source: 'companies', type: 'symbol', filter: ['!has', 'point_count'],
      layout: { ...square, 'icon-size': 0.4 } },
    { id: 'group', source: 'companies', type: 'symbol', filter: cluster,
      layout: { ...square, ...(local ? {} : count), 'icon-size': 0.9 }, paint: { 'text-color': '#FFFFFF' } }
  ]
  // The local style has no remote glyphs; keep the cluster shapes and click handling.
  return local ? layers.filter(layer => !['labels', 'count'].includes(layer.id)) : layers
}

function bounds(feature) {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity
  function visit(coords) {
    if (Array.isArray(coords[0])) return coords.forEach(visit)
    const [lng, lat] = coords
    west = Math.min(west, lng)
    south = Math.min(south, lat)
    east = Math.max(east, lng)
    north = Math.max(north, lat)
  }
  visit(feature.geometry.coordinates)
  return [[west, south], [east, north]]
}

function sourceOptions(id, data) {
  if (!POINTS.includes(id)) return { type: 'geojson', data }
  // Tile encoders may discard string feature IDs. Match back to the original records.
  const features = data.features.filter(f => f.geometry?.type === 'Point').map(f => ({
    ...f, properties: { ...f.properties, hp_id: String(f.id) }
  }))
  return { type: 'geojson', cluster: true, clusterRadius: 38, clusterMaxZoom: 15,
    data: { type: 'FeatureCollection', features } }
}

// Filters can rebuild a collection while retaining the same immutable records.
function sameData(id, first, second) {
  if (first === second) return true
  return POINTS.includes(id) && first && second &&
    first.features.length === second.features.length &&
    first.features.every((feature, i) => feature === second.features[i])
}

export function createMap({ container, token, mode = 'provider', onStatus, onSelect, onLayerError, insets = () => ({}) }) {
  const local = mode === 'local'
  const controller = new AbortController()
  let stage = "cdn"
  let map, timer, ready = false, closed = false, pendingFocus, writing
  let state = { layers: {}, visible: {} }
  let font = {}
  const rendered = new Map()
  const failures = new Map()
  const listeners = { load: loaded, error: mapError, click: select, webglcontextlost: lost, dragstart: () => { pendingFocus = undefined } }

  // SDK gestures interrupt easing themselves. Calling stop during dragstart resets active handlers.
  function stopCamera() {
    pendingFocus = undefined
    map?.stop?.()
  }

  function duration() {
    return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 240
  }

  function padding() {
    const p = insets()
    return Object.fromEntries(['top', 'right', 'bottom', 'left'].map(k =>
      [k, 24 + Math.max(0, Math.round(p?.[k] || 0))]))
  }

  function centerOn(center, zoom) {
    stopCamera()
    const p = padding()
    map.easeTo({ center, zoom, duration: duration(),
      offset: [(p.left - p.right) / 2, (p.top - p.bottom) / 2] })
  }

  function destroy() {
    if (closed) return
    closed = true
    controller.abort()
    ready = false
    clearTimeout(timer)
    if (!map) return
    for (const [type, handler] of Object.entries(listeners)) map.off(type, handler)
    map.remove()
    map = undefined
    rendered.clear()
    failures.clear()
  }

  function stop(status) {
    if (closed) return
    destroy()
    onStatus(status, stage)
  }
  function lost() { stop('webgl') }

  function sourceData(id) {
    if (id === 'province' || id === 'ward-lines') {
      const ink = administrativeStrokes(state.layers, state.visible)
      return id === 'province' ? ink.city : ink.wards
    }
    return id === 'selection' ? state.selection : state.layers[id]
  }

  function layerError(id) {
    if (failures.has(id)) return
    const data = sourceData(id)
    failures.set(id, data)
    // SDK validation errors may fire synchronously inside addLayer.
    queueMicrotask(() => {
      if (!closed && failures.get(id) === data) onLayerError(['selection','ward-lines'].includes(id) ? 'wards' : id)
    })
  }

  function mapError(event) {
    const source = event.sourceId ?? event.source?.id
    if (source?.startsWith('hp-')) return layerError(source.slice(3))
    if (writing) return layerError(writing)
    if (!local && [401,403].includes(event.error?.status)) return stop('denied')
    if (!ready || !local) stop(event.tile && !local ? 'tile-error' : 'error')
  }

  function render() {
    if (!ready) return
    const specs = styles(state, font, local)
    const ink = administrativeStrokes(state.layers, state.visible)
    for (const source of new Set(specs.map(spec => spec.source))) {
      const data = sourceData(source)
      const visibility = {}
      const enabled = spec => spec.id === 'province' ? ink.showCity :
        spec.id === 'boundaries' ? ink.showShared : spec.id === 'ward-exterior' ? ink.showExterior :
        (source === 'selection' || state.visible[source])
      const previous = rendered.get(source)
      if (data && sameData(source, failures.get(source), data)) continue
      failures.delete(source)
      if (!data && !previous) continue
      writing = source
      try {
        const key = 'hp-' + source
        if (data && !sameData(source, previous?.data, data)) {
          const options = sourceOptions(source, data)
          const existing = map.getSource(key)
          if (existing) existing.setData(options.data)
          else map.addSource(key, options)
        }
        if (source === 'companies' && !map.hasImage('hp-square')) map.addImage('hp-square', squareIcon())
        for (const [i, spec] of specs.entries()) {
          if (spec.source !== source) continue
          const id = 'hp-' + spec.id
          const visible = visibility[id] = data && enabled(spec) ? 'visible' : 'none'
          if (!map.getLayer(id)) {
            // A slow or retried layer still belongs below all following layers.
            const next = specs.slice(i + 1).find(s => map.getLayer('hp-' + s.id))
            map.addLayer({ ...spec, id, source: key, layout: { ...spec.layout, visibility: visible } },
              next && 'hp-' + next.id)
          } else {
            if (previous?.visibility?.[id] !== visible) map.setLayoutProperty(id, 'visibility', visible)
            if (source === 'population' && (state.metric !== previous?.metric || state.breaks !== previous?.breaks)) {
              map.setPaintProperty(id, 'fill-color', spec.paint['fill-color'])
            }
          }
        }
        rendered.set(source, { data, visibility, metric: state.metric, breaks: state.breaks })
      } catch {
        layerError(source)
      } finally {
        writing = undefined
      }
    }
  }

  function select({ point }) {
    if (!ready) return
    const targets = ['companies', 'group', 'poi', 'wards', 'population']
      .filter(id => state.visible[id === 'group' ? 'companies' : id] && map.getLayer('hp-' + id))
      .map(id => 'hp-' + id)
    if (!targets.length) return
    const hits = map.queryRenderedFeatures(point, { layers: targets })
    const matches = new Map()
    for (const hit of hits) {
      const id = hit.source.slice(3)
      if (!POINTS.includes(id)) continue
      if (hit.properties.cluster) {
        if (matches.size) continue
        return centerOn(hit.geometry.coordinates, Math.min(16, map.getZoom() + 2))
      }
      const original = state.layers[id]?.features.find(f => String(f.id) === hit.properties.hp_id)
      if (original) matches.set(original, id)
    }
    if (matches.size) return onSelect(matches.values().next().value, [...matches.keys()])
    const area = hits.find(hit => ['hp-wards', 'hp-population'].includes(hit.source))
    if (!area) return
    const code = area.properties.ward_code
    const find = id => state.layers[id]?.features.find(f => f.properties.ward_code === code)
    const feature = find('wards') ?? find('population')
    if (feature) onSelect('wards', [feature])
  }

  function focus(feature) {
    if (closed) return
    if (!ready) { pendingFocus = feature; return }
    if (feature?.geometry.type === 'Point') {
      centerOn(feature.geometry.coordinates, Math.max(16, map.getZoom()))
    } else {
      stopCamera()
      map.fitBounds(feature ? bounds(feature) : OVERVIEW, {
        padding: padding(), maxZoom: 16, linear: true, duration: feature === undefined ? 0 : duration()
      })
    }
  }

  function loaded() {
    if (closed || ready) return
    clearTimeout(timer)
    ready = true
    const fonts = map.getStyle().layers.map(l => l.layout?.['text-font'])
      .find(stack => Array.isArray(stack) && stack.length && stack.every(f => typeof f === 'string'))
    if (fonts) font = { 'text-font': fonts }
    render()
    onStatus(local ? 'ready-local' : 'ready')
    map?.resize()
    focus(pendingFocus)
  }

  async function start() {
    if (!local && !token?.trim()) return onStatus('missing')
    onStatus('loading')
    try {
      const gl = await loadSDK()
      if (closed) return
      if (gl.supported?.() === false) return lost()
      stage = 'sdk'
      timer = setTimeout(() => stop('error'), 25000)
      let styleOptions = local ? { style: localStyle() } : { accessToken: token.trim() }
      if (mode === 'rest' || mode === 'auto') {
        const url = new URL('https://apis.wemap.asia/v2/styles/osm-bright/style.json')
        url.searchParams.set('key', token.trim())
        try {
          const response = await fetch(url, {signal: controller.signal, cache: 'no-store',
            credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer'})
          if (closed) return
          if ([401,403].includes(response.status)) return stop('denied')
          if (!response.ok) return stop('style-error')
          const style = await response.json()
          if (closed) return
          if (style?.version !== 8 || !Array.isArray(style.layers) ||
              !Object.values(style.sources || {}).some(s => ['vector','raster'].includes(s?.type)))
            return stop('style-error')
          styleOptions = {style}
        } catch (error) {
          if (closed) return
          // A transport failure can hide the HTTP status. Never retry an explicit denial.
          if (mode !== 'auto' || !(error instanceof TypeError)) return stop('style-error')
          stage = 'retry'
          onStatus('loading',stage)
          if (closed) return
        }
      }
      token = undefined
      map = new gl.Map({ container, ...styleOptions, interactive: true, dragPan: true, touchZoomRotate: true,
        center: [106.93, 20.68], zoom: 8, attributionControl: true })
      map.dragPan?.enable()
      for (const [type, handler] of Object.entries(listeners)) map.on(type, handler)
      // Leave the lower-left corner available for the Atlas legend.
    } catch (error) {
      stop(/webgl/i.test(error?.message) ? 'webgl' : !local && stage === 'cdn' ? 'cdn-error' : 'error')
    }
  }

  start()
  return {
    update(next) { state = next; render() },
    home() { focus(null) },
    zoom(delta) {
      if (!ready) return
      stopCamera()
      map.zoomTo(map.getZoom() + delta, { duration: duration() })
    },
    resize() { map?.resize() },
    focus, stop: stopCamera, destroy
  }
}
