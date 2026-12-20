export const names = {
  province:'Địa giới thành phố', wards:'Xã, phường và đặc khu', roads:'Đường, ngõ và ngách',
  poi:'Điểm tiện ích', population:'Dân số', companies:'Doanh nghiệp'
};
export const ids = Object.keys(names);
export const pointIds = ['poi','companies'];
export const groups = {track:'Đường chạy',pier:'Cầu tàu',bank:'Ngân hàng', hotel:'Khách sạn', restaurant:'Nhà hàng', school:'Trường học',
  cafe:'Quán cà phê', convenience:'Cửa hàng tiện lợi', attraction:'Điểm tham quan', pharmacy:'Nhà thuốc',
  supermarket:'Siêu thị', hospital:'Bệnh viện', marketplace:'Chợ', mall:'Trung tâm thương mại',
  clinic:'Phòng khám',museum:'Bảo tàng',kindergarten:'Mầm non',college:'Đào tạo và bồi dưỡng',university:'Đại học',dentist:'Nha khoa',
  bus_stop:'Điểm dừng xe buýt',information:'Thông tin du lịch',fuel:'Nhiên liệu',ferry_terminal:'Bến phà',transit_stop:'Điểm dừng công cộng',rail_station:'Ga tàu',
  motel:'Nhà nghỉ ven đường',mobile_phone:'Điện thoại',park:'Công viên',electronics:'Điện máy',bus_station:'Bến xe',furniture:'Nội thất',
  fast_food:'Đồ ăn nhanh',community_centre:'Nhà văn hóa',post_office:'Bưu điện',government_office:'Cơ quan hành chính',transit_platform:'Sân đón khách',
  sports_centre:'Trung tâm thể thao',car:'Ô tô',stadium:'Sân vận động',library:'Thư viện',car_repair:'Sửa xe',atm:'ATM',townhall:'Trụ sở chính quyền',
  pet:'Thú cưng',department_store:'Bách hóa',parking:'Bãi đỗ xe',playground:'Sân chơi',hairdresser:'Làm tóc',clothes:'Thời trang',
  fitness_centre:'Phòng tập',florist:'Cửa hàng hoa',hostel:'Nhà trọ',hardware:'Vật liệu và dụng cụ',books:'Nhà sách',bakery:'Tiệm bánh',
  sports:'Đồ thể thao',beauty:'Làm đẹp',optician:'Kính mắt',seafood:'Hải sản',garden:'Vườn',greengrocer:'Rau quả',guest_house:'Nhà nghỉ',
  variety_store:'Tạp hóa',viewpoint:'Điểm ngắm cảnh',food_court:'Khu ẩm thực',arts_crafts_and_hobby_store:'Mỹ nghệ',food_and_beverage_store:'Thực phẩm và đồ uống',
  buddhist_place_of_worship:'Chùa',historic_site:'Di tích',manufacturer:'Sản xuất',shopping:'Mua sắm',
  place_of_worship:"Công trình tín ngưỡng, tôn giáo",
  cinema:"Rạp chiếu phim",
  theatre:"Nhà hát, sân khấu",
  bar:"Quán bar",
  pub:"Quán bia, pub",
  ice_cream:"Tiệm kem",
  toilets:"Nhà vệ sinh",
  charging_station:"Trạm sạc",
  motorcycle_parking:"Bãi đỗ xe máy",
  fountain:"Đài phun nước",
  drinking_water:"Điểm nước uống",
  language_school:"Trung tâm ngoại ngữ",
  events_venue:"Địa điểm sự kiện",
  exhibition_centre:"Trung tâm triển lãm",
  conference_centre:"Trung tâm hội nghị",
  car_wash:"Rửa xe",
  bicycle_parking:"Bãi đỗ xe đạp",
  travel_agency:"Dịch vụ lữ hành",
  laundry:"Giặt là",
  computer:"Máy tính",
  jewelry:"Trang sức",
  toys:"Đồ chơi",
  cosmetics:"Mỹ phẩm",
  gift:"Quà tặng",
  motorcycle:"Xe máy",
  motorcycle_repair:"Sửa xe máy",
  copyshop:"In, sao chụp",
  tyres:"Lốp xe",
  confectionery:"Bánh kẹo",
  kiosk:"Ki-ốt",
  houseware:"Đồ gia dụng",
  baby_goods:"Đồ dùng trẻ em",
  bicycle:"Xe đạp",
  shoes:"Giày dép",
  dairy:"Sản phẩm sữa",
  beverages:"Đồ uống",
  grocery:"Thực phẩm, tạp hóa",
  general:"Cửa hàng tổng hợp",
  appliance:"Thiết bị gia dụng",
  coffee:"Cửa hàng cà phê",
  gallery:"Phòng trưng bày",
  picnic_site:"Điểm dã ngoại",
  pitch:"Sân thể thao",
  sports_hall:"Nhà thi đấu",
  golf_course:"Sân golf",
  fitness_station:"Điểm tập thể dục",
  monument:"Tượng đài",
  memorial:"Công trình tưởng niệm",
  // Bổ sung OSM Overpass 18/12 (hp-osm-20261218-1218): nhóm tiện ích mới.
  arts_centre:"Trung tâm văn hóa nghệ thuật",
  car_parts:"Phụ tùng ô tô",
  butcher:"Hàng thịt",
  tailor:"May đo",
  fabric:"Vải, sợi",
  gas:"Gas, khí đốt",
  agrarian:"Vật tư nông nghiệp",
  pawnbroker:"Cầm đồ",
  lottery:"Xổ số",
  photo:"Ảnh, in ảnh",
  funeral:"Dịch vụ tang lễ",
  wholesale:"Bán buôn",
  other_shop:"Cửa hàng khác",
  resort:"Khu nghỉ dưỡng",
  theme_park:"Khu vui chơi",
  zoo:"Vườn thú",
  water_park:"Công viên nước",
  swimming_pool:"Bể bơi",
  healthcare:"Cơ sở y tế khác",
  // Loại điểm cơ sở doanh nghiệp (lớp Doanh nghiệp, không hiện trong bộ lọc tiện ích).
  business_office:"Văn phòng doanh nghiệp",
  business_workspace:"Cơ sở làm việc",
  insurance_office:"Văn phòng bảo hiểm",
  estate_agent:"Môi giới bất động sản",
  logistics:"Kho vận, logistics",
  professional_service:"Dịch vụ chuyên môn",
  it_office:"Công nghệ thông tin",
  telecom_office:"Viễn thông",
  finance_office:"Tài chính",
  construction_company:"Xây dựng",
  craft_workshop:"Cơ sở thủ công, sửa chữa",
  industrial_works:"Nhà máy, xưởng sản xuất",
  industrial_site:"Cơ sở công nghiệp",
  industrial_zone:"Khu, cụm công nghiệp",
  port_shipyard:"Cảng, nhà máy đóng tàu",
  // Bổ sung khi lấy toàn bộ địa điểm mở 19/12 (hp-full-20261219).
  karaoke:"Karaoke",airport:"Sân bay"};
