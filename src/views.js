import {names, ids, groups, fmt, ramp, thresholds, points, countLabel, verification, byName} from './domain.js';
import {icon} from './icons.js';
import {basemaps} from './wemap.js';

const esc = s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function link(url,title){
  if(typeof url!=='string')return '';
  let source;
  try{source=new URL(url);}catch{return '';}
  if(source.protocol!=='https:'||source.username||source.password||source.port||
    !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(source.hostname))return '';
  return `<a target="_blank" rel="noopener noreferrer" href="${esc(source.href)}">${esc(title||source.hostname)} ↗</a>`;
}
function date(s,id){
  return esc((s.spec?.[id]?.date || '2026-12-18').split('-').reverse().join('/'));
}
const close = `<button data-act="close" class="close" aria-label="Đóng">${icon('x')}</button>`;
const collapse='<button data-act="collapse" aria-expanded="true" aria-label="Thu gọn">'+icon('right')+'</button>';
const titleBar = (title,extra='')=>`<div class="bar"><h2>${title}</h2>${extra}${collapse}${close}</div>`;
function notice(status,stage,keyIssue) {
  if(status==='ready')return '';
  if(status==='ready-local')return '<span>WeMap SDK · Nền trơn · '+(keyIssue==='config-error'?'Không đọc được cấu hình WeMap':'Chưa cấu hình khóa WeMap')+'</span>';
  const message={
    checking:'Đang kiểm tra cấu hình WeMap · Xem trước GeoJSON',
    loading:stage==='retry'?'Đang kết nối lại WeMap · Xem trước GeoJSON':'Đang kết nối WeMap · Xem trước GeoJSON',
    missing:'GeoJSON · Chưa cấu hình WeMap',
    'config-error':'GeoJSON · Không đọc được cấu hình WeMap',
    'cdn-error':'GeoJSON · Không tải được WeMap SDK',
    'tile-error':'GeoJSON · Không tải được ô bản đồ WeMap',
    denied:'GeoJSON · WeMap từ chối truy cập (401/403)',
    'style-error':'GeoJSON · Không tải được style WeMap',
    webgl:'GeoJSON · WebGL không khả dụng',
    error:'GeoJSON · Không kết nối được WeMap'
  }[status]||'GeoJSON · Xem trước dữ liệu';
  return '<span>'+message+'</span>';
}
const meta = (s,id)=>{
  const n = fmt(s.spec?.[id]?.count);
  if(s.spec?.[id]?.coverage==='osm_overture')return n+' điểm · OSM và Overture';
  if(s.spec?.[id]?.coverage==='osm_extract')return n+(id==='roads'?' đoạn':' điểm')+' · OSM '+date(s,id);
  return {province:'Hải Phòng · 01/07/2025', wards:n+' đơn vị · 2025',roads:n+' đoạn · Thí điểm',poi:n+' điểm · Thí điểm',
    population:n+' đơn vị · Mốc 2025',companies:n+' điểm · Mẫu'}[id];
};
function roadButton(s) {
  if (s.spec?.roads.file==='wards'){
    const city=s.data.roadsMain?'<small>'+fmt(s.data.roadsMain.features.length)+' đoạn đường chính toàn thành phố.</small>':
      s.overviewError?'<small>Không tải được đường chính toàn thành phố.</small>':'';
    if(!s.ward)return city+'<small>Chọn xã, phường hoặc đặc khu để xem đường nhánh, ngõ và ngách.</small>';
    if(s.pending.roads)return '<small role="status">Đang tải đường trong khu vực…</small>';
    if(s.errors.roads)return '<button data-act="retry" data-id="roads">Thử tải lại đường</button>';
    if(!s.data.roads?.features.length)return '<small>0 đoạn đường trong bản trích OSM tại đây.</small>';
    return `<button data-act="roads">${fmt(s.data.roads.features.length)} đoạn · ${esc(s.ward.properties.name)} ${icon('right')}</button>`;
  }
  return `<button data-act="roads">Xem đoạn đường và ngõ ${icon('right')}</button>`;
}
function filter(s,id) {
  if (id==='roads')return roadButton(s);
  if (id==='population') return `<select id="metric" aria-label="Chỉ tiêu dân số"><option value="population">Tổng dân số</option><option value="density_km2" ${s.metric==='density_km2'?'selected':''}>Mật độ dân số</option></select>
    <div class="scale"><small>${s.metric==='population'?'Người':'Người/km²'} · 2025</small><div>${ramp.map(c=>`<i style="background:${c}"></i>`).join('')}</div>
    <small>Dưới ${fmt(thresholds[s.metric][0])}<span>Từ ${fmt(thresholds[s.metric][3])}</span></small></div>`;
  if (!['poi','companies'].includes(id)) return '';
  const field = id==='poi' ?
    `<select aria-label="Nhóm tiện ích" id="poi-filter"><option value="">Tất cả nhóm tiện ích</option>${Object.entries(groups).filter(([k])=>!s.spec.poi.categories||s.spec.poi.categories[k]).map(([key,name])=>`<option value="${key}" ${s.filters.poi===key?'selected':''}>${name}</option>`).join('')}</select>` :
    `<input aria-label="Tên doanh nghiệp" type="search" id="companies-filter" placeholder="Lọc theo tên doanh nghiệp" value="${esc(s.filters.companies)}">`;
  const label = countLabel(points(s.data,id,s.filters,s.ward?.id));
  return `${field}<small>${esc(s.ward?.properties.name || (s.spec[id].coverage==='osm_extract'?'Bản trích':'Toàn mẫu'))} · ${label}</small>
    <div class="inline"><button data-act="list" data-id="${id}">Xem danh sách ${icon('right')}</button>${s.filters[id]?`<button data-act="reset" data-id="${id}">Xóa bộ lọc</button>`:''}</div>`;
}
// Base style choice. Usable only on a WeMap style fetched with a key; otherwise shown disabled with the reason.
function basemapPicker(s) {
  const b=s.basemap||{id:'osm-bright',state:'unavailable',failed:new Set()};
  const live=s.status==='ready'&&!['unavailable'].includes(b.state);
  const busy=b.state==='switching';
  const reason=s.status==='ready-local'?'Chưa cấu hình khóa WeMap: đang dùng nền trơn, chưa đổi được nền.':
    s.status==='ready'?'Phiên này dùng nền WeMap mặc định, không đổi được nền.':
    'Đang dùng bản xem trước GeoJSON, chưa có nền WeMap.';
  const name=id=>basemaps.find(x=>x.id===id)?.name||id;
  const note=!live?reason:busy?'Đang đổi sang nền '+name(b.pending)+'…':
    b.state==='denied'?'WeMap từ chối nền '+name(b.lastFailed)+' (401/403). Giữ nền '+name(b.id)+'.':
    b.state==='error'&&b.lastFailed?'Không tải được nền '+name(b.lastFailed)+'. Giữ nền '+name(b.id)+'.':'';
  const options=basemaps.map(x=>{
    // Busy radios stay focusable (aria-disabled) so keyboard focus survives the re-render.
    const off=!live||b.failed?.has(x.id);
    // Nothing is checked while no WeMap style is drawn: the choice would not be true.
    const checked=live&&x.id===(busy?b.pending:b.id);
    return `<label class="basemap${off?' off':''}"><input type="radio" name="basemap" id="basemap-${x.id}" value="${x.id}" ${checked?'checked':''} ${off?'disabled':''} ${busy&&!off?'aria-disabled="true"':''}><span>${esc(x.name)}${b.failed?.has(x.id)?'<small>Không khả dụng</small>':''}</span></label>`;
  }).join('');
  return `<fieldset class="basemaps" ${busy?'aria-busy="true"':''} aria-describedby="basemap-note"><legend>Bản đồ nền WeMap</legend><div class="choices">${options}</div><small id="basemap-note" role="status">${esc(note)}</small></fieldset>`;
}
function layerPanel(s) {
  const count=ids.filter(id=>s.visible[id]).length;
  const label={province:'Hành chính',roads:'Giao thông & dịch vụ',population:'Dân cư & kinh tế'};
  return titleBar('Lớp dữ liệu',`<span class="counter">${count} / 6</span>`)+ids.map(id=>{
    const enabled=!!s.visible[id], failed=s.errors[id];
    return `${label[id]?`<h3 class="group">${label[id]}</h3>`:''}<div class="layer">
      <button role="switch" data-act="switch" aria-label="${names[id]}" aria-checked="${enabled}" data-id="${id}" ${!s.spec?'disabled':''}>
      <span class="sym ${id}">${icon(id)}</span><span>${names[id]}<small>${s.pending[id]?'Đang tải…':meta(s,id)}</small></span>
      <span class="switch"></span></button>
      ${failed?`<div class="error">${failed==='map'?'Không vẽ được lớp':'Không tải được lớp'} ${names[id]} <button class="retry" data-act="retry" data-id="${id}">Thử lại</button></div>`:''}
      ${enabled && !failed && (s.data[id] || s.spec?.[id]?.file==='wards')?filter(s,id):''}</div>${id==='wards'?'<p class="boundary-note">Tắt một lớp ranh để xem riêng. Bật cả hai: viền thành phố và ranh chung cấp xã. Nền WeMap có thể có ranh riêng.</p>':''}`;
  }).join('')+basemapPicker(s)+`<section class="jumps"><h3>Đến đặc khu</h3>${['11914','11948'].map((code,i)=>`<button data-act="ward" data-id="${code}" class="outline">${icon('poi')}${i?'Bạch Long Vĩ':'Cát Hải'}</button>`).join('')}</section>
    <details class="sideLegend" ${s.showKey?'open':''}><summary>Chú giải</summary>${legend(s)}</details>`;
}
function legend(s) {
  const line=(key,label)=>`<div class="key"><i class="${key}"></i>${label}</div>`;
  const isPop=s.metric==='population', breaks=thresholds[s.metric].map(fmt);
  return ids.filter(id=>s.visible[id] && s.data[id] && !s.errors[id]).map(id=>{
    if(id==='population')return `<h3>${isPop?'Người':'Người/km²'} · 2025</h3>`+ramp.map((color,i)=>
      `<div class="key"><i style="background:${color}"></i>${i===0?'Dưới '+breaks[0]:i===4?'Từ '+breaks[3]:breaks[i-1]+' đến < '+breaks[i]}</div>`).join('')+line('unknown','Chưa có dữ liệu');
    if(id==='roads')return line('roads','Đường chính')+line('minor','Đường nhánh')+line('alley','Ngõ, ngách, lối đi (hiện khi phóng to)')+(s.status==='ready'?'<small>Đường nền WeMap vẫn có thể hiện khi tắt lớp.</small>':'');
    return line(id,names[id]);
  }).join('') || '<small>Chưa có lớp hiển thị.</small>';
}
const unit=(v,label,empty='Chưa có dữ liệu')=>Number.isFinite(v)?fmt(v)+' '+label:empty;
const row=(a,b)=>`<div class="fact"><dt>${a}</dt><dd>${b}</dd></div>`;
const pointName=f=>esc(f.properties.name || (groups[f.properties.category]?groups[f.properties.category]+' · Chưa có tên':'Chưa có tên'));
const pointType=f=>f.properties.verification?'companies':'poi';
const siteLabels={bank_outlet:'Điểm ngân hàng',retail_outlet:'Điểm bán lẻ',shopping_centre:'Trung tâm thương mại',
 food_service_outlet:'Điểm ăn uống',branded_hotel:'Khách sạn',private_hospital_site:'Cơ sở y tế',fuel_outlet:'Cửa hàng nhiên liệu',
 vehicle_showroom:'Điểm bán xe',postal_outlet:'Bưu cục',commercial_site:'Cơ sở thương mại',industrial_site:'Cơ sở sản xuất',
 business_office:'Văn phòng',named_business_building:'Cơ sở kinh doanh',physical_retail_outlet:'Điểm bán lẻ',logistics_site:'Cơ sở logistics'};
