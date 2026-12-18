// Second-pass audit of Geofabrik stage-1. No writes; does not infer source completeness.
import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const categories = {
  amenity: ['marketplace','school','hospital','clinic','pharmacy','bank','restaurant','cafe'],
  shop: ['supermarket','mall','convenience'], tourism: ['hotel','museum','attraction'],
};
const allowed = new Set(Object.values(categories).flat());
const highways = 'cycleway footway living_street motorway motorway_link path pedestrian primary primary_link residential secondary secondary_link service steps tertiary tertiary_link track trunk trunk_link unclassified'.split(' ');
const idPattern = /^(?:node|way|relation)\/[1-9]\d*$/;
const namedAlley = /^\s*(?:ngõ|ngách|hẻm|kiệt|hẽm|alley)(?![\p{L}\p{N}_])/iu;
const tolerance = 1.1e-9;
const sha = bytes => hash('sha256', bytes);
const uint = n => Number.isSafeInteger(n) && n >= 0;
const bump = (obj,k) => { obj[k] = (obj[k] || 0) + 1; };

function position(p,label) {
  assert(Array.isArray(p) && p.length===2 && p.every(Number.isFinite)
    && p[0]>=106 && p[0]<=108 && p[1]>=20 && p[1]<=22, label+' CRS84');
}

// Even-odd test with boundary distance tolerance for rounded intersections.
// All components/holes of each validated administrative geometry share an edge index.
function wardIndex(g) {
  assert(['Polygon','MultiPolygon'].includes(g.type));
  const rings = g.type==='Polygon' ? g.coordinates : g.coordinates.flat();
  const xy = rings.flat();
  const xs = xy.map(p=>p[0]), ys = xy.map(p=>p[1]);
  const x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys);
  const buckets = Array.from({length:128},()=>[]);
  const row = y => Math.max(0,Math.min(127,Math.floor(128*(y-y0)/(y1-y0))));
  for (const ring of rings) {
    for (let i=1;i<ring.length;i++) {
      const [a,b]=ring[i-1], [c,d]=ring[i];
      const edge=[a,b,c,d];
      for (let j=row(Math.min(b,d)-tolerance);j<=row(Math.max(b,d)+tolerance);j++)
        buckets[j].push(edge);
    }
  }
  function covers([x,y]) {
    if (x<x0-tolerance || x>x1+tolerance || y<y0-tolerance || y>y1+tolerance) return false;
    let inside=false;
    for (const [a,b,c,d] of buckets[row(y)]) {
      const cross=(c-a)*(y-b)-(d-b)*(x-a);
      if (x>=Math.min(a,c)-tolerance && x<=Math.max(a,c)+tolerance &&
          y>=Math.min(b,d)-tolerance && y<=Math.max(b,d)+tolerance &&
          Math.abs(cross)<=tolerance*Math.hypot(c-a,d-b)) return true;
      if ((b>y)!==(d>y) && (cross>0)===(d>b)) inside=!inside;
    }
    return inside;
  }
  function segment([x,y],[X,Y]) {
    const u=X-x, v=Y-y;
    const ts=[0,1];
    for (let j=row(Math.min(y,Y));j<=row(Math.max(y,Y));j++) {
      for (const [a,b,c,d] of buckets[j]) {
        if (Math.max(a,c)<Math.min(x,X) || Math.min(a,c)>Math.max(x,X)) continue;
        const m=c-a, n=d-b, det=u*n-v*m;
        if (det===0) continue;
        const t=((a-x)*n-(b-y)*m)/det, s=((a-x)*v-(b-y)*u)/det;
        if (s>=0 && s<=1 && t>0 && t<1) ts.push(t);
      }
    }
    ts.sort((a,b)=>a-b);
    for (let i=1;i<ts.length;i++) {
      if (ts[i]===ts[i-1]) continue;
      const t=(ts[i]+ts[i-1])/2;
      if (!covers([x+u*t,y+v*t])) return false;
    }
    return true;
  }
  return {covers,segment};
}

