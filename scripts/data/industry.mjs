import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {hash} from 'node:crypto';
import assert from 'node:assert/strict';
import {intersects} from './check.mjs';
const dir=process.argv[2],root='data/staging/business/';
const source='https://cdn.haiphong.gov.vn/gov-hpg/6326/tintuc/2026/9/1.-gui-so-ban-nganh-de-xuat-cncl-dx.signed639252607610709129.pdf';
assert.equal(hash('sha256',read(root+'industry.pdf')),'e9e1c01bd912c1a1f9216f43a6a9f0df7c45ac7c044e3f598a053bb1f20b7b0a');
const candidates=JSON.parse(read(dir+'/business-candidates.json'));
const output=JSON.parse(read(root+'local.geojson'));
const wards=JSON.parse(read('data/processed/wards.geojson')).features;
const city=JSON.parse(read('data/processed/province.geojson')).features[0];
const selected=[
 [1,8,'way/916477948','LG Display','Công ty TNHH LG Display Việt Nam Hải Phòng','Lô E, KCN Tràng Duệ','Phường An Phong'],
 [2,8,'node/6426198494','LG ELECTRONICS','Công ty TNHH LG Electronics Việt Nam Hải Phòng','Lô CN2, KCN Tràng Duệ','Phường An Phong'],
 [3,8,'way/916477944','LG Innotek','Công ty TNHH LG Innotek Việt Nam Hải Phòng','Lô I-4, KCN Tràng Duệ','Phường An Phong'],
 [4,8,'relation/19312632','VinFast','Công ty Cổ phần Sản xuất và Kinh doanh VinFast','KKT Đình Vũ – Cát Hải, đảo Cát Hải','Đặc khu Cát Hải'],
 [5,8,'way/1270140965','PEGATRON','Công ty TNHH Pegatron Việt Nam','Lô CN3A, KCN DEEP C 2A','Phường Đông Hải'],
 [21,9,'node/2550835891','Nhà máy phân bón DAP','Công ty Cổ phần DAP Vinachem','Lô N5.8, KCN Đình Vũ','Phường Đông Hải'],
 [34,9,'node/11791779127','Toyodenso, KCN Nam Sách','Công ty TNHH Việt Nam Toyo Denso','Lô L16, L17, L22, L23, KCN Nam Sách','Phường Ái Quốc'],
 [58,10,'way/631029734','Bridgestone','Công ty TNHH Sản xuất lốp xe Bridgestone Việt Nam','Khu đất CN4.1, KCN Đình Vũ','Phường Đông Hải'],
 [156,15,'node/2477236500','Tiền Phong','Công ty CP Nhựa Thiếu niên Tiền Phong','Số 2 An Đà','Phường Gia Viên'],
 [161,16,'way/368744505','Yen of London','Công ty TNHH Yen Of London','Đường Phạm Văn Đồng','Phường Hưng Đạo']
];
for(const [row,page,id,match,name,street,ward] of selected){
 const f=candidates.find(c=>c.id===id);
 assert(f?.name.includes(match),id);
 const found=wards.filter(w=>intersects(f.point,w.geometry));
 assert.deepEqual(found.map(w=>w.properties.name),[ward]);
 assert.equal(found[0].id,f.ward_code);
 assert(intersects(f.point,city.geometry));
 const node=id.startsWith('node/');
 const properties={name,ward_code:f.ward_code,address:street+', '+ward,
   address_source_url:source+'#page='+page,source_row:row,source:'OpenStreetMap',osm_url:'https://www.openstreetmap.org/'+id,
   coverage:'sample',verification:'candidate',position_accuracy_m:null,
   coordinate_method:node?'osm_node':'osm_polygon_point_on_surface',
   position_note:(node?'Điểm OSM xấp xỉ':'Điểm đại diện trong khuôn viên OSM')+' · đối chiếu tên và địa bàn với dòng '+row+' của thành phố. Chưa xác minh vị trí lô đất.'};
 output.features.push({type:'Feature',id,geometry:{type:'Point',coordinates:f.point},properties});
}
for(const key of [f=>f.id,f=>f.properties.name,f=>f.geometry.coordinates.join(',')]){
 assert.equal(new Set(output.features.map(key)).size,output.features.length);
}
write(root+'sites.geojson',JSON.stringify(output)+'\n');
console.log('sites',output.features.length,new Set(output.features.map(f=>f.properties.ward_code)).size,hash('sha256',read(root+'sites.geojson')));
const queue=read('data/raw/company-address-candidates.csv','utf8').trimEnd().split(/\r?\n/);
assert.equal(queue.length,11);
const pending=queue.filter(s=>!/^HP-IND-(021|034),/.test(s));
assert.equal(pending.length,9);
write(root+'industry-pending.csv',pending.join('\n')+'\n');
