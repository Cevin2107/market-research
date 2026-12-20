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

// Base styles listed by the official SDK's own style picker (WeStyleSelector in
// wemap-gl-js@0.0.4/dist/wemap-gl.js). Each one is still validated when fetched.
const STYLES = 'https://apis.wemap.asia/v2/styles/'
export const DEFAULT_BASEMAP = 'osm-bright'
export const basemaps = [
  { id: 'osm-bright', name: 'Mặc định' },
  { id: 'mapbox-bright', name: 'Đường phố' },
  { id: 'osm-liberty', name: 'Liberty' },
  { id: 'carto', name: 'Carto' },
  { id: 'tomtom', name: 'TomTom' },
  { id: 'tomtom-night', name: 'Ban đêm', dark: true }
]
const knownBasemap = id => basemaps.some(b => b.id === id)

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
  const paths = ['in', 'highway', 'footway', 'path', 'steps', 'track', 'cycleway', 'pedestrian']
  const alley = ['any', ['==', 'is_alley', true], paths]
  const minor = ['all', ['none', major], ['none', paths], ['!=', 'is_alley', true]]
  const width = (...stops) => ['interpolate', ['exponential', 2], ['zoom'], ...stops.flat()]
  const cluster = ['has', 'point_count']
  const count = {
    ...font, 'text-field': '{point_count_abbreviated}', 'text-size': 13,
    'text-allow-overlap': true, 'text-ignore-placement': true
  }
  const line = (id, source, color, width) => ({
    id, source, type: 'line', paint: { 'line-color': color, 'line-width': width },
    layout: { 'line-join': 'round', 'line-cap': 'round' }
  })
  const square = {
    'icon-image': 'hp-square', 'icon-allow-overlap': true, 'icon-ignore-placement': true
  }
  const layers = [
    { id: 'population', source: 'population', type: 'fill', paint: {
      'fill-color': populationColor(metric, breaks),
      // Fade when zoomed in, so street names under the color stay readable.
      'fill-opacity': ['interpolate', ['linear'], ['zoom'], 11, 0.69, 14, 0.3], 'fill-outline-color': 'rgba(0,0,0,0)'
    } },
    { id: 'wards', source: 'wards', type: 'fill', paint: { 'fill-color': '#087F8C', 'fill-opacity': 0.03, 'fill-outline-color': 'rgba(0,0,0,0)' } },
    // City-wide main roads (overview file), below the chosen ward's full network.
    { ...line('overview-case', 'roadsMain', '#FFFFFF', width([11, 2.5], [14, 5], [16, 10], [18, 15])), minzoom: 11 },
    { ...line('overview', 'roadsMain', '#425B76', width([8, 0.8], [10, 1.2], [14, 3], [16, 7], [18, 11])) },
    // Same three tiers as the Canvas preview: alleys/footpaths, branch streets, main roads.
    // Widths grow with zoom (roughly real metres); white casings keep roads readable over fills.
    { ...line('alley', 'roads', '#8A9BB0', width([15, 0.7], [17, 2.5], [19, 3.5])),
      filter: alley, minzoom: 15, paint: { 'line-color': '#8A9BB0', 'line-width': width([15, 0.7], [17, 2.5], [19, 3.5]), 'line-opacity': 0.9 } },
    { ...line('side-case', 'roads', '#FFFFFF', width([15, 3.5], [17, 7], [19, 9])),
      filter: minor, minzoom: 15 },
    { ...line('side', 'roads', '#74879B', width([13, 0.8], [15, 2], [17, 4.5], [19, 6])),
      filter: minor, minzoom: 13 },
    { ...line('main-case', 'roads', '#FFFFFF', width([10, 2.5], [14, 5], [16, 10], [18, 15])),
      filter: major, minzoom: 9 },
    { ...line('main', 'roads', '#425B76', width([10, 1.5], [14, 3], [16, 7], [18, 11])),
      filter: major, minzoom: 9 },
    // Administrative lines above roads so they stay readable over the road network.
    { ...line('boundaries', 'ward-lines', administrativeInk.ward.color, administrativeInk.ward.width),
      filter: ['==', 'kind', 'shared'], layout: {'line-join':'round','line-cap':'butt'} },
    { ...line('ward-exterior', 'ward-lines', administrativeInk.ward.color, administrativeInk.ward.width),
      filter: ['==', 'kind', 'exterior'], layout: {'line-join':'round','line-cap':'butt'} },
    { ...line('province', 'province', administrativeInk.city.color, administrativeInk.city.width),
      layout: {'line-join':'round','line-cap':'butt'} },
    // Street names along the line (needs the WeMap style's glyphs, so not in the plain local style).
    { id: 'overview-names', source: 'roadsMain', type: 'symbol', minzoom: 14, filter: ['has', 'name'],
      layout: { ...font, 'text-field': '{name}', 'text-size': 12, 'symbol-placement': 'line', 'text-max-angle': 30 },
      paint: { 'text-color': '#1F3550', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 } },
    { id: 'road-names', source: 'roads', type: 'symbol', minzoom: 15, filter: ['has', 'name'],
      layout: { ...font, 'text-field': '{name}', 'text-size': 11, 'symbol-placement': 'line', 'text-max-angle': 30 },
      paint: { 'text-color': '#3B4F66', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 } },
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
      layout: { ...square, ...(local ? {} : count), 'icon-size': 0.9 }, paint: { 'text-color': '#FFFFFF' } },
    // Selected POI or business: drawn last so it stays above clusters.
    // White under teal keeps the ring readable on light and dark fills alike.
    { id: 'picked-halo', source: 'picked', type: 'circle', paint: {
      'circle-radius': 19, 'circle-color': '#FFFFFF', 'circle-opacity': 0.45,
      'circle-stroke-width': 6, 'circle-stroke-color': '#FFFFFF'
    } },
    { id: 'picked-ring', source: 'picked', type: 'circle', paint: {
      'circle-radius': 19, 'circle-opacity': 0, 'circle-stroke-width': 3, 'circle-stroke-color': '#087F8C'
    } },
    { id: 'picked', source: 'picked', type: 'circle', paint: {
      'circle-radius': 8, 'circle-color': ['match', ['get', 'kind'], 'companies', '#6D28D9', '#B45309'],
      'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF'
    } }
  ]
  // The local style has no remote glyphs; keep the cluster shapes and click handling.
  return local ? layers.filter(layer => !['labels', 'count', 'overview-names', 'road-names'].includes(layer.id)) : layers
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