const evidence=p=>p.expansion_site?
  (siteLabels[p.site_kind||p.site_type]||'Cơ sở kinh doanh')+(p.review_only?' · Overture · Cần rà soát':' · Ghi nhận trên OSM'):({
  industrial_campus:'Khu nhà xưởng · Overture · Chưa xác minh hoạt động',
  private_clinic:'Phòng khám · OSM · Đã đối chiếu địa chỉ',
  shopping_center_campus:'Trung tâm thương mại · OSM · Điểm đại diện',
  logistics_and_roadside_service_campus:'Trạm dịch vụ · OSM · Điểm đại diện',
  logistics_cfs_warehouse:'Kho CFS · OSM · Điểm đại diện',
  factory:p.evidence_level==='historical'?'Nhà máy · Hồ sơ lịch sử':'Nhà máy · Đối chiếu vị trí',
  bank_branch:'Phòng giao dịch · Điểm tòa nhà',
  fuel_outlet:'Cửa hàng xăng dầu · Đã đối chiếu',
  retail_outlet:'Cửa hàng · Đối chiếu nhà vận hành'
})[p.site_type] || (p.review_only?'Overture · Cần rà soát':({
  mapped:'Cơ sở trên OSM',corroborated:'OSM · Đã đối chiếu hồ sơ',historical:'Hồ sơ hoạt động trước đây'
})[p.evidence_level] || (p.verification?(p.address_source_url?'Cơ sở · Có nguồn địa chỉ':'Cơ sở mẫu'):'OSM'));
function pointRow(f,s) {
  const id=pointType(f), p=f.properties;
  return `<button class="result" data-act="point" data-kind="${id}" data-id="${esc(f.id)}"><span class="sym ${id}">${icon(id)}</span><span>${pointName(f)}<small>${esc(id==='companies'||p.review_only?evidence(p):groups[p.category]||names[id])} · ${esc(s.wards.get(p.ward_code)?.properties.name || p.ward_code)}</small></span>${icon('right')}</button>`;
}
function pager(act,first,total) {
  if(total<=25)return '';
  return `<div class="pager"><button data-act="${act}" data-id="-1" aria-label="Trang trước" ${first?'':'disabled'}>${icon('prev')}</button>
    ${first+1}–${Math.min(total,first+25)} / ${fmt(total)}
    <button data-act="${act}" data-id="1" aria-label="Trang sau" ${first+25>=total?'disabled':''}>${icon('right')}</button></div>`;
}
// Vietnamese labels for OSM highway classes; the raw tag stays visible for traceability.
const roadClass={motorway:'Cao tốc',motorway_link:'Nhánh nối cao tốc',trunk:'Quốc lộ, trục chính',trunk_link:'Nhánh nối trục chính',
  primary:'Đường cấp 1',primary_link:'Nhánh nối cấp 1',secondary:'Đường cấp 2',secondary_link:'Nhánh nối cấp 2',
  tertiary:'Đường cấp 3',tertiary_link:'Nhánh nối cấp 3',unclassified:'Đường chưa phân cấp',residential:'Đường khu dân cư',
  living_street:'Phố đi bộ chung',service:'Đường nội bộ, dịch vụ',pedestrian:'Phố đi bộ',footway:'Lối đi bộ',path:'Lối mòn',
  steps:'Bậc thang',track:'Đường đất',cycleway:'Đường xe đạp'};