function checkLine(g,ward,label) {
  assert(['LineString','MultiLineString'].includes(g.type),label);
  const paths = g.type==='LineString' ? [g.coordinates] : g.coordinates;
  assert(Array.isArray(paths) && paths.length,label);
  for (const line of paths) {
    assert(Array.isArray(line) && line.length>=2,label);
    let moving=false;
    for (let i=0;i<line.length;i++) {
      const p=line[i];
      position(p,label);
      assert(ward.covers(p),label+' vertex outside ward');
      if (i && (line[i-1][0]!==p[0] || line[i-1][1]!==p[1])) {
        moving=true;
        assert(ward.segment(line[i-1],p),label+' segment outside ward');
      }
    }
    assert(moving,label+' zero length');
  }
}

// Nearby features are review candidates. Equal names may represent independent outlets.
function proximity(warnings) {
  const grid=new Map();
  return (id,[x,y],props)=>{
    const name=(props.name||'').normalize('NFC').toLowerCase().trim().replace(/\s+/gu,' ');
    const col=Math.floor(1000*x), row=Math.floor(1000*y);
    const cell=(c,r)=>props.category+':'+c+','+r;
    for (let c=col-1;c<=col+1;c++) for (let r=row-1;r<=row+1;r++)
      for (const other of grid.get(cell(c,r))||[]) {
        const d=111195*Math.hypot((x-other.x)*Math.cos(y*Math.PI/180),y-other.y);
        const reason=d===0 ? 'exact_location' : name && name===other.name && d<=50
          ? 'same_name_within_50m' : d<10 ? 'other_within_10m' : null;
        if (!reason) continue;
        bump(warnings,reason);
        if (id.split('/')[0]!==other.id.split('/')[0] && (id.startsWith('node/') || other.id.startsWith('node/')))
          warnings.node_area_pairs++;
        if (warnings.samples.length<20) warnings.samples.push([id,other.id,reason,Math.round(d*100)/100]);
      }
    const key=cell(col,row);
    if (!grid.has(key)) grid.set(key,[]);
    grid.get(key).push({id,x,y,name});
  };
}