// Filter headings. Every group belongs to exactly one theme (tests/minor.test.mjs).
export const themes = {
  'Ăn uống':['restaurant','cafe','coffee','fast_food','food_court','bakery','ice_cream','confectionery','bar','pub','beverages'],
  'Chợ, siêu thị, thực phẩm':['marketplace','supermarket','convenience','department_store','mall','grocery','variety_store','general','kiosk','food_and_beverage_store','seafood','greengrocer','butcher','dairy','wholesale'],
  'Y tế':['hospital','clinic','dentist','pharmacy','healthcare','optician'],
  'Giáo dục':['kindergarten','school','college','university','language_school','library'],
  'Hành chính, tài chính, bưu điện':['townhall','government_office','community_centre','post_office','bank','atm','pawnbroker','lottery'],
  'Giao thông':['bus_stop','bus_station','transit_stop','transit_platform','rail_station','ferry_terminal','pier','airport','parking','motorcycle_parking','bicycle_parking','fuel','charging_station'],
  'Xe và sửa chữa':['car','car_repair','car_parts','car_wash','tyres','motorcycle','motorcycle_repair','bicycle'],
  'Lưu trú, du lịch':['hotel','motel','hostel','guest_house','resort','travel_agency','information','attraction','viewpoint','picnic_site'],
  'Văn hóa, tín ngưỡng':['buddhist_place_of_worship','place_of_worship','historic_site','museum','monument','memorial','arts_centre','theatre','gallery','events_venue','exhibition_centre','conference_centre'],
  'Thể thao, giải trí':['sports_centre','stadium','fitness_centre','pitch','sports_hall','golf_course','fitness_station','track','swimming_pool','playground','park','garden','theme_park','water_park','zoo','cinema','karaoke'],
  'Mua sắm':['clothes','shoes','jewelry','cosmetics','gift','toys','baby_goods','books','sports','florist','furniture','houseware','hardware','appliance','electronics','mobile_phone','computer','fabric','arts_crafts_and_hobby_store','gas','agrarian','shopping','other_shop'],
  'Dịch vụ đời sống':['hairdresser','beauty','laundry','tailor','photo','copyshop','pet','funeral','toilets','drinking_water','fountain'],
  'Doanh nghiệp, sản xuất':['manufacturer','business_office','business_workspace','insurance_office','estate_agent','logistics','professional_service','it_office','telecom_office','finance_office','construction_company','craft_workshop','industrial_works','industrial_site','industrial_zone','port_shipyard']};