function roadList(s) {
  const kind=s.roadKind || '', regional=s.spec?.roads.file==='wards';
  const rows=(s.data.roads?.features || []).filter(({properties:p})=>{
    if(kind==='alley')return p.is_tagged_alley;
    if(kind==='alleyName')return p.is_named_alley;
    if(kind==='allAlleys')return p.is_alley;
    return kind!=='named'||p.name;
  });
  const first=(s.roadPage||0)*25;
  return titleBar('Đường, ngõ và ngách')+
    `<p>${regional?esc(s.ward.properties.name):'Toàn mẫu'} · ${fmt(rows.length)} đoạn đường từ OSM ngày ${date(s,'roads')}. Một tuyến có thể gồm nhiều đoạn.</p>
    <select id="road-kind" aria-label="Lọc đoạn đường">
      <option value="">Tất cả đoạn đường</option>
      ${regional?`<option value="allAlleys" ${kind==='allAlleys'?'selected':''}>Ngõ theo tên hoặc nhãn</option>
      <option value="alleyName" ${kind==='alleyName'?'selected':''}>Có tên ngõ, ngách hoặc hẻm</option>`:''}
      <option value="alley" ${kind==='alley'?'selected':''}>OSM ghi nhãn ngõ</option>
      <option value="named" ${kind==='named'?'selected':''}>Có tên đường</option>
    </select>`+pager('more-roads',first,rows.length)+
    rows.slice(first,first+25).map(({properties:p,id})=>`<div class="source">${esc(p.name || 'Chưa có tên trong nguồn')}
      <small>${p.is_tagged_alley?'Ngõ (OSM ghi nhãn ngõ)':p.is_named_alley?'Ngõ theo tên':esc(roadClass[p.highway]||'Loại khác')} · OSM ${esc(p.highway)} · ${link(p.osm_url,'Xem trên OSM')}</small></div>`).join('');
}
function pointList(s){
  const result=points(s.data,s.list,s.filters,s.ward?.id);
  const items=s.coincident || result?.matches || [];
  const first=(s.pointPage||0)*25;
  const label=s.coincident?fmt(items.length)+' điểm':countLabel(result);
  return titleBar(s.coincident?'Nhóm điểm trên bản đồ':names[s.list])+
    `<p>${esc(s.ward?.properties.name || 'Toàn bộ dữ liệu')} · ${label}</p>`+
    pager('more-points',first,items.length)+
    [...items].sort(byName).slice(first,first+25).map(f=>pointRow(f,s)).join('')+
    (s.filters[s.list]?`<button data-act="reset" data-id="${s.list}">Xóa bộ lọc</button>`:'');
}
function detail(s) {
  const end='<button class="outline" data-act="sources">'+icon('database')+'Nguồn dữ liệu</button>';
  if (s.panel==='list') {
    if(s.list==='roads'&&!s.coincident)return roadList(s);
    return pointList(s);
  }
  if (s.point) {
    const p=s.point.properties, id=pointType(s.point);
    return titleBar(names[id])+(s.returnList?`<button data-act="list" data-id="${id}">${icon('prev')} Về danh sách</button>`:'')+`<h2>${pointName(s.point)}</h2><p class="tag">${esc(evidence(p))}</p>
      <p class="warn">${esc(verification(p))}</p>
      <dl>${row('Nhóm',esc(groups[p.category]||names[id]))}${row('Địa chỉ',esc(p.address || 'Chưa có dữ liệu'))}
      ${row('Khu vực',esc(s.wards.get(p.ward_code)?.properties.name || p.ward_code))}
      ${row('Kinh độ, vĩ độ',s.point.geometry.coordinates.map(n=>n.toFixed(6)).join(', '))}
      ${row('Nguồn tọa độ',p.review_only?link(p.coordinate_source_url||p.source_url,'Overture Places'):p.coordinate_source_url?link(p.coordinate_source_url):link(p.osm_url,'OpenStreetMap'))}
      ${p.review_only?row('Ghi công',esc(p.provider)+' · CDLA-Permissive-2.0')+row('Bản dữ liệu',esc(p.dataset_release))+row('ID Overture',esc(p.existing_poi_id||p.overture_id||s.point.id)):p.osm_url?row('Ghi công','© OpenStreetMap contributors · ODbL 1.0'):''}
      ${p.operation_evidence_url?row('Hồ sơ hoạt động',link(p.operation_evidence_url,String(p.operation_evidence_year||'Chưa rõ năm'))):''}
      ${p.second_reference_url?row('Đối chiếu',link(p.second_reference_url,'HEZA 2026')):''}
      ${p.operator_reference_url?row('Hệ thống',link(p.operator_reference_url)) :''}
      ${p.expansion_site&&p.evidence_source_url?row('Tham chiếu',link(p.evidence_source_url)):''}
      ${p.related_poi_id||p.existing_poi_id?row('Liên kết POI','Đã tính ở lớp tiện ích'):''}
      ${p.address_source_url?row('Nguồn địa chỉ',link(p.address_source_url)):''}</dl>
      <button data-act="ward" data-id="${p.ward_code}">Xem khu vực ${icon('arrow')}</button>`+end;
  }
  if (!s.ward)return '';
  const p=s.ward.properties, pop=s.pops.get(s.ward.id)?.properties;
  return titleBar(esc(p.name))+`<small>Mã hành chính · ${esc(s.ward.id)}</small>
    <section class="highlight"><strong>${unit(pop?.population,'người')}</strong><small>Quy mô dân số mốc sắp xếp 2025</small></section>
    <dl>${row('Diện tích',unit(p.area_km2,'km²'))}${row('Mật độ',unit(pop?.density_km2,'người/km²','Chưa tính được'))}</dl>
    <small>Địa Chỉ Việt · Diện tích hành chính</small>${s.visible?.roads&&s.spec?.roads.file==='wards'?'<h3>Đường trong khu vực</h3>'+roadButton(s):''}
    <h3>Điểm đã ghi nhận</h3>
    ${['poi','companies'].map(id=>{
      const r=points(s.data,id,s.filters,s.ward.id);
      return `<button class="result" data-act="list" data-id="${id}" ${r?.total?'':'disabled'}><span class="sym ${id}">${icon(id)}</span><span>${names[id]}<small>${countLabel(r)}</small></span>${r?.total?icon('right'):''}</button>`;
    }).join('')}<p>${s.spec?.poi.review?'OSM và mẫu Overture có độ phủ khác nhau. Điểm cơ sở chưa xác nhận hoạt động.':s.spec?.poi.coverage==='osm_extract'?'Bản trích OSM ngày '+date(s,'poi')+' chỉ gồm các nhóm tiện ích đã chọn. Dữ liệu doanh nghiệp là mẫu.':'Chỉ tính các điểm đã thu thập. Mẫu OSM ngày 18/12/2026 chưa phủ toàn địa bàn.'}</p>${end}`;
}
function directory(s) {
  const list=[...s.wards.values()].sort(byName).filter(f=>!s.kind||f.properties.kind===s.kind);
  const first=s.page*15;
  const metric=s.metric==='population'?'Dân số':'Mật độ';
  return `<div class="intro"><div><h2>Đơn vị hành chính</h2><small>${fmt(list.length)} đơn vị · Mốc sắp xếp 2025</small></div>
    <select id="kind" aria-label="Loại đơn vị">${['','Phường','Xã','Đặc khu'].map(k=>`<option value="${k}" ${s.kind===k?'selected':''}>${k||'Tất cả loại'}</option>`).join('')}</select></div>
    <div class="rows"><div class="grid top"><span>Tên đơn vị</span><span>Mã</span><span>Diện tích (km²)</span><span>${metric} (${s.metric==='population'?'người':'người/km²'})</span><span></span></div>
    ${list.slice(first,first+15).map(f=>{
      const p=f.properties;
      return `<button class="grid ${s.ward?.id===f.id?'selected':''}" data-act="ward" data-id="${f.id}"><span>${esc(p.name)}</span><span>${f.id}</span><span>${fmt(p.area_km2)}</span><span>${fmt(s.pops.get(f.id)?.properties[s.metric])}</span>${icon('right')}</button>`;
    }).join('') || '<p>Chưa có dữ liệu</p>'}</div>
    <div class="pager"><small>GeoVN · Địa Chỉ Việt</small><button data-act="back" aria-label="Trang trước" ${first?'':'disabled'}>${icon('prev')}</button>
    ${list.length?first+1+'–'+Math.min(first+15,list.length)+' / '+list.length:'—'}<button data-act="next" aria-label="Trang sau" ${first+15>=list.length?'disabled':''}>${icon('right')}</button></div>`;
}
// Readable names for manifest source ids; the id stays in the tooltip for traceability.
const sourceNames={ADMIN_GEOVN:'GeoVN (ranh giới cộng đồng)',LEGAL_202:'Nghị quyết 202/2025/QH15',LEGAL_1669:'Nghị quyết 1669/NQ-UBTVQH15',
  LEGAL_19:'Quyết định 19/2025/QĐ-TTg',POP_DCV:'Địa Chỉ Việt (CC BY 4.0)',OSM_FULL:'OpenStreetMap · Geofabrik',OSM_PILOT:'OpenStreetMap (khung mẫu)',
  OVERTURE:'Overture Maps (CDLA-Permissive-2.0)',HP_HONG_PHAT:'Cổng thông tin Hải Phòng (đối chiếu địa chỉ)',SITES:'Hồ sơ công bố khu đất, cảng',
  HP_ENV:'Thông báo quan trắc môi trường Hải Phòng',GEM:'Global Energy Monitor (CC BY-NC-SA)',HP_INDUSTRY:'Danh sách doanh nghiệp do cơ quan Hải Phòng công bố',
  SITE_REVIEW:'Rà soát điểm cơ sở OSM',SITES_1043:'Hồ sơ điểm cơ sở bổ sung',GAP_OSM:'OpenStreetMap bổ sung vùng thiếu',HUAZHONG:'Overture Maps (điểm bổ sung)',
  OSM_OVERPASS_1218:'OpenStreetMap · Overpass 18/12 (bổ sung theo xã)'};
