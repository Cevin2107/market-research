// Selected observations for internal review. This script never writes to dist.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {hash} from 'node:crypto';
import assert from 'node:assert/strict';
import {intersects} from './check.mjs';
const dir='data/staging/business/';
mkdirSync(dir,{recursive:true});
const sha=file=>hash('sha256',readFileSync(file));
const save=(file,obj)=>{writeFileSync(dir+file,JSON.stringify(obj,null,2)+'\n');return sha(dir+file)};
const features=file=>JSON.parse(readFileSync('data/processed/'+file+'.geojson')).features;
const wards=features('wards'),city=features('province')[0];
const locate=xy=>wards.filter(w=>intersects(xy,w.geometry)).map(w=>w.properties);
const root='https://cdn.haiphong.gov.vn/gov-hpg/5892/tintuc/2025/';
assert.equal(sha(dir+'heza-internal.xlsx'), JSON.parse(readFileSync(dir+'heza-summary.json','utf8')).sha256);

// https://epsg.io/9209 +towgs84 seven parameters (position vector), source: X north, Y east.
// Inverse TM series near 105°30′. Numeric accuracy is distinct from source accuracy.
function toWGS([north,east]){
 const {sin,cos,tan,sqrt,atan2,hypot,PI}=Math,rad=PI/180;
 const a=6378137,f=1/298.257223563,e=f*(2-f),ep=e/(1-e),k=.9999;
 const mu=north/k/(a*(1-e/4-3*e**2/64-5*e**3/256)),j=(1-sqrt(1-e))/(1+sqrt(1-e));
 const p=mu+(3*j/2-27*j**3/32)*sin(2*mu)+(21*j**2/16-55*j**4/32)*sin(4*mu)
   +151*j**3/96*sin(6*mu)+1097*j**4/512*sin(8*mu);
 const n=t=>a/sqrt(1-e*sin(t)**2);
 const t=tan(p)**2,c=ep*cos(p)**2,d=(east-500000)/(n(p)*k);
 const lat=p-tan(p)*(1+c)*(d*d/2-(5+3*t+10*c-4*c*c-9*ep)*d**4/24
   +(61+90*t+298*c+45*t*t-252*ep-3*c*c)*d**6/720);
 const lon=105.5*rad+(d-(1+2*t+c)*d**3/6+(5-2*c+28*t-3*c*c+8*ep+24*t*t)*d**5/120)/cos(p);
 const x=n(lat)*cos(lat)*cos(lon),y=n(lat)*cos(lat)*sin(lon),z=n(lat)*(1-e)*sin(lat);
 const [rx,ry,rz]=[-.00928836,.01975479,-.00427372].map(v=>v*rad/3600),s=1+.252906278e-6;
 const X=-191.90441429+s*(x-rz*y+ry*z),Y=-39.30318279+s*(rz*x+y-rx*z),Z=-111.45032835+s*(-ry*x+rx*y+z);
 let b=lat;
 for(let i=0;i<8;i++)b=atan2(Z+e*n(b)*sin(b),hypot(X,Y));
 return [atan2(Y,X)/rad,b/rad].map(v=>+v.toFixed(7));
}
const factory=[
 ['packco','Công ty TNHH bao bì Packco Việt Nam','Lô CN1, CCN Đoàn Tùng II, xã Nguyễn Lương Bằng','Xã Nguyễn Lương Bằng',root+'8/gpmt-packo-8-8_compressed-signed-da-nen_compressed638918822312173035.pdf#page=10',77493.80,[[2302801.21,573995.38],[2303133.06,573873.43],[2303212.81,574090.46],[2302873.74,574192.45]]],
 ['sao-do','Công ty cổ phần thương mại ô tô Sao Đỏ','Nhà máy đồ chơi và in bao bì, phường Trần Nhân Tông','Phường Trần Nhân Tông',root+'10/bc-gpmt-sao-do638950194417475049.pdf#page=12',25829,[[2337399.13,599040.77],[2337316.39,599184.91],[2337177.89,599131.61],[2337190.28,599107.85],[2337215.69,599052.72],[2337246.84,598977.64]]],
 ['honda-pack-01','Công ty TNHH bao bì và in ấn Honda (Hải Dương)','Tầng 1 xưởng A5, lô A4, KCN kỹ thuật cao An Phát, km 47 Quốc lộ 5, phường Việt Hòa','Phường Việt Hòa',root+'10/h24.60-250930-11316-kq-1-638954304690236042.pdf#page=11',6030,[[2316324.657,581612.005],[2316374.792,581613.204],[2316371.054,581728.791],[2316320.920,581727.881]]],
 ['svp','Công ty TNHH SVP Việt Nam','Lô CN1-3, KCN Tân Trường, xã Mao Điền','Xã Mao Điền',root+'10/bao-cao-gpmt-svp-1-da-ky_1_compressed638954307182718810.pdf#page=12',50437,[[2315044.34,627144],[2315167.91,627157.40],[2315179.96,627113.19],[2315211.56,627116],[2315207.75,627331.57],[2315028.29,627315.87]]]
];
const ports=[
 ['nhdv','Công ty TNHH cảng Nam Hải Đình Vũ','Km 6 đường Đình Vũ, phường Đông Hải','Phường Đông Hải','https://nhdp.com.vn/gioi-thieu/co-so-ha-tang/vi-tri-dia-ly/',[106.7304,20.8553],'0.0001°'],
 ['vat-cach','Công ty cổ phần cảng Vật Cách','Km 9 đường 5, phường Quán Toan, quận Hồng Bàng (địa chỉ cũ)','Phường Hồng An','https://www.vpa.org.vn/vat-cach-port/',[106+36/60+48/3600,20+53/60+16/3600],'1″'],
 ['hict','Cảng Công-ten-nơ quốc tế Hải Phòng','Khu Đôn Lương, thị trấn Cát Hải, huyện Cát Hải (địa chỉ cũ)','Đặc khu Cát Hải','https://www.vpa.org.vn/vn/hai-phong-international-container-terminal/',[106.9,20.8],'1′']
];
const output=[],held=[];
function candidate(id,name,address,expected,url,xy,method,details,issues=[]){
 const matches=locate(xy);
 const attrs={name,address,address_source_url:url,coordinate_source_url:url,coordinate_method:method,position_accuracy_m:null,source:'facility_reference',coverage:'sample',verification:'candidate',...details};
 if(!xy.every(Number.isFinite)||!intersects(xy,city.geometry))issues.push('outside_city');
 if(matches.length!==1||matches[0].name!==expected)issues.push('ward_mismatch');
 if(issues.length)held.push({id,...attrs,expected,spatial_matches:matches.map(m=>m.name),issues});
 else output.push({type:'Feature',id:'facility/'+id,properties:{...attrs,ward_code:matches[0].ward_code},geometry:{type:'Point',coordinates:xy}});
 console.log(id,matches.map(m=>m.name),xy,details.calculated_area_m2,issues);
}
for(const [id,name,address,ward,url,reported,ring] of factory){
 const issues=[];
 const area=Math.abs(ring.reduce((sum,[x,y],i)=>{let [u,v]=ring[(i+1)%ring.length]; return sum+x*v-y*u},0))/2;
 if(Math.abs(area-reported)/reported>.05)issues.push('reported_area_diff_over_5pct');
 const pt=[0,1].map(k=>ring.reduce((sum,r)=>sum+r[k]/ring.length,0));
 if(!intersects(pt,{type:'Polygon',coordinates:[[...ring,ring[0]]]}))issues.push('representative_outside');
 if(!ring.every(v=>locate(toWGS(v)).some(w=>w.name===ward)))issues.push('corner_ward_mismatch');
 candidate(id,name,address,ward,url,toWGS(pt),'facility_boundary_interior_vn2000_9209',{reported_area_m2:reported,calculated_area_m2:+area.toFixed(1)},issues);
}
for(const [id,name,address,ward,url,xy,precision] of ports)
 candidate(id,name,address,ward,url,xy,'published_port_location',{source_resolution:precision,datum:'unspecified_assumed_WGS84'},precision==='1′'?['minute_resolution']:[]);
