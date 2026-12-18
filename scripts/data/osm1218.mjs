// OSM Overpass supplement for amenities (POI) and business sites, one query per ward bbox.
// Usage:
//   node scripts/data/osm1218.mjs fetch     download raw responses into data/staging/osm1218/raw/ (resumable)
//   node scripts/data/osm1218.mjs build     deterministic release data/processed/osm1218/ from staging + sites1136
//   node scripts/data/osm1218.mjs --check   check the release (and rebuild byte-for-byte when staging exists)
// Raw responses stay in data/staging/ (gitignored). Only tags are used; no phone/email/contact tags are kept.
import assert from 'node:assert/strict';
import {readFileSync as read, writeFileSync as write, existsSync, mkdirSync, copyFileSync} from 'node:fs';
import {hash} from 'node:crypto';

export const parentDir = 'data/processed/sites1136/';
export const releaseDir = 'data/processed/osm1218/';
export const stageDir = 'data/staging/osm1218/';
export const revisionId = 'hp-osm-20261218-1218';
export const sourceId = 'OSM_OVERPASS_1218';
const rawDir = stageDir + 'raw/';
const json = p => JSON.parse(read(p, 'utf8'));
const sha = p => hash('sha256', read(p));
// Main instance first; public mirrors when it is at capacity (502/429/504). kumi.systems was failing on 18/12.
const endpoints = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const agent = 'atlas-market-research/0.1';

// ---------- query ----------
const AMENITY = 'marketplace|school|hospital|clinic|doctors|dentist|pharmacy|bank|atm|restaurant|cafe|fast_food|food_court|fuel|post_office|community_centre|kindergarten|college|university|library|townhall|bus_station|ferry_terminal|cinema|theatre|bar|pub|ice_cream|charging_station|language_school|events_venue|exhibition_centre|conference_centre|car_wash|place_of_worship|arts_centre|parking|motorcycle_parking';
const TOURISM = 'hotel|motel|guest_house|hostel|museum|attraction|viewpoint|information|gallery|picnic_site|resort|theme_park|zoo';
const LEISURE = 'park|sports_centre|stadium|pitch|fitness_centre|playground|garden|golf_course|sports_hall|fitness_station|water_park|swimming_pool';
export function query([w, s, e, n]) {
  return `[out:json][timeout:180][bbox:${s},${w},${n},${e}];
(
  nwr[amenity~"^(${AMENITY})$"];
  nwr[shop];
  nwr[tourism~"^(${TOURISM})$"];
  nwr[leisure~"^(${LEISURE})$"];
  nwr[healthcare];
  node[highway=bus_stop];
  nwr[railway=station];
  nwr[office][name];
  nwr[craft][name];
  nwr[man_made=works];
  nwr[industrial];
  wr[landuse=industrial][name];
  nwr[name~"^(Công ty|CÔNG TY|Cty|CTY|Cong ty)"];
);
out tags center;`;
}

