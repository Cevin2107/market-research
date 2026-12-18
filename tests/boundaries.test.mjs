import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {administrativeStrokes,administrativeInk,thresholds} from '../src/domain.js';
import {createPreview} from '../src/preview.js';

const load=id=>JSON.parse(readFileSync(new URL('../data/processed/sites1136/'+id+'.geojson',import.meta.url)));
const layers={province:load('province'),wards:load('wards'),population:load('population')};
const rings=f=>(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).flat();
const edge=(a,b)=>[a.join(','),b.join(',')].sort().join('|');
function segments(lines){
  return lines.flatMap(line=>line.slice(1).flatMap((q,i)=>q.join(',')===line[i].join(',')?[]:[edge(line[i],q)]));
}
const kind=(fc,k)=>fc.features.find(f=>f.properties.kind===k)?.geometry.coordinates||[];
test('release administrative linework has exact endpoint coverage, original rings and no repeats',()=>{
  const before=JSON.stringify(layers);
  const ink=administrativeStrokes(layers,{province:true,wards:true});
  const counts=new Map();
  for(const f of layers.wards.features)for(const e of new Set(segments(rings(f))))counts.set(e,(counts.get(e)||0)+1);
  const shared=segments(kind(ink.wards,'shared')),outer=segments(kind(ink.wards,'exterior'));
  assert.equal(counts.size,4885);assert.equal(shared.length,2791);assert.equal(outer.length,2094);
  assert.equal(new Set([...shared,...outer]).size,4885);
  assert.deepEqual(new Set(shared),new Set([...counts].filter(([,n])=>n>1).map(([e])=>e)));
  assert.deepEqual(new Set(outer),new Set([...counts].filter(([,n])=>n===1).map(([e])=>e)));
  // City outline comes from the wards' outer edges (consistent set), not province.geojson.
  assert.deepEqual(kind(ink.city,'city'),kind(ink.wards,'exterior'));
  // Fallback: province.geojson only while wards are not loaded.
  const fallback=administrativeStrokes({province:layers.province},{province:true,wards:true});
  assert.deepEqual(kind(fallback.city,'city'),layers.province.features.flatMap(rings));
  assert.deepEqual([fallback.showCity,fallback.showShared,fallback.showExterior],[true,false,false]);
  for(const id of ['11914','11948']){
    const f=layers.wards.features.find(f=>f.id===id);
    assert.ok(f);for(const e of segments(rings(f)))assert.ok(shared.includes(e)||outer.includes(e));
  }
  for(const [p,w] of [[true,false],[false,true],[true,true],[false,false]]){
    const next=administrativeStrokes(layers,{province:p,wards:w});
    assert.deepEqual([next.showCity,next.showShared,next.showExterior],[p,w,w&&!p]);
    assert.equal(next.city,ink.city);assert.equal(next.wards,ink.wards);
  }
  const wardsOnly=administrativeStrokes({wards:layers.wards},{province:true,wards:true});
  assert.deepEqual([wardsOnly.showCity,wardsOnly.showExterior],[true,false]);
  assert.equal(JSON.stringify(layers),before);
});
test('exact seams, hole, and disconnected island remain in linework',()=>{
  const ring=(x,y)=>[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x,y]];
  const hole=ring(.25,.25).map(([x,y])=>[.25+(x-.25)/4,.25+(y-.25)/4]);
  const f=(polys)=>({geometry:{type:'MultiPolygon',coordinates:polys}});
  const wards={features:[f([[ring(0,0),hole],[ring(5,5)]]),f([[ring(1,0)]])]};
  const ink=administrativeStrokes({wards},{wards:true});
  assert.deepEqual(segments(kind(ink.wards,'shared')),[edge([1,0],[1,1])]);
  const outer=segments(kind(ink.wards,'exterior'));
  for(const e of segments([hole,ring(5,5)]))assert.ok(outer.includes(e));
  assert.equal(outer.length,14);
});
test('Canvas preview paints the same administrative paths and keeps population and island selection',t=>{
  const strokes=[],fills=[],events=new Map(),picked=[];
  class Path {moveTo(){} lineTo(){} closePath(){}}
  const ctx=new Proxy({stroke(path){if(path)strokes.push(this.strokeStyle)},fill(path){if(path)fills.push(this.fillStyle)},
    measureText(s){return {width:s.length*6}},isPointInPath(){return true}},{
    get(target,key){return key in target?target[key]:()=>{}}
  });
  let preview; t.after(()=>preview?.destroy());
  const mocks={Path2D:Path,matchMedia:()=>({matches:true,addEventListener(){}}),devicePixelRatio:1,
    requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{}};
  for(const [name,value] of Object.entries(mocks)) {
    const old=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name]});
  }
  const canvas={clientWidth:960,clientHeight:650,style:{},dataset:{},getContext:()=>ctx,
    addEventListener:(n,fn)=>events.set(n,fn),getBoundingClientRect:()=>({left:0,top:0}),setPointerCapture(){}};
  preview=createPreview({canvas,onSelect:(id,items)=>picked.push([id,items])});
  const update=(province,wards,selection)=>preview.update({layers,visible:{province,wards,population:true},
    metric:'population',breaks:thresholds.population,selection});
  update(true,true);const camera=canvas.dataset.camera;
  for(const [p,w] of [[true,false],[false,true],[true,true],[false,false]]){
    strokes.length=fills.length=0;update(p,w);
    // Main map + overview island inset use the identical stroke policy.
    assert.equal(strokes.filter(c=>c===administrativeInk.city.color).length,p?2:0);
    assert.equal(strokes.filter(c=>c===administrativeInk.ward.color).length,w?(p?2:4):0);
    assert.ok(fills.length>0);
    assert.equal(canvas.dataset.camera,camera);
  }
  update(false,false);
  const click={button:0,pointerId:1,clientX:900,clientY:35};
  events.get('pointerdown')(click);events.get('pointerup')({...click,type:'pointerup'});
  assert.equal(picked.at(-1)[1][0].id,'11948');
  const island=layers.wards.features.find(f=>f.id==='11948');
  update(true,true,island);preview.focus(island);assert.equal(canvas.dataset.ward,'11948');
  const before=canvas.dataset.camera;preview.zoom(1);assert.notEqual(canvas.dataset.camera,before);
  const zoomed=canvas.dataset.camera,drag={button:0,pointerId:2,clientX:400,clientY:300};
  const picks=picked.length;
  events.get('pointerdown')(drag);events.get('pointermove')({...drag,clientX:450,clientY:330});
  events.get('pointerup')({...drag,clientX:450,clientY:330,type:'pointerup'});
  update(true,true,island);
  assert.notEqual(canvas.dataset.camera,zoomed);assert.equal(picked.length,picks);
});