assert.equal(new Set(output.map(f=>f.id)).size,output.length);
assert.equal(new Set(output.map(f=>f.geometry.coordinates.join(','))).size,output.length);
const pilot=[
 {id:'node/14081298554',address:'35 Minh Khai, phường Hồng Bàng',address_source_url:'https://vietfracht.vn/vn/Haiphong.asp',scope:'registered_branch_not_warehouse',status:'ward_matches_only'},
 {id:'way/1448533864',address:'296 Hoàng Ngân, phường Việt Hòa',address_source_url:'https://damaihaiduong.com.vn/ve-chung-toi-34254',scope:'head_office',status:'ward_conflict_do_not_reassign'}
];
for(const p of pilot){
 const f=JSON.parse(readFileSync('data/staging/pilot-v1/businesses.geojson')).features.find(f=>f.id===p.id);
 p.spatial_ward=locate(f.geometry.coordinates)[0].name;
 assert.equal(p.address.toLowerCase().includes(p.spatial_ward.toLowerCase()),p.status==='ward_matches_only');
}
const path='data/raw/company-address-candidates.csv';
const rows=readFileSync(path,'utf8').trim().split(/\r?\n/).slice(1);
assert.equal(new Set(rows.map(r=>r.split(',')[0])).size,10);
assert(rows.every(r=>r.includes(',,,pending_coordinate,')));
save('audit.json',{date:'2026-12-18',scope:'Local research only. Web text extraction of selected facts. HEZA held internally. No full PDF bytes used in coordinate extraction. No field or operating-status verification. Facilities are not counts of legal entities.',
 heza:JSON.parse(readFileSync(dir+'heza-summary.json','utf8')),
 unlocated:{path,sha256:sha(path),count:rows.length},pilot,inputs:factory.length+ports.length,kept:output.length,held,
 provenance:{file:'scripts/data/business-screen.mjs',sha256:sha('scripts/data/business-screen.mjs'),crs:'https://epsg.io/9209',accuracy:'Unknown. Arithmetic mean of the actual site vertices checked inside the facility, or published port location. No industrial park or ward centers.',license:'No redistribution clearance. Local only.'},
 features_sha256:save('screened.geojson',{type:'FeatureCollection',features:output})});

