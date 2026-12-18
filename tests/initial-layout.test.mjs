import test from 'node:test'
import assert from 'node:assert/strict'

test('Atlas initial layout can measure a visible preview before data loads',async t=>{
  const element={clientWidth:960,clientHeight:650,dataset:{},style:{},getContext:()=>({}),addEventListener(){}}
  const reachedObserver=new Error('initial layout completed')
  const mocks={document:{querySelector:()=>element,querySelectorAll:()=>[],addEventListener(){}},
    matchMedia:()=>({matches:false,addEventListener(){}}),devicePixelRatio:1,
    ResizeObserver:class {observe(){throw reachedObserver}}}
  for(const [name,value] of Object.entries(mocks)){
    const old=Object.getOwnPropertyDescriptor(globalThis,name)
    Object.defineProperty(globalThis,name,{value,configurable:true})
    t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name]})
  }
  await assert.rejects(import('../src/app.js'),e=>e===reachedObserver)
  assert.equal(element.width,960)
})