export const ramp = ['#DEEBF7','#C6DBEF','#9ECAE1','#4292C6','#084594'];
export const thresholds = {population:[27227,32925,37792,47168],density_km2:[1077.44,1265.89,1425.84,1884.04]};
export const fmt = n => Number.isFinite(n) ? n.toLocaleString('vi-VN',{maximumFractionDigits:2}) : 'Chưa có dữ liệu';
export const fold = text => String(text ?? '').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/đ/g,'d').trim().replace(/\s+/g,' ');
const collator = new Intl.Collator('vi');
export const byName = (a,b) => collator.compare(a.properties.name || '￿',b.properties.name || '￿');
export function search(wards, text) {
  const query = fold(text);
  const rank = value => value === query ? 0 : value.startsWith(query) ? 1 : value.includes(query) ? 2 : 3;
  return wards.map(f=>{
    const name = fold(f.properties.name);
    return {f,score: Math.min(rank(name),rank(name.replace(/^(xa|phuong|dac khu) /,'')),rank(f.properties.ward_code))};
  }).filter(r=>r.score<3).sort((a,b)=>a.score-b.score || byName(a.f,b.f)).map(r=>r.f);
}
export function density(p) {
  return Number.isFinite(p?.population) && Number.isFinite(p.area_km2) && p.area_km2>0
    ? Math.round(p.population/p.area_km2*100)/100 : null;
}
export function points(data,id,filters,wardCode) {
  const base = data[id]?.features;
  if (!base) return null;
  const within = wardCode ? base.filter(f=>f.properties.ward_code===wardCode) : base;
  const matches = within.filter(f=> id==='poi'
    ? !filters.poi || f.properties.category===filters.poi
    : fold(f.properties.name).includes(fold(filters.companies)));
  return {matches, total:within.length,coverage:data[id].coverage};
}
export function countLabel(result) {
  if (!result) return 'Chưa có dữ liệu';
  if(result.coverage==='osm_overture'){
    if(!result.total)return '0 điểm trong bản trích OSM · Chưa có mẫu Overture';
    const n=result.matches.filter(f=>f.properties.review_only).length;
    return result.matches.length?fmt(result.matches.length)+' / '+fmt(result.total)+' điểm · '+fmt(result.matches.length-n)+' OSM · '+fmt(n)+' cần rà soát':'0 điểm khớp bộ lọc';
  }
  if (result.coverage==='osm_extract') {
    if(!result.total)return '0 điểm trong bản trích OSM';
    return !result.matches.length?'0 điểm khớp bộ lọc trong bản trích OSM':
      fmt(result.matches.length)+' / '+fmt(result.total)+' điểm OSM';
  }
  if (!result.total) return 'Chưa khảo sát';
  return result.matches.length===0 ? '0 điểm khớp bộ lọc trong mẫu'
    : fmt(result.matches.length)+' / '+fmt(result.total)+' điểm trong mẫu';
}
export function verification(p) {
  if(p.unnamed)return 'OSM chỉ ghi loại tiện ích, chưa có tên. Vị trí gần đúng, chưa xác minh thực địa.';
  if(p.review_only&&!p.verification)return (p.provider==='AllThePlaces'?'Điểm do đơn vị vận hành công bố, lấy qua AllThePlaces.':'Mẫu Overture cần rà soát.')+' Chưa xác minh thực địa hoặc tình trạng hoạt động.';
  if(p.position_note)return p.position_note;
  if (p.verification==='address_corroborated') return 'Địa chỉ đã đối chiếu · tọa độ đại diện';
  if (p.verification==='verified') return 'Tọa độ đã xác minh';
  return p.coordinate_method==='osm_polygon_point_on_surface' ? 'Vị trí xấp xỉ · điểm đại diện trong khuôn viên' :
    'Vị trí xấp xỉ · điểm OSM chưa xác minh thực địa';
}