// A style is usable only if it is a v8 style with at least one vector or raster source.
function validStyle(style) {
  return style?.version === 8 && Array.isArray(style.layers) &&
    Object.values(style.sources || {}).some(s => ['vector', 'raster'].includes(s?.type))
}

// The project layers own the camera: drop any camera the base style carries.
function withoutCamera(style) {
  if (!['center', 'zoom', 'bearing', 'pitch'].some(k => k in style)) return style
  const { center, zoom, bearing, pitch, ...rest } = style
  return rest
}

function fontsOf(style) {
  const fonts = style?.layers?.map(l => l.layout?.['text-font'])
    .find(stack => Array.isArray(stack) && stack.length && stack.every(f => typeof f === 'string'))
  return fonts ? { 'text-font': fonts } : {}
}

export function createMap({ container, token, mode = 'provider', basemap: wanted, onStatus, onSelect, dropPin, onLayerError,
  onBasemap = () => {}, insets = () => ({}) }) {
  const local = mode === 'local'
  const controller = new AbortController()
  let stage = "cdn"
  let map, timer, ready = false, closed = false, pendingFocus, writing
  let state = { layers: {}, visible: {} }
  let font = {}
  // Base style switching: only after a style was fetched through REST with the key.
  let key, basemap, startStyle, currentStyle, switching
  const rendered = new Map()
  let picked = {}
  const failures = new Map()
  let baseLoaded = false, hasBaseTile = false
  const listeners = { sourcedata: observeTile, load: loaded, render: renderedFrame, idle: renderedFrame, error: mapError, click: select, webglcontextlost: lost,
    'style.load': styleLoaded, dragstart: () => { pendingFocus = undefined } }

  // SDK gestures interrupt easing themselves. Calling stop during dragstart resets active handlers.
  function stopCamera() {
    pendingFocus = undefined
    map?.stop?.()
  }

  function duration() {
    return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 240
  }

  function padding(overview) {
    const p = insets(overview)
    return Object.fromEntries(['top', 'right', 'bottom', 'left'].map(k =>
      [k, 24 + Math.max(0, Math.round(p?.[k] || 0))]))
  }

  function centerOn(center, zoom) {
    stopCamera()
    const p = padding()
    map.easeTo({ center, zoom, duration: duration(),
      offset: [(p.left - p.right) / 2, (p.top - p.bottom) / 2] })
  }

  let markers = []
  function destroy() {
    markers.forEach(m => m.remove())
    if (closed) return
    closed = true
    controller.abort()
    ready = false
    clearTimeout(timer)
    clearTimeout(switching?.timer)
    switching = undefined
    key = undefined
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
    if (id === 'picked') {
      // No selection: no data, so the layers are hidden (or never created).
      const p = state.picked
      if (!p) return null
      if (picked.feature !== p.feature || picked.kind !== p.id) {
        picked = { feature: p.feature, kind: p.id, data: { type: 'FeatureCollection', features: [{
          type: 'Feature', geometry: p.feature.geometry, properties: { kind: p.id }
        }] } }
      }
      return picked.data
    }
    return id === 'selection' ? state.selection : state.layers[id]
  }

  function layerError(id) {
    if (failures.has(id)) return
    const data = sourceData(id)
    failures.set(id, data)
    // SDK validation errors may fire synchronously inside addLayer.
    queueMicrotask(() => {
      // The highlight is decoration only; its failure must not flag a data layer.
      if (!closed && id !== 'picked' && failures.get(id) === data) onLayerError(['selection','ward-lines'].includes(id) ? 'wards' : id === 'roadsMain' ? 'roads' : id)
    })
  }

  function mapError(event) {
    const source = event.sourceId ?? event.source?.id
    if (source?.startsWith('hp-')) return layerError(source.slice(3))
    if (writing) return layerError(writing)
    // A missing base tile (or a decorative third-party source such as osm-liberty's relief raster,
    // which 404s) is local: MapLibre skips that tile. It must never swap the style back or drop
    // WeMap for the GeoJSON preview once the map is running.
    const baseTile = !!event.tile || !!(source && !source.startsWith('hp-'))
    if (switching?.applying) return baseTile ? undefined : revert(switching)
    if (ready) {
      // A base style the reader chose must not take the project layers down with it.
      if (!baseTile && !local && basemap !== startStyle?.id && currentStyle) revert({ id: basemap, previous: startStyle })
      return
    }
    if (!local && [401,403].includes(event.error?.status)) return stop('denied')
    stop(baseTile && !local ? 'tile-error' : 'error')
  }

  function render() {
    if (!ready || switching?.applying) return
    const specs = styles(state, font, local)
    const ink = administrativeStrokes(state.layers, state.visible)
    for (const source of new Set(specs.map(spec => spec.source))) {
      const data = sourceData(source)
      const visibility = {}
      const enabled = spec => spec.id === 'province' ? ink.showCity :
        spec.id === 'boundaries' ? ink.showShared : spec.id === 'ward-exterior' ? ink.showExterior :
        source === 'picked' ? !!state.picked && !!state.visible[state.picked.id] :
        source === 'roadsMain' ? !!state.visible.roads :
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

  function select({ point, lngLat }) {
    if (ready && lngLat && dropPin?.(lngLat)) return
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
        // The SDK otherwise keeps this padding and adds it to the offset of the next centerOn().
        padding: padding(!feature), retainPadding: false, maxZoom: 16, linear: true, duration: feature === undefined ? 0 : duration()
      })
    }
  }

  function observeTile(event) {
    if (closed || ready || local || !event.tile || event.sourceId?.startsWith('hp-')) return
    if (event.tile.state === 'loaded' && ['raster', 'vector'].includes(event.source?.type)) hasBaseTile = true
  }

  function loaded() {
    if (closed || ready) return
    baseLoaded = true
    if (local || typeof map.triggerRepaint !== 'function') renderedFrame()
    else map.triggerRepaint()
  }
  function renderedFrame() {
    if (closed || ready || !baseLoaded) return
    if (!local && (map.areTilesLoaded?.() === false || map.loaded?.() === false)) return
    // An SDK can finish loading even if every tile returned 404.
    if (!local && map.areTilesLoaded && !hasBaseTile) {
      if (map.queryRenderedFeatures?.().length) hasBaseTile = true
      else return
    }
    clearTimeout(timer)
    ready = true
    font = fontsOf(map.getStyle())
    render()
    onStatus(local ? 'ready-local' : 'ready')
    map?.resize()
    focus(pendingFocus)
  }

  // Returns { style } for a valid v8 style, otherwise { status: 'denied' | 'error' }.
  // Transport failures (TypeError) are rethrown so the caller can decide.
  async function fetchStyle(id, secret = key) {
    const url = new URL(STYLES + id + '/style.json')
    url.searchParams.set('key', secret)
    const response = await fetch(url, { signal: controller.signal, cache: 'no-store',
      credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' })
    if ([401, 403].includes(response.status)) return { status: 'denied', id }
    if (!response.ok) return { status: 'error', id }
    const style = await response.json()
    return validStyle(style) ? { style: withoutCamera(style), id } : { status: 'error', id }
  }

  function apply(job) {
    // The SDK drops every custom source, layer and image on a full style swap.
    job.applying = true
    switching = job
    clearTimeout(job.timer)
    job.timer = setTimeout(() => revert(job), 20000)
    try {
      map.setStyle(job.style, { diff: false })
    } catch {
      revert(job)
    }
  }

  function revert(job) {
    clearTimeout(job.timer)
    // The style we came from also failed: the existing fallback takes over.
    if (job.back || !job.previous) { switching = undefined; return stop('style-error') }
    apply({ id: job.previous.id, style: job.previous.style, back: true, failed: job.id })
  }

  function styleLoaded() {
    const job = switching
    if (closed || !job?.applying) return
    clearTimeout(job.timer)
    switching = undefined
    basemap = job.id
    currentStyle = { id: job.id, style: job.style }
    rendered.clear()
    failures.clear()
    font = fontsOf(map.getStyle())
    render()
    onBasemap(job.back ? { status: 'error', id: basemap, failed: job.failed } : { status: 'ready', id: basemap })
  }

  async function setBasemap(id) {
    if (closed || !ready || !key || !knownBasemap(id)) return false
    if (id === basemap && !switching) return true
    if (switching?.applying) return false
    const job = switching = { id, previous: currentStyle }
    onBasemap({ status: 'switching', id, current: basemap })
    let result
    try {
      result = await fetchStyle(id)
    } catch {
      result = { status: 'error', id }
    }
    if (closed || switching !== job) return false
    if (!result.style) {
      switching = undefined
      onBasemap({ status: result.status, id: basemap, failed: id })
      return false
    }
    job.style = result.style
    apply(job)
    return true
  }

  async function start() {
    if (!local && !token?.trim()) return onStatus('missing')
    onStatus('loading')
    try {
      const gl = await loadSDK()
      if (closed) return
      if (gl.supported?.() === false) return lost()
      stage = 'sdk'
      timer = setTimeout(() => stop(baseLoaded && !hasBaseTile ? 'tile-error' : 'timeout'), 25000)
      let styleOptions = local ? { style: localStyle() } : { accessToken: token.trim() }
      if (mode === 'rest' || mode === 'auto') {
        try {
          // A remembered choice that is no longer served falls back to the default style once.
          const first = knownBasemap(wanted) ? wanted : DEFAULT_BASEMAP
          let result = await fetchStyle(first, token.trim())
          if (closed) return
          if (result.status === 'error' && first !== DEFAULT_BASEMAP) {
            onBasemap({ status: 'error', id: DEFAULT_BASEMAP, failed: first })
            result = await fetchStyle(DEFAULT_BASEMAP, token.trim())
            if (closed) return
          }
          if (result.status === 'denied') return stop('denied')
          if (!result.style) return stop('style-error')
          styleOptions = { style: result.style }
          key = token.trim()
          basemap = result.id
          startStyle = currentStyle = { id: result.id, style: result.style }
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
      onBasemap({ status: key ? 'ready' : 'unavailable', id: basemap })
      for (const [type, handler] of Object.entries(listeners)) map.on(type, handler)
      // Leave the lower-left corner available for the Atlas legend.
    } catch (error) {
      stop(/webgl/i.test(error?.message) ? 'webgl' : !local && stage === 'cdn' ? 'cdn-error' : 'error')
    }
  }

  start()
  return {
    itinerary(stops, line, place) {
      if (!ready || closed) return
      markers.forEach(m => m.remove())
      markers = []
      stops.forEach((stop,i) => {
        if (!stop) return
        const el = document.createElement('div')
        el.className = 'tripMarker'
        el.textContent = i ? 'B' : 'A'
        markers.push(new globalThis.wemapgl.Marker({element:el}).setLngLat(stop.xy).addTo(map))
      })
      if (place) {
        const el = document.createElement('div')
        el.className = 'placeMarker'
        markers.push(new globalThis.wemapgl.Marker({element:el}).setLngLat(place.xy).addTo(map))
      }
      const data = {type:'FeatureCollection',features:line ? [
        {type:'Feature',properties:{},geometry:{type:'LineString',coordinates:line}}
      ] : []}
      const source = map.getSource('trip')
      if (source) source.setData(data)
      else if (line) {
        map.addSource('trip',{type:'geojson',data})
        map.addLayer({id:'trip-outline',source:'trip',type:'line',paint:{'line-color':'#ffffff','line-width':8}})
        map.addLayer({id:'trip',source:'trip',type:'line',paint:{'line-color':'#145ee6','line-width':5}})
      }
    },
    update(next) { state = next; render() },
    home() { focus(null) },
    zoom(delta) {
      if (!ready) return
      stopCamera()
      map.zoomTo(map.getZoom() + delta, { duration: duration() })
    },
    resize() { map?.resize() },
    basemap: () => ({ id: basemap, available: !!key && ready, switching: !!switching }),
    setBasemap,
    focus, stop: stopCamera, destroy
  }
}