// ---------- geometry ----------
function ringsOf(g) { return g.type === 'Polygon' ? [g.coordinates] : g.coordinates; }
export function bboxOf(g) {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const poly of ringsOf(g)) for (const [x, y] of poly[0]) { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); }
  return [w, s, e, n];
}
// Even-odd ray casting over every ring of one polygon (outer + holes).
function inRing([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function pip(p, g) {
  return ringsOf(g).some(([outer, ...holes]) => inRing(p, outer) && !holes.some(h => inRing(p, h)));
}
export function wardIndex(wards) {
  const list = wards.map(f => ({id: f.id, g: f.geometry, b: bboxOf(f.geometry)}));
  return p => list.filter(({b: [w, s, e, n], g}) => p[0] >= w && p[0] <= e && p[1] >= s && p[1] <= n && pip(p, g)).map(x => x.id);
}

// ---------- fetch ----------
const sleep = ms => new Promise(r => setTimeout(r, ms));
// One request per ward bbox; a box larger than 0.04° that keeps failing (504/timeout) is split into 4 quadrants.
let preferred = 0; // start with the endpoint that answered last
async function post(q, label) {
  for (let attempt = 0; attempt < 12; attempt++) {
    await sleep(attempt < 6 ? 7000 : 15000);
    const index = (preferred + attempt) % 2, url = endpoints[index];
    try {
      const r = await fetch(url, {method: 'POST', headers: {'User-Agent': agent, 'Content-Type': 'application/x-www-form-urlencoded'},
        body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(200000)});
      const text = await r.text();
      if (!r.ok) { console.log(label, 'HTTP', r.status, url); continue; }
      const body = JSON.parse(text);
      if (!body.osm3s?.timestamp_osm_base || !Array.isArray(body.elements) || body.remark) { console.log(label, 'remark', body.remark); continue; }
      preferred = index;
      return {url, text, body};
    } catch (err) { console.log(label, 'error', err.name, err.message.slice(0, 80)); }
  }
  return null;
}
async function fetchBox(code, name, box, log) {
  if (log.tiles[name] && existsSync(rawDir + name + '.json')) return [name];
  const q = query(box), got = await post(q, name);
  if (got) {
    write(rawDir + name + '.json', got.text);
    log.tiles[name] = {ward_code: code, bbox: box, endpoint: got.url, query_sha256: hash('sha256', q), osm_base: got.body.osm3s.timestamp_osm_base,
      elements: got.body.elements.length, bytes: Buffer.byteLength(got.text), sha256: sha(rawDir + name + '.json'), fetched_utc: new Date().toISOString()};
    write(stageDir + 'fetch-log.json', JSON.stringify(log, null, 1) + '\n');
    console.log(name, got.body.elements.length, 'elements', got.body.osm3s.timestamp_osm_base, got.url);
    return [name];
  }
  const [w, s, e, n] = box;
  if (Math.max(e - w, n - s) < 0.04) throw Error('cannot fetch ' + name);
  const mx = Math.round((w + e) / 2 * 1e5) / 1e5, my = Math.round((s + n) / 2 * 1e5) / 1e5;
  const parts = [[w, s, mx, my], [mx, s, e, my], [w, my, mx, n], [mx, my, e, n]];
  const names = [];
  for (const [i, b] of parts.entries()) names.push(...await fetchBox(code, name + '-' + i, b, log));
  return names;
}
async function fetchAll() {
  mkdirSync(rawDir, {recursive: true});
  const wards = json(parentDir + 'wards.geojson').features.slice().sort((a, b) => a.id.localeCompare(b.id));
  const log = existsSync(stageDir + 'fetch-log.json') ? json(stageDir + 'fetch-log.json') : {tiles: {}, wards: {}};
  // Two polite workers (Overpass allows two slots per client); each still waits ≥6 s between its requests.
  const queue = wards.filter(f => !log.wards[f.id]);
  const worker = async () => { for (let f; (f = queue.shift());) await one(f); };
  const one = async f => {
    const pad = 0.002, [w, s, e, n] = bboxOf(f.geometry);
    const box = [w - pad, s - pad, e + pad, n + pad].map(v => Math.round(v * 1e5) / 1e5);
    try {
      log.wards[f.id] = await fetchBox(f.id, f.id, box, log);
      write(stageDir + 'fetch-log.json', JSON.stringify(log, null, 1) + '\n');
    } catch (err) { console.log(f.id, 'FAILED', err.message); }
  };
  await Promise.all([worker(), worker()]);
  console.log('wards complete', Object.keys(log.wards).length, '/ 114');
}

// ---------- classification ----------
const POI_NAMED_ONLY = new Set(['parking', 'motorcycle_parking', 'pitch', 'playground', 'garden', 'fitness_station', 'picnic_site', 'information',
  'other_shop', 'swimming_pool', 'kiosk', 'park', 'viewpoint', 'golf_course', 'stadium', 'sports_centre', 'water_park', 'zoo', 'theme_park', 'attraction']);
const SHOP_ALIAS = {chemist: 'cosmetics', doityourself: 'hardware', trade: 'hardware', building_materials: 'hardware', tiles: 'hardware',
  paint: 'hardware', tea: 'beverages', alcohol: 'beverages', wine: 'beverages', massage: 'beauty', nutrition_supplements: 'pharmacy',
  medical_supply: 'pharmacy', hifi: 'electronics', mobile_phone_accessories: 'mobile_phone', telecommunication: 'mobile_phone',
  boutique: 'clothes', fashion: 'clothes', fashion_accessories: 'clothes', bag: 'clothes', watches: 'jewelry', interior_decoration: 'furniture',
  bed: 'furniture', kitchen: 'houseware', frozen_food: 'food_and_beverage_store', deli: 'food_and_beverage_store', rice: 'grocery',
  farm: 'grocery', water: 'beverages', pastry: 'bakery', cake: 'bakery', stationery: 'books', newsagent: 'books', car_parts: 'car_parts',
  motorcycle_parts: 'motorcycle', scooter: 'motorcycle', 'e-bike': 'bicycle', butcher: 'butcher', tailor: 'tailor', fabric: 'fabric',
  gas: 'gas', agrarian: 'agrarian', pawnbroker: 'pawnbroker', money_lender: 'pawnbroker', lottery: 'lottery', photo: 'photo',
  funeral_directors: 'funeral', travel_agency: 'travel_agency', laundry: 'laundry', dry_cleaning: 'laundry', wholesale: 'wholesale'};
// Shop keys the release already labels (src/domain.js groups) plus the alias targets above.
const SHOP_KEYS = new Set(['supermarket', 'convenience', 'mall', 'department_store', 'mobile_phone', 'electronics', 'furniture', 'car', 'car_repair',
  'pet', 'hairdresser', 'clothes', 'florist', 'hardware', 'books', 'bakery', 'sports', 'beauty', 'optician', 'seafood', 'greengrocer',
  'variety_store', 'computer', 'jewelry', 'toys', 'cosmetics', 'gift', 'motorcycle', 'motorcycle_repair', 'copyshop', 'tyres', 'confectionery',
  'kiosk', 'houseware', 'baby_goods', 'bicycle', 'shoes', 'dairy', 'beverages', 'grocery', 'general', 'appliance', 'coffee', 'travel_agency',
  'laundry', 'arts_crafts_and_hobby_store', 'food_and_beverage_store', 'car_parts', 'butcher', 'tailor', 'fabric', 'gas', 'agrarian',
  'pawnbroker', 'lottery', 'photo', 'funeral', 'wholesale', 'pharmacy']);
const HEALTH = {hospital: 'hospital', clinic: 'clinic', doctor: 'clinic', centre: 'clinic', dentist: 'dentist', pharmacy: 'pharmacy'};
const LEISURE_KEYS = new Set(LEISURE.split('|'));
const TOURISM_KEYS = new Set(TOURISM.split('|'));

// Transformer stations and switchgear are sometimes mapped as shop=electronics ("TBA …", "LBS cột 01", "CD 371-7/02"): not amenities.
const POWER_NAME = /^(tba|trạm|cd|lbs|cột|mba|recloser|ds|máy cắt|dao)\b|^(cd|dao)\d|\b3\d\d[-\/q]|trạm biến áp|cầu dao|\blộ \d|\d{3}e\d|điện l[ựu]c|\bk?va\b/iu;
export function poiCategory(t) {
  if (t.power || (t.shop === 'electronics' && POWER_NAME.test(t.name ?? ''))) return null;
  const a = t.amenity;
  if (a) {
    if (a === 'doctors') return ['clinic', 'amenity=doctors'];
    if (a === 'place_of_worship') return [t.religion === 'buddhist' ? 'buddhist_place_of_worship' : 'place_of_worship', 'amenity=place_of_worship'];
    if (new RegExp('^(' + AMENITY + ')$').test(a)) return [a, 'amenity=' + a];
  }
  if (t.shop && !['vacant', 'no', 'disused'].includes(t.shop)) {
    const k = SHOP_ALIAS[t.shop] ?? t.shop;
    return [SHOP_KEYS.has(k) ? k : 'other_shop', 'shop=' + t.shop];
  }
  if (t.tourism && TOURISM_KEYS.has(t.tourism)) return [t.tourism, 'tourism=' + t.tourism];
  if (t.leisure && LEISURE_KEYS.has(t.leisure)) return [t.leisure, 'leisure=' + t.leisure];
  if (t.healthcare) return [HEALTH[t.healthcare] ?? 'healthcare', 'healthcare=' + t.healthcare];
  if (t.highway === 'bus_stop') return ['bus_stop', 'highway=bus_stop'];
  if (t.railway === 'station') return ['rail_station', 'railway=station'];
  if (t.office === 'government' && t.name) return ['government_office', 'office=government'];
  return null;
}

const COMPANY_NAME = /^(công ty|cty|cong ty)\b/iu;
const NOT_BUSINESS = /(trạm biến áp|\btba\b|trạm điện|substation|cột điện|trạm bơm|nghĩa trang|nghĩa địa|ubnd|ủy ban|uỷ ban|đài ptth|đài phát thanh|đài truyền hình|bảo hiểm xã hội|kho bạc|chi cục|cục thuế|ban ql|ban quản lý|sàn giao dịch việc làm|bảo tồn|conservation|\blobby\b|\bstories\b)/iu;
// Names that only say what the object is, not which business it is.
const GENERIC = /^(nhà xưởng|nha xuong|nhà máy|nha may|xưởng|xưởng cơ khí|xưởng sát|kho|nhà kho|tổng kho|khu công nghiệp|xí ngh?iệp|bãi container|hồ|hq|add name|khu vực cảng|phòng bảo vệ|công ty|cty)$/iu;
const NON_BUSINESS_OFFICE = new Set(['security', 'government', 'ngo', 'association', 'political_party', 'religion', 'diplomatic', 'quango',
  'educational_institution', 'administrative', 'union', 'police', 'military', 'charity', 'foundation']);
const COMMERCIAL_AMENITY = new Set(['bank', 'fuel', 'restaurant', 'cafe', 'fast_food', 'food_court', 'pharmacy', 'clinic', 'dentist', 'doctors',
  'bar', 'pub', 'ice_cream', 'car_wash', 'cinema', 'language_school']);
const OFFICE_KIND = {company: 'business_office', insurance: 'insurance_office', estate_agent: 'estate_agent', logistics: 'logistics',
  shipping: 'logistics', shipping_agent: 'logistics', freight_forwarder: 'logistics', moving_company: 'logistics', courier: 'logistics',
  lawyer: 'professional_service', accountant: 'professional_service', tax_advisor: 'professional_service', consulting: 'professional_service',
  notary: 'professional_service', architect: 'professional_service', engineer: 'professional_service', it: 'it_office',
  telecommunication: 'telecom_office', financial: 'finance_office', bank: 'finance_office', travel_agent: 'travel_agency',
  employment_agency: 'professional_service', advertising_agency: 'professional_service', construction_company: 'construction_company',
  energy_supplier: 'business_office', newspaper: 'business_office', property_management: 'estate_agent'};
const ZONE = /(khu công nghiệp|cụm công nghiệp|cụm cn|\bkcn\b|\bccn\b|industrial (park|zone)|khu kinh tế)/iu;
// landuse=industrial sometimes mis-tags farming areas ("Vùng trồng vải…"): not business sites.
const NOT_SITE = /^(vùng|khu vực trồng|tập thể)|trồng (vải|lúa|cây)/iu;
const FACTORY = /(nhà máy|xưởng|factory|plant\b)/iu;

// operator on small shops is often the owner's personal name: keep it only when it reads as an organisation.
const ORG = /(công ty|cty|tập đoàn|tổng công ty|ngân hàng|bank|petro|oil|group|co\.?,? ?ltd|\bjsc\b|corp|tnhh|cổ phần|\bcp\b|điện lực|viettel|vnpt|mobifone|vinmart|winmart|circle k|highlands|bưu điện|vnpost|chi nhánh|hợp tác xã|\bhtx\b)/iu;
export const orgOperator = v => v && ORG.test(v) ? v.trim() : null;
export const cleanName = v => v?.trim().replace(/[\s,;.:-]+$/u, '').trim() || null;
// Returns [category, primary tag] for a named business site, or [null, reason] when excluded.
export function businessKind(t, poi) {
  const name = cleanName(t.name);
  if (!name) return [null, 'no_name'];
  if (GENERIC.test(name)) return [null, 'generic_name'];
  if (t.power || t['building'] === 'transformer_tower' || NOT_BUSINESS.test(name)) return [null, 'power_or_public_works'];
  if (t.office && NON_BUSINESS_OFFICE.has(t.office) && !COMPANY_NAME.test(name)) return [null, 'public_office'];
  if (t.landuse === 'industrial' || t.industrial) {
    if (NOT_SITE.test(name)) return [null, 'not_a_site'];
    if (ZONE.test(name)) return ['industrial_zone', t.industrial ? 'industrial=' + t.industrial : 'landuse=industrial'];
    if (t.industrial === 'port' || t.industrial === 'shipyard') return ['port_shipyard', 'industrial=' + t.industrial];
    if (['warehouse', 'depot', 'logistics', 'storage'].includes(t.industrial)) return ['logistics', 'industrial=' + t.industrial];
    if (FACTORY.test(name) || t.industrial === 'factory') return ['industrial_works', t.industrial ? 'industrial=' + t.industrial : 'landuse=industrial'];
    return ['industrial_site', t.industrial ? 'industrial=' + t.industrial : 'landuse=industrial'];
  }
  if (t.man_made === 'works') return ['industrial_works', 'man_made=works'];
  if (t.office) return [OFFICE_KIND[t.office] ?? 'business_office', 'office=' + t.office];
  if (t.craft) return ['craft_workshop', 'craft=' + t.craft];
  if ((t.brand || orgOperator(t.operator)) && (t.shop || COMMERCIAL_AMENITY.has(t.amenity)) && poi) return [poi[0], poi[1]];
  if (COMPANY_NAME.test(name)) {
    // A bus stop or public building named after a company is not the company's site.
    if (!poi) return ['business_office', 'name=Công ty…'];
    if (t.shop || COMMERCIAL_AMENITY.has(t.amenity) || t.tourism) return [poi[0], poi[1]];
    return [null, 'named_after_company'];
  }
  return [null, 'not_business'];
}

// ---------- build ----------
const fold = s => String(s ?? '').normalize('NFC').toLowerCase().trim().replace(/\s+/gu, ' ');
const meters = ([x, y], [a, b]) => 111195 * Math.hypot((x - a) * Math.cos(y * Math.PI / 180), y - b);
const BROAD = {
  food: ['restaurant', 'cafe', 'fast_food', 'food_court', 'bar', 'pub', 'ice_cream', 'bakery', 'coffee'],
  retail: ['marketplace', 'supermarket', 'convenience', 'mall', 'department_store', 'shopping'],
  education: ['school', 'kindergarten', 'college', 'university', 'language_school', 'library'],
  health: ['hospital', 'clinic', 'pharmacy', 'dentist', 'healthcare'],
  finance: ['bank', 'atm', 'pawnbroker'],
  lodging: ['hotel', 'motel', 'guest_house', 'hostel', 'resort'],
  transport: ['bus_stop', 'bus_station', 'ferry_terminal', 'rail_station', 'transit_stop', 'transit_platform', 'fuel', 'charging_station', 'parking', 'motorcycle_parking'],
  public: ['post_office', 'community_centre', 'townhall', 'government_office', 'place_of_worship', 'buddhist_place_of_worship']
};
const broadOf = Object.fromEntries(Object.entries(BROAD).flatMap(([g, ks]) => ks.map(k => [k, g])));
export const broadGroups = [...Object.keys(BROAD), 'other'];
export const broad = c => broadOf[c] ?? 'other';
function address(t) {
  const parts = [[t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' '), t['addr:hamlet'], t['addr:subdistrict'] ?? t['addr:ward'],
    t['addr:district'], t['addr:city'] ?? t['addr:province']].map(v => v?.trim()).filter(Boolean);
  return parts.length ? parts.join(', ') : (t['addr:full']?.trim() || null);
}

export function build() {
  const parent = json(parentDir + 'manifest.json'), L = parent.layers;
  const log = json(stageDir + 'fetch-log.json');
  const wardsFc = json(parentDir + 'wards.geojson'), wards = wardsFc.features;
  const codes = wards.map(f => f.id).sort();
  assert.deepEqual(Object.keys(log.wards).sort(), codes, 'fetch incomplete');
  const locate = wardIndex(wards);
  const [W, S, E, N] = parent.bounds;
  // Union of elements; files read in ward-code order, identical object from several bboxes kept once.
  const elements = new Map(), bases = [];
  for (const name of codes.flatMap(code => log.wards[code])) {
    const file = rawDir + name + '.json';
    assert.equal(sha(file), log.tiles[name].sha256, file);
    const body = json(file);
    bases.push(body.osm3s.timestamp_osm_base);
    for (const el of body.elements) {
      const id = el.type + '/' + el.id;
      if (!elements.has(id)) elements.set(id, el);
    }
  }
  const oldPoi = json(parentDir + L.poi.file).features, overture = json(parentDir + L.poi.review.file).features;
  const oldBiz = json(parentDir + L.businesses.file).features, cdla = json(parentDir + L.businesses.review.file).features;
  const knownPoi = new Set(oldPoi.flatMap(f => [f.id, ...(f.properties.alternate_osm_ids ?? [])]));
  for (const pair of parent.sources.OSM_FULL.poi_review?.pairs ?? []) knownPoi.add(pair.review);
  const osmIdOf = p => p?.match(/openstreetmap\.org\/((?:node|way|relation)\/\d+)/)?.[1];
  const knownBiz = new Set([...oldBiz, ...cdla].flatMap(f => [f.id, osmIdOf(f.properties.osm_url), f.properties.related_poi_id,
    f.properties.existing_poi_id].filter(Boolean)));
  const counts = {elements: elements.size, outside_bounds: 0, outside_wards: 0, ambiguous_ward: 0, no_point: 0,
    poi_candidates: 0, poi_existing: 0, poi_unnamed_skipped: 0, poi_same_name_50m: 0, poi_added: 0,
    business_candidates: 0, business_existing: 0, business_same_name_100m: 0, business_added: 0, business_excluded: {}};
  const held = [];
  const poiIndex = [...oldPoi, ...overture].map(f => ({id: f.id, xy: f.geometry.coordinates, name: fold(f.properties.name), cat: f.properties.category, overture: !!f.properties.review_only}));
  const bizIndex = [...oldBiz, ...cdla].map(f => ({id: f.id, xy: f.geometry.coordinates, name: fold(f.properties.name)}));
  const newPoi = [], newBiz = [];
  const sorted = [...elements.entries()].sort(([a], [b]) => {
    const [ta, ia] = a.split('/'), [tb, ib] = b.split('/');
    return ta.localeCompare(tb) || Number(ia) - Number(ib);
  });
  const snapshot = bases.slice().sort().at(-1);
  for (const [id, el] of sorted) {
    const t = el.tags ?? {};
    const xy = el.type === 'node' ? [el.lon, el.lat] : el.center ? [el.center.lon, el.center.lat] : null;
    if (!xy) { counts.no_point++; continue; }
    if (!(xy[0] >= W && xy[0] <= E && xy[1] >= S && xy[1] <= N)) { counts.outside_bounds++; continue; }
    const hits = locate(xy);
    if (hits.length === 0) { counts.outside_wards++; continue; }
    if (hits.length > 1) { counts.ambiguous_ward++; continue; }
    const ward = hits[0], name = t.name?.trim() || null;
    const method = el.type === 'node' ? 'osm_node' : 'osm_polygon_center';
    const base = {source: 'OpenStreetMap', osm_url: 'https://www.openstreetmap.org/' + id, ward_code: ward, coordinate_method: method,
      provider: '© OpenStreetMap contributors', source_license: 'ODbL-1.0', source_snapshot: snapshot.slice(0, 10), source_id: sourceId};
    const poi = poiCategory(t);
    let poiFeature = null;
    if (poi) {
      counts.poi_candidates++;
      if (knownPoi.has(id)) { counts.poi_existing++; poiFeature = oldPoi.find(f => f.id === id || f.properties.alternate_osm_ids?.includes(id)) ?? null; }
      else if (!name && POI_NAMED_ONLY.has(poi[0])) counts.poi_unnamed_skipped++;
      else {
        const n = fold(name);
        const twin = n && poiIndex.find(o => o.name === n && (o.cat === poi[0] || o.overture) && meters(o.xy, xy) <= 50);
        if (twin) { counts.poi_same_name_50m++; held.push({layer: 'poi', id, kept: twin.id, meters: Math.round(meters(twin.xy, xy) * 100) / 100}); }
        else {
          const props = {source: base.source, osm_url: base.osm_url, coverage: 'osm_extract', name, category: poi[0], ward_code: ward,
            coordinate_method: method, osm_primary_tag: poi[1], provider: base.provider, source_license: base.source_license,
            source_snapshot: base.source_snapshot, source_id: sourceId};
          if (!name) props.unnamed = true;
          poiFeature = {type: 'Feature', id, geometry: {type: 'Point', coordinates: xy}, properties: props};
          newPoi.push(poiFeature);
          poiIndex.push({id, xy, name: n, cat: poi[0], overture: false});
          counts.poi_added++;
        }
      }
    }
    const [kind, why] = businessKind(t, poi);
    if (!kind) { if (why !== 'no_name' && why !== 'not_business') counts.business_excluded[why] = (counts.business_excluded[why] ?? 0) + 1; continue; }
    counts.business_candidates++;
    if (knownBiz.has(id)) { counts.business_existing++; continue; }
    const n = fold(cleanName(name)), twin = bizIndex.find(o => o.name === n && meters(o.xy, xy) <= 100);
    if (twin) { counts.business_same_name_100m++; held.push({layer: 'businesses', id, kept: twin.id, meters: Math.round(meters(twin.xy, xy) * 100) / 100}); continue; }
    const at = poiFeature ? poiFeature.geometry.coordinates : xy;
    const wardCode = poiFeature ? poiFeature.properties.ward_code : ward;
    const props = {name: cleanName(name), category: kind, osm_primary_tag: why, ward_code: wardCode};
    const addr = address(t);
    if (addr) props.address = addr;
    if (t.brand) props.brand = t.brand.trim();
    if (orgOperator(t.operator)) props.operator = orgOperator(t.operator);
    Object.assign(props, {coordinate_method: poiFeature ? poiFeature.properties.coordinate_method : method, osm_url: base.osm_url,
      source: 'OpenStreetMap', source_license: 'ODbL-1.0', source_snapshot: base.source_snapshot, source_id: sourceId,
      provider: base.provider, coverage: 'sample', verification: 'osm_candidate', evidence_level: 'mapped', entity_type: 'site',
      operating_status: 'unknown', position_accuracy_m: null,
      position_note: (method === 'osm_node' ? 'Điểm OSM' : 'Điểm đại diện của vùng OSM') +
        ' do cộng đồng ghi nhận. Chưa xác minh thực địa, chưa xác nhận pháp nhân hay tình trạng hoạt động.'});
    if (poiFeature) props.related_poi_id = poiFeature.id;
    newBiz.push({type: 'Feature', id, geometry: {type: 'Point', coordinates: at}, properties: props});
    bizIndex.push({id, xy: at, name: n});
    counts.business_added++;
  }
  const byWardId = (a, b) => a.properties.ward_code.localeCompare(b.properties.ward_code) || a.id.localeCompare(b.id);
  newPoi.sort(byWardId); newBiz.sort(byWardId);
  return {parent, log, wards, codes, oldPoi, overture, oldBiz, cdla, newPoi, newBiz, counts, held, bases};
}

const csvCell = v => v == null ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
export function coverageRows({wards, oldPoi, overture, oldBiz, cdla, newPoi, newBiz}) {
  const before = {}, after = {};
  for (const w of wards) {
    before[w.id] = {poi: 0, biz: 0, g: Object.fromEntries(broadGroups.map(g => [g, 0]))};
    after[w.id] = {poi: 0, biz: 0, g: Object.fromEntries(broadGroups.map(g => [g, 0]))};
  }
  for (const f of [...oldPoi, ...overture]) for (const t of [before, after]) { const r = t[f.properties.ward_code]; r.poi++; r.g[broad(f.properties.category)]++; }
  for (const f of newPoi) { const r = after[f.properties.ward_code]; r.poi++; r.g[broad(f.properties.category)]++; }
  for (const f of [...oldBiz, ...cdla]) { before[f.properties.ward_code].biz++; after[f.properties.ward_code].biz++; }
  for (const f of newBiz) after[f.properties.ward_code].biz++;
  const header = ['ward_code', 'name', 'kind', 'poi_before', 'poi_after', 'poi_added',
    ...broadGroups.flatMap(g => [g + '_before', g + '_after']), 'businesses_before', 'businesses_after', 'businesses_added', 'note'];
  const rows = wards.slice().sort((a, b) => a.id.localeCompare(b.id)).map(w => {
    const b = before[w.id], a = after[w.id];
    const note = [a.poi === 0 ? 'OSM chưa có điểm tiện ích đạt tiêu chí' : a.poi < 10 ? 'Ít điểm tiện ích trên OSM' : '',
      a.biz === 0 ? 'OSM chưa có cơ sở doanh nghiệp có tên đạt tiêu chí' : ''].filter(Boolean).join('; ');
    return [w.id, w.properties.name, w.properties.kind, b.poi, a.poi, a.poi - b.poi, ...broadGroups.flatMap(g => [b.g[g], a.g[g]]), b.biz, a.biz, a.biz - b.biz, note];
  });
  return '﻿' + [header, ...rows].map(r => r.map(csvCell).join(',')).join('\n') + '\n';
}

export function release() {
  const r = build(), {parent, log, wards, oldPoi, overture, oldBiz, cdla, newPoi, newBiz, counts, held, bases} = r;
  const out = releaseDir;
  mkdirSync(out, {recursive: true});
  const m = structuredClone(parent), L = m.layers;
  // Unchanged files.
  const same = ['province.geojson', 'wards.geojson', 'population.geojson', L.poi.review.file, L.businesses.review.file, 'CDLA-Permissive-2.0.txt'];
  for (const code of Object.keys(L.roads.by_ward)) for (const s of L.roads.by_ward[code].shards) same.push(s.file);
  for (const file of same) copyFileSync(parentDir + file, out + file);
  const emit = (file, features) => {
    const body = JSON.stringify({type: 'FeatureCollection', features}) + '\n';
    write(out + file, body);
    return {sha256: hash('sha256', body), bytes: Buffer.byteLength(body)};
  };
  const poiAll = [...oldPoi, ...newPoi], bizAll = [...oldBiz, ...newBiz];
  const poiFile = emit(L.poi.file, poiAll), bizFile = emit(L.businesses.file, bizAll);
  const everyPoi = [...poiAll, ...overture];
  const categories = {};
  for (const f of everyPoi) categories[f.properties.category] = (categories[f.properties.category] ?? 0) + 1;
  const types = {};
  for (const f of everyPoi) { const k = f.properties.review_only ? 'overture' : f.id.split('/')[0]; types[k] = (types[k] ?? 0) + 1; }
  L.poi = {...L.poi, count: everyPoi.length, sha256: poiFile.sha256, bytes: poiFile.bytes, before: parent.layers.poi.count,
    osm_count: poiAll.length, source_ids: [...parent.layers.poi.source_ids, sourceId], categories, types};
  const bizEvery = [...bizAll, ...cdla];
  L.businesses = {...L.businesses, count: bizEvery.length, sha256: bizFile.sha256, bytes: bizFile.bytes, before: parent.layers.businesses.count,
    core_count: bizAll.length, source_ids: [...parent.layers.businesses.source_ids, sourceId]};
  // Coverage by ward.
  const poiIds = new Set(everyPoi.map(f => f.id));
  const stats = {};
  for (const w of wards) stats[w.id] = {poi: 0, osm_poi: 0, overture_review: 0, businesses: null, linked_poi: 0};
  for (const f of everyPoi) { const s = stats[f.properties.ward_code]; s.poi++; s[f.properties.review_only ? 'overture_review' : 'osm_poi']++; }
  let linked = 0;
  for (const f of bizEvery) {
    const p = f.properties, s = stats[p.ward_code], ref = p.existing_poi_id || p.related_poi_id;
    s.businesses = (s.businesses ?? 0) + 1;
    if (ref && poiIds.has(ref)) { s.linked_poi++; linked++; }
  }
  for (const [code, s] of Object.entries(stats)) {
    s.combined_unique = s.poi + (s.businesses ?? 0) - s.linked_poi;
    m.coverage_by_ward[code] = {...parent.coverage_by_ward[code], ...s, overpass: 'queried_20261218'};
  }
  const csv = coverageRows(r);
  write(out + 'coverage-114.csv', csv);
  const wardsWith = (fs) => new Set(fs.map(f => f.properties.ward_code)).size;
  const sortedBases = bases.slice().sort();
  const requests = Object.keys(log.wards).sort().flatMap(code => log.wards[code]).map(tile => {
    const l = log.tiles[tile];
    return {tile, ward_code: l.ward_code, bbox: l.bbox, endpoint: l.endpoint, osm_base: l.osm_base, elements: l.elements, bytes: l.bytes, sha256: l.sha256};
  });
  m.sources[sourceId] = {
    url: endpoints[0], fallback_urls: endpoints.slice(1), checked: '2026-12-18', license: 'ODbL-1.0',
    license_url: 'https://opendatacommons.org/licenses/odbl/1-0/', attribution: '© OpenStreetMap contributors',
    osm_base_min: sortedBases[0], osm_base_max: sortedBases.at(-1),
    method: 'Overpass API, one query per ward bbox (+0.002°; split into quadrants when the server timed out), `out tags center;`. Node coordinates as is; ways/relations use the Overpass bbox center (osm_polygon_center). Ward by point-in-polygon on wards.geojson; points in no ward or in several wards dropped. Only name, category, addr:*, brand and operator kept; no phone, email or contact tags.',
    query_template_sha256: hash('sha256', query([0, 0, 0, 0])),
    raw_listing_sha256: hash('sha256', JSON.stringify(requests)), requests,
    rules: {
      poi: 'amenity/shop/tourism/leisure/healthcare/bus_stop/railway=station/office=government (named). Skip ids already in the parent POI layer (incl. alternate_osm_ids and held review ids) and same NFC lower-case name within 50 m of a parent/new POI of the same category or an Overture review point. Unnamed allowed except parking, pitch, playground, garden, information, other shops.',
      businesses: 'named office (not government/NGO/association), craft, man_made=works, industrial=*, landuse=industrial, shop or commercial amenity with brand/operator, names starting "Công ty/Cty". Excludes power, transformer, public works. Skip parent ids/links and same name within 100 m. verification=osm_candidate, operating_status=unknown. No ward-centre points.'
    },
    counts, held
  };
  m.revision = {
    id: revisionId, parent: sha(parentDir + 'manifest.json'), checked: '2026-12-18', license_sha256: parent.revision.license_sha256,
    sites: {...parent.revision.sites, before: parent.layers.businesses.count, after: bizEvery.length,
      wards_before: parent.revision.sites.wards_after, wards_after: wardsWith(bizEvery), linked_poi: linked,
      combined_unique: everyPoi.length + bizEvery.length - linked, coverage_sha256: hash('sha256', csv)},
    poi: {before: parent.layers.poi.count, after: everyPoi.length, osm_before: oldPoi.length, osm_after: poiAll.length,
      wards_before: wardsWith([...oldPoi, ...overture]), wards_after: wardsWith(everyPoi)}
  };
  delete m.revision.sites.audit_sha256;
  m.checked = '2026-12-18';
  write(out + 'manifest.json', JSON.stringify(m) + '\n');
  return {m, counts};
}

if (import.meta.main) {
  const mode = process.argv[2];
  if (mode === 'fetch') await fetchAll();
  else if (mode === 'build') {
    const {m, counts} = release();
    console.log('Wrote', releaseDir, m.revision, counts);
    const {check1218} = await import('./local.mjs');
    console.log('Check', check1218());
  } else if (mode === '--check') {
    const {check1218} = await import('./local.mjs');
    console.log('Check', check1218());
    if (existsSync(stageDir + 'fetch-log.json')) {
      // Rebuild into memory and compare with the tracked release, byte for byte.
      const r = build();
      const body = f => JSON.stringify({type: 'FeatureCollection', features: f}) + '\n';
      assert.equal(read(releaseDir + 'poi.geojson', 'utf8'), body([...r.oldPoi, ...r.newPoi]), 'poi rebuild differs');
      assert.equal(read(releaseDir + 'businesses.geojson', 'utf8'), body([...r.oldBiz, ...r.newBiz]), 'businesses rebuild differs');
      assert.equal(read(releaseDir + 'coverage-114.csv', 'utf8'), coverageRows(r), 'coverage rebuild differs');
      console.log('Rebuild from staging matches', Object.keys(json(stageDir + 'fetch-log.json').tiles).length, 'raw tiles');
    } else console.log('No data/staging/osm1218: skipped rebuild comparison');
  } else console.log('Usage: node scripts/data/osm1218.mjs fetch|build|--check');
}