const digest = value => typeof value==='string' && /^[a-f0-9]{64}$/.test(value);
const validCount = n => Number.isSafeInteger(n) && n>=0;
function validateWard(code,entry) {
  if(!/^\d{5}$/.test(code) || !validCount(entry?.count) || !Array.isArray(entry.shards) ||
      (!!entry.count!==!!entry.shards.length))throw Error('roads');
  entry.shards.forEach((shard,i)=>{
    if(shard.file!==code+'-roads-'+i+'.geojson' || !digest(shard.sha256) ||
        !Number.isSafeInteger(shard.bytes) || shard.bytes<=0)throw Error('roads');
  });
}
export function normalize(m) {
  const local = m.version===2 && m.profile==='hp-local-2';
  if ((!local && m.version!==1) || m.province_code!=='31' || m.crs!=='OGC:CRS84' || !m.layers ||
    m.admin_effective_date!=='2025-07-01' ||
    !(local?/^\d{4}-\d{2}-\d{2}$/.test(m.osm_snapshot_date):m.osm_snapshot_date==='2026-12-18') ||
    Object.keys(m.layers).length!==6) throw Error('manifest');
  const {businesses,...rest} = m.layers;
  const layers = {...rest,companies:businesses};
  for (const id of ids) {
    const spec = layers[id];
    if(!validCount(spec?.count) || !Array.isArray(spec.source_ids))throw Error(id);
    if(local && id==='roads' && spec.coverage==='osm_extract'){
      if(spec.file!=='wards' || Object.keys(spec.by_ward||{}).length!==114)throw Error(id);
      for(const [code,entry] of Object.entries(spec.by_ward))validateWard(code,entry);
    }else if (spec.file!==(id==='companies'?'businesses':id)+'.geojson' ||
        !digest(spec.sha256)) throw Error(id);
    if(id==='roads'||id==='poi')layers[id]={...spec,date:m.osm_snapshot_date};
  }
  const linked = m.revision?.sites?.linked_poi;
  if (validCount(linked) && linked<=layers.companies.count && linked<=layers.poi.count) {
    layers.companies={...layers.companies,linkedPoi:linked};
  }
  return layers;
}
export async function request(path,signal) {
  const timeout=AbortSignal.timeout(12000);
  const r = await fetch(path,{signal:signal?AbortSignal.any([signal,timeout]):timeout,redirect:'error'});
  if (!r.ok) throw Error('HTTP '+r.status);
  return r;
}
// Large layers stop only when the connection stalls, so a slow but working network can finish.
export async function download(path,signal,idle=20000) {
  const stall=new AbortController();let timer;
  const alive=()=>{clearTimeout(timer);timer=setTimeout(()=>stall.abort(new DOMException('stalled','TimeoutError')),idle);};
  alive();
  try {
    const r=await fetch(path,{signal:signal?AbortSignal.any([signal,stall.signal]):stall.signal,redirect:'error'});
    if(!r.ok)throw Error('HTTP '+r.status);
    if(!r.body?.getReader)return new Uint8Array(await r.arrayBuffer());
    const parts=[],reader=r.body.getReader();let size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      alive();parts.push(value);size+=value.byteLength;
    }
    const bytes=new Uint8Array(size);let at=0;
    for(const p of parts){bytes.set(p,at);at+=p.byteLength;}
    return bytes;
  } finally {clearTimeout(timer);}
}
async function readCollection(spec,signal) {
  const bytes = await download('./data/'+spec.file,signal);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if (Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==spec.sha256) throw Error('checksum');
  if(spec.bytes!==undefined && spec.bytes!==bytes.byteLength)throw Error('bytes');
  const fc = JSON.parse(new TextDecoder().decode(bytes));
  if (fc.type!=='FeatureCollection' || !Array.isArray(fc.features))throw Error('collection');
  return fc;
}
// City-wide main-road overview (optional companion of a ward-sharded release).
export async function loadRoadOverview(revision,signal) {
  const o=await (await request('./data/roads-overview.json',signal)).json();
  if(o.profile!=='hp-roads-overview-1'||o.file!=='roads-main.geojson'||!digest(o.sha256)||!validCount(o.count)||
     !Number.isSafeInteger(o.bytes)||(revision&&o.parent?.revision!==revision))throw Error('overview');
  const fc=await readCollection(o,signal);
  if(fc.features.length!==o.count||fc.features.some(f=>f.type!=='Feature'||
     !['LineString','MultiLineString'].includes(f.geometry?.type)||!/^\d{5}$/.test(f.properties?.ward_code)))throw Error('overview');
  return {...fc,overview:o};
}
export async function loadLayer(id,spec,code,signal) {
  const regional=id==='roads' && spec.file==='wards';
  const entry=regional?spec.by_ward[code]:spec;
  const fc={type:'FeatureCollection',features:[],coverage:spec.coverage};
  if(regional){
    validateWard(code,entry);
    // Do not publish a partial road layer if any part is missing.
    for(const shard of entry.shards){
      const part=await readCollection(shard,signal);
      for(const feature of part.features)fc.features.push(feature);
    }
  }else {
    fc.features=(await readCollection(spec,signal)).features;
    if((id==='poi'&&spec.coverage==='osm_overture')||(id==='companies'&&spec.review)){
      const isPOI=id==='poi';
      const sidecar=isPOI?'overture.geojson':'sites-cdla.geojson';
      if(spec.review?.file!==sidecar||!digest(spec.review.sha256)||fc.features.length!==(isPOI?spec.osm_count:spec.core_count))throw Error('review');
      const extra=await readCollection(spec.review,signal);
      if(extra.features.length!==spec.review.count||extra.features.some(f=>!f.properties?.review_only||!['CDLA-Permissive-2.0','CC0-1.0'].includes(f.properties.source_license)))throw Error('review');
      fc.features.push(...extra.features);
    }
  }
  if (fc.features.length!==entry.count || new Set(fc.features.map(f=>f.id)).size!==entry.count)throw Error('schema');
  for (const f of fc.features) {
    if (!f.geometry || !f.properties || f.type!=='Feature') throw Error('feature');
    if(regional && (f.properties.ward_code!==code || !/^way\/\d+$/.test(f.id) ||
        !['LineString','MultiLineString'].includes(f.geometry.type)))throw Error('road');
    if (id==='population') f.properties.density_km2=density(f.properties);
    if (pointIds.includes(id) && (f.geometry.type!=='Point' || !f.properties.source ||
        !(f.properties.osm_url || (id==='poi'&&spec.review&&f.properties.review_only&&f.properties.source_url) || (id==='companies' && f.properties.coordinate_source_url)))) throw Error('source');
  }
  return fc;
}