async function audit(dir,smoke) {
  const manifestBytes=await readFile(join(dir,'manifest.json'));
  const m=JSON.parse(manifestBytes);
  assert(m.version==='geofabrik-stage-1' && m.state==='review_required' && m.crs==='OGC:CRS84');
  assert.equal(m.mask,'union of 114 wards, 2025-07-01');
  assert.equal(m.attribution,'© OpenStreetMap contributors');
  assert.equal(m.license,'https://opendatacommons.org/licenses/odbl/1-0/');
  assert.deepEqual(m.poi_tags,categories);
  assert.deepEqual(m.highway,highways);
  assert.equal(m.alley_tag,'service=alley');
  assert.equal(m.alley_name,String.raw`^\s*(?:ngõ|ngách|hẻm|kiệt|hẽm|alley)\b`);
  const source=m.source;
  if (smoke) assert.match(source.source,/^(?:pilot QA only|osm-[a-z-]+\.osm test only)$/);
  else {
    assert(/^20\d\d-\d\d-\d\d$/.test(source.filename_date));
    const stamp=source.filename_date.slice(2).replaceAll('-','');
    assert.equal(source.url,'https://download.geofabrik.de/asia/vietnam/vietnam-'+stamp+'.osm.pbf');
    assert.equal(source.md5_url,source.url+'.md5');
    assert(/^[a-f0-9]{32}$/.test(source.md5) && [source.sha256,source.md5_file_sha256].every(h=>/^[a-f0-9]{64}$/.test(h)));
    assert(uint(source.bytes) && source.bytes>0 && Number.isFinite(Date.parse(source.verified_utc)));
    const {country_footprint,replication_timestamp,...verified}=source;
    assert.deepEqual(verified,JSON.parse(await readFile(join(dir,'verified.json'))));
    if (country_footprint) {
      assert(country_footprint.covers_ward_union === true && /^[a-f0-9]{64}$/.test(country_footprint.sha256));
      assert.equal(country_footprint.url,'https://download.geofabrik.de/asia/vietnam/vietnam.geojson');
    }
    if (replication_timestamp!==null) {
      const delta=Date.parse(source.filename_date)-Date.parse(replication_timestamp.slice(0,10));
      assert(Math.abs(delta)<=2*86400000,'Inconsistent replication date');
    }
  }
  const bytes=await readFile(new URL('../../data/processed/wards.geojson',import.meta.url));
  assert.equal(sha(bytes),m.mask_source_sha256);
  const wards=new Map(JSON.parse(bytes).features.map(f=>[f.id,wardIndex(f.geometry)]));
  assert(wards.size===114 && wards.has('11914') && wards.has('11948'));
  assert.deepEqual(Object.keys(m.coverage).sort(),[...wards.keys()].sort());
  const out={smoke,manifest_sha256:sha(manifestBytes),wards:wards.size,wards_with_roads:0,wards_with_poi:0,
    shards:0,bytes:0,largest_shard_bytes:0,roads_unique:0,road_pieces:0,multiward_roads:0,
    alley_tag:0,alley_name_only:0,alley_total:0,service_without_evidence:0,
    poi_output:0,poi_types:{},categories:{},exclusions:{},warnings:{exact_location:0,same_name_within_50m:0,
      other_within_10m:0,node_area_pairs:0,samples:[]}};
  const near=proximity(out.warnings);
  const roads=new Map(), points=new Set(), multi=new Set(), files=new Set();
  async function read(info,filename) {
    assert.equal(info.file,filename);
    const bytes=await readFile(join(dir,filename));
    assert.equal(bytes.length,info.bytes,filename);
    assert.equal(sha(bytes),info.sha256,filename);
    return JSON.parse(bytes);
  }
  for (const [code,ward] of wards) {
    const entry=m.coverage[code];
    assert.equal(entry.status,'queried_in_country_extract');
    for (const key of ['roads','poi']) {
      const {count,shards}=entry[key];
      assert(uint(count) && Array.isArray(shards) && shards.length===Math.ceil(count/1000),code+' '+key);
      const ids=new Set();
      const breakdown=key==='roads'?{alley_tag:0,alley_name_only:0,service_without_evidence:0}:{};
      if (count) out['wards_with_'+key]++;
      for (const [index,info] of shards.entries()) {
        const file=code+'-'+key+'-'+index+'.geojson';
        const fc=await read(info,file);
        files.add(file);
        out.shards++;
        out.bytes+=info.bytes;
        out.largest_shard_bytes=Math.max(out.largest_shard_bytes,info.bytes);
        assert(fc.type==='FeatureCollection' && !('crs' in fc) && Array.isArray(fc.features)
          && fc.features.length===Math.min(1000,count-index*1000),file);
        for (const {type,id,properties:p,geometry:g} of fc.features) {
          const label=file+' '+id;
          assert(type==='Feature' && typeof id==='string' && idPattern.test(id) && !ids.has(id),label);
          ids.add(id);
          assert(p.ward_code===code && p.source==='OpenStreetMap' && p.coverage==='osm_extract'
            && p.osm_url==='https://www.openstreetmap.org/'+id && !('crs' in g)
            && (p.name===null || typeof p.name==='string'),label);
          if (key==='roads') {
            assert(id.startsWith('way/') && highways.includes(p.highway),label);
            checkLine(g,ward,label);
            const tag=p.service==='alley', named=namedAlley.test((p.name||'').normalize('NFC'));
            assert(p.is_tagged_alley===tag && p.is_named_alley===named && p.is_alley===(named||tag),label);
            const signature=JSON.stringify([p.highway,p.name,p.service,p.access]);
            if (tag) breakdown.alley_tag++;
            else if (named) breakdown.alley_name_only++;
            else if (p.highway==='service') breakdown.service_without_evidence++;
            out.road_pieces++;
            if (roads.has(id)) {
              assert.equal(roads.get(id),signature,label);
              multi.add(id);
            } else {
              roads.set(id,signature);
              if (tag) out.alley_tag++;
              else if (named) out.alley_name_only++;
              else if (p.highway==='service') out.service_without_evidence++;
            }
          } else {
            assert(g.type==='Point' && !points.has(id) && allowed.has(p.category),label);
            assert.equal(p.coordinate_method,id.startsWith('node/')?'osm_node':'osm_polygon_point_on_surface',label);
            position(g.coordinates,label);
            assert(ward.covers(g.coordinates),label);
            for (const [other,w] of wards) if (other!==code)
              assert(!w.covers(g.coordinates),label+' ambiguous ward '+other);
            points.add(id);
            bump(out.poi_types,id.split('/')[0]);
            bump(out.categories,p.category);
            bump(breakdown,p.category);
            near(id,g.coordinates,p);
          }
        }
      }
      assert.equal(ids.size,count,code+' '+key);
      if (key==='roads' && (!smoke || 'alley_tag' in entry.roads)) {
        for (const [prop,n] of Object.entries(breakdown)) assert.equal(entry.roads[prop],n,code+' '+prop);
      } else if (key==='poi' && (!smoke || entry.poi.by_category)) {
        assert.deepEqual(entry.poi.by_category,breakdown,code+' poi breakdown');
      }
    }
  }
  assert.deepEqual((await readdir(dir)).filter(n=>n.endsWith('.geojson')).sort(),[...files].sort());
  out.roads_unique=roads.size;
  out.multiward_roads=multi.size;
  out.alley_total=out.alley_tag+out.alley_name_only;
  out.poi_output=points.size;
  assert(roads.size && points.size);
  for (const key of ['roads_unique','road_pieces','poi_output']) assert.equal(out[key],m.counts[key],key);
  const rejected=await read(m.exclusions,'review.json'), excluded=new Set(), parents=new Map(), excludedRoads=new Set();
  assert(Array.isArray(rejected));
  for (const [id,reason,parent] of rejected) {
    assert(idPattern.test(id),id);
    if (['missing_reference_near_mask','missing_reference_vn','too_few_nodes_vn','invalid_road_bbox'].includes(reason)) {
      assert(id.startsWith('way/') && !roads.has(id) && !excludedRoads.has(id),id);
      excludedRoads.add(id);
    } else {
      assert(!points.has(id) && !excluded.has(id),id);
      excluded.add(id);
      if (!['ambiguous_ward_or_representative_outside','invalid_poi_geometry'].includes(reason)) {
        assert(['area_duplicate','possible_duplicate_review'].includes(reason) &&
          idPattern.test(parent) && !parent.startsWith('node/') && parent!==id,id);
        parents.set(id,parent);
      }
    }
    bump(out.exclusions,reason);
  }
  for (let parent of parents.values()) {
    const seen=new Set();
    while (parents.has(parent)) {
      assert(!seen.has(parent),'Cyclic POI exclusion '+parent);
      seen.add(parent);
      parent=parents.get(parent);
    }
    assert(points.has(parent),'Missing POI parent '+parent);
  }
  assert.equal(m.counts.poi_before_dedup,points.size+parents.size);
  assert(uint(m.counts.poi_candidates_vn) && m.counts.poi_candidates_vn>=points.size+parents.size);
  assert(uint(m.counts.road_candidates_vn) && m.counts.road_candidates_vn>=roads.size+excludedRoads.size);
  if (!smoke || m.counts.poi_by_category) {
    for (const prop of ['alley_tag','alley_name_only','service_without_evidence']) assert.equal(m.counts[prop],out[prop],prop);
    assert.deepEqual(m.counts.poi_by_category,out.categories);
    assert.deepEqual(m.counts.exclusions_by_reason,out.exclusions);
  }
  return out;
}

export async function verifyExtract(dir) {
  return audit(dir,false);
}

if (import.meta.main) {
  const [dir,flag,...extra]=process.argv.slice(2);
  assert(dir && !extra.length && (!flag || flag==='--smoke'),'node scripts/data/verify-extract.mjs <dir> [--smoke]');
  console.log(JSON.stringify(await audit(dir,flag==='--smoke'),null,2));
}