const sourceLabel=id=>`<abbr title="${esc(id)}">${esc(sourceNames[id]||id)}</abbr>`;
function sources(s) {
  const linked = s.spec?.companies?.linkedPoi;
  const linkedNote = Number.isSafeInteger(linked) && linked>=0 ?
    'Có '+fmt(linked)+' điểm đã tính ở lớp tiện ích. ' : '';
  const expanded=s.spec?.companies?.source_ids?.includes('EXPAND17_BUSINESSES');
  const combined=expanded&&Number.isSafeInteger(linked)?s.spec.companies.count+s.spec.poi.count-linked:null;
  return titleBar('Nguồn dữ liệu')+`<p>Hải Phòng · Địa giới từ 01/07/2025. ${s.local?'Chỉ dùng nội bộ. Dữ liệu được kiểm tra ngày 18/12/2026.':'Tệp mẫu thu ngày 18/12/2026.'}</p>`+
    ids.map(id=>`<div class="source"><strong>${names[id]} · ${meta(s,id)}</strong><small>${(s.spec?.[id]?.source_ids||[]).map(sourceLabel).join(' · ')}</small></div>`).join('')+
    (s.coverage?`<p>Có đường tại ${s.coverage.roads} đơn vị, có tiện ích thuộc ${Object.keys(s.spec.poi.categories||{}).length} nhóm đã trích tại ${s.coverage.poi} và có điểm doanh nghiệp mẫu tại ${s.coverage.businesses}. 0 điểm trong bản trích OSM khác với chưa khảo sát doanh nghiệp.</p>`:'')+
    `<p>${link('https://github.com/truongdinh018/GeoVN','GeoVN')} · Ranh giới tham khảo. Hai cấp chưa khớp hoàn toàn, quyền tái phát hành đang được rà soát.</p>
    <p>${link('https://github.com/HuyChuong/vietnam-administrative-units/blob/main/data/xa.csv','ChuongKT / Địa Chỉ Việt')} · CC BY 4.0. Lọc mã 31, nối theo mã xã, tính mật độ từ diện tích hành chính. Năm nhóm theo ngũ phân vị cố định của 114 đơn vị năm 2025.</p>
    <p>${link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors')} · ${link('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')}. ${s.spec?.roads.file==='wards'?'Geofabrik Việt Nam ngày '+date(s,'roads')+'. Tổng đếm theo way OSM duy nhất. Đường được tải theo đơn vị đã chọn, một way có thể đi qua nhiều đơn vị. OSM có thể bỏ sót đường và tiện ích.':'Bốn cửa sổ truy vấn, không xác nhận phạm vi khảo sát.'}</p>
    ${s.spec?.poi.review?'<p>Overture Maps Foundation · Meta và Microsoft · 2026-12-16.0 · <a href="./CDLA-Permissive-2.0.txt" target="_blank">CDLA-Permissive-2.0</a>. Mẫu cần rà soát, không dùng xếp hạng. Điểm cơ sở không xác nhận pháp nhân.</p>':''}
    <p>${fmt(s.spec?.companies.count)} điểm cơ sở trong mẫu. ${linkedNote}${expanded?'Tổng hai lớp sau khi trừ liên kết đã biết là '+fmt(combined)+' địa điểm. Nhiều điểm bán có thể thuộc cùng một hệ thống. Mẫu gồm cả điểm có tên thương hiệu trên bản đồ.':s.spec?.companies.review?'Ba cửa hàng Điện máy XANH cùng một hệ thống.':''} Điểm cơ sở chưa xác minh thực địa hoặc trạng thái hoạt động. Không dùng để xếp hạng.${s.local?' Nguồn bổ sung gồm tài liệu địa phương, đơn vị vận hành và '+link('https://www.gem.wiki/','Global Energy Monitor')+' (CC BY-NC-SA).':''}</p>
    <p><a target="_blank" href="./data-quality-report.md">Báo cáo kiểm định ↗</a> · <a target="_blank" href="./source-registry.md">Sổ nguồn và giấy phép ↗</a></p>`;
}

export {esc,close,titleBar,notice,layerPanel,legend,detail,directory,sources,pointType};