// Rendering-only linework. Never mutate the source polygons used by fill, hit tests
// or statistics. Match whole edges by exact endpoint coordinates, regardless of order.
const cityLineCache = new WeakMap(), wardLineCache = new WeakMap();
const boundaryRings = ({geometry:g}) => (g.type==='Polygon'?[g.coordinates]:g.coordinates).flat();
const lineFeature = (kind,coordinates) => ({type:'Feature',properties:{kind},
  geometry:{type:'MultiLineString',coordinates}});
const featureCollection = features => ({type:'FeatureCollection',features});
const vertexKey = p => p.slice(0,2).join(',');
function mergeEdges(edges) {
  const adjacency=new Map(), unused=new Set(edges);
  for(const e of edges)for(const key of [e.a,e.b]){
    if(!adjacency.has(key))adjacency.set(key,[]);
    adjacency.get(key).push(e);
  }
  function walk(start,first){
    let key=start, edge=first;
    const line=[edge.a===key?edge.p:edge.q];
    while(edge&&unused.delete(edge)){
      const forward=edge.a===key;
      line.push(forward?edge.q:edge.p);
      key=forward?edge.b:edge.a;
      const next=adjacency.get(key);
      edge=next.length===2?next.find(e=>unused.has(e)):null;
    }
    return line;
  }
  const lines=[];
  // Join consecutive edges only through non-branching exact vertices.
  for(const [key,incident] of adjacency)if(incident.length!==2)
    for(const e of incident)if(unused.has(e))lines.push(walk(key,e));
  while(unused.size){const e=unused.values().next().value;lines.push(walk(e.a,e));}
  return lines;
}
function wardLinework(fc){
  if(wardLineCache.has(fc))return wardLineCache.get(fc);
  const unique=new Map();
  fc.features.forEach((f,owner)=>{
    for(const ring of boundaryRings(f))for(let i=1;i<ring.length;i++){
      const p=ring[i-1],q=ring[i],a=vertexKey(p),b=vertexKey(q);
      if(a===b)continue;
      const key=a<b?a+'|'+b:b+'|'+a;
      let edge=unique.get(key);
      if(!edge){edge={a,b,p,q,owners:new Set()};unique.set(key,edge);}
      edge.owners.add(owner);
    }
  });
  const shared=[],exterior=[];
  for(const edge of unique.values())(edge.owners.size>1?shared:exterior).push(edge);
  const result=featureCollection([lineFeature('shared',mergeEdges(shared)),lineFeature('exterior',mergeEdges(exterior))]
    .filter(f=>f.geometry.coordinates.length));
  wardLineCache.set(fc,result);
  return result;
}
export const administrativeInk=Object.freeze({
  city:Object.freeze({color:'#173D5D',width:2.4}),
  ward:Object.freeze({color:'#64748B',width:1})
});
// The city outline is drawn from the wards' own outer edges once wards are loaded: province.geojson
// and wards.geojson are not one consistent boundary set (offsets up to ~1.4 km on the coast, Cát Hải
// islands outside the city ring), so mixing them produced double lines and lines across wards.
// province.geojson is only the fallback while wards are unavailable.
const cityFromWards=new WeakMap();
export function administrativeStrokes(layers,visible){
  let city,wards;
  if(layers.wards){
    wards=wardLinework(layers.wards);
    city=cityFromWards.get(wards);
    if(!city){
      const outer=wards.features.find(f=>f.properties.kind==='exterior');
      city=featureCollection([lineFeature('city',outer?outer.geometry.coordinates:[])]);
      cityFromWards.set(wards,city);
    }
  }
  else if(layers.province){
    city=cityLineCache.get(layers.province);
    if(!city){
      city=featureCollection([lineFeature('city',layers.province.features.flatMap(boundaryRings))]);
      cityLineCache.set(layers.province,city);
    }
  }
  const showCity=!!(visible.province&&city?.features[0].geometry.coordinates.length);
  const showShared=!!(visible.wards&&wards);
  // If city geometry is delayed or unavailable, do not accidentally hide ward exteriors.
  return {city,wards,showCity,showShared,showExterior:showShared&&!showCity};
}
