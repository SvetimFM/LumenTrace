// Drive the real worker kernel with a single controlled message queue.
// Change destinations while an old strip is in flight, then check all RGB
// samples of the replacement film against the original full-density kernel.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {sceneFrame} from '../dist/scene-frame.js'
import {Darkroom} from '../dist/darkroom.js'
import {FilmBudget} from '../dist/transport.js'
import {engine,generate} from '../dist/world.js'

globalThis.devicePixelRatio=1
globalThis.ImageData=class{constructor(w,h){this.data=new Uint8ClampedArray(w*h*4)}}
globalThis.onmessage=null
await import('../dist/trace-worker.js')
const queue=[],presented=[],passes=[]
const worker={postMessage(m,transfer=[]){queue.push(structuredClone(m,{transfer}))}}
const width=97,height=63
const canvas={clientWidth:width,clientHeight:height,getContext:()=>({putImageData(){
  presented.push([room.running.id,room.running.quality,room.running.sample])
}})}
const room=Object.assign(new Darkroom(canvas,()=>{}),{
  detail:'detail',live:{hidden:true},backend:'cpu',team:[worker],workerBudget:1,still:2,target:60
})
let guides=0,contacts=0
globalThis.postMessage=(reply,transfer=[])=>{
  const data=structuredClone(reply,{transfer})
  if(data.guide){
    guides++
    assert(worker.strip.bounceGuide&&worker.strip.quality<=0)
    assert.equal(data.guide.buffer,data.pixels.buffer)
    assert.equal(data.guide.length,data.pixels.length)
    for(let i=0;i<data.guide.length;i+=3){
      if(data.guide[i])contacts++
      else assert.equal(data.guide[i+1]+data.guide[i+2],0)
    }
  }else if(worker.strip)assert(!worker.strip.bounceGuide)
  room.complete(worker,data)
}
function drain(){
  while(queue.length){
    const data=queue.shift()
    if(data.quality!=null)passes.push(data)
    onmessage({data})
  }
  assert(!room.busy)
}
const module=new WebAssembly.Module(read('dist/lens.wasm')),atlas=read('dist/type.bin')
worker.postMessage({module,atlas})
room.update(generate(7,7707))
const old=room.running.id
assert(room.tasks.length>0)
room.update(generate(9,9909))
drain()
assert.equal(passes.filter(p=>p.id===old).length,1,'Only the in-flight strip should finish')
assert(presented.every(([id])=>id>old))
assert.deepEqual(presented.map(([,q,i])=>[q,i]),[[-1,0],[1,0],[1,1]])
const ref=engine(module)
ref.upload(room.geometry,room.dynamic,atlas)
ref.set(room.packed)
const expected=ref.batch(width,height,0,height,0,2)
assert.deepEqual(room.output.sum,expected)
room.detail='native'
presented.length=0
room.update(room.scene)
drain()
assert.deepEqual(presented.map(([,q])=>q),[0,1,1])
assert.deepEqual(room.output.sum,expected)

assert(guides>=2&&contacts>0,'No material-tagged worker returns')
assert(!room.output.guide)
console.log('Guided strips',guides,'plant surfaces',contacts)

// Swap the district while a checkerboard draft is in flight. The first
// settled wet film must match an independent renderer with no prior view.
room.detail='fast'
for(const lightField of [3,4]){
  const scene={...generate(13,13130),lightField}
  presented.length=0
  room.update({...scene,lightField:lightField===3?4:3},true)
  const stale=room.running.id,prior=room.geometry.window
  assert.equal(room.running.quality,-1)
  room.update(scene)
  drain()
  assert(presented.every(([id])=>id>stale))
  assert.deepEqual(presented.map(([,q])=>q),[-1,1,1])
  const {geometry}=sceneFrame(scene,{side:room.lodSide,aspect:width/height})
  assert.notEqual(prior,geometry.window)
  assert.equal(room.geometry.window,geometry.window)
  const clean=engine(module)
  const sum=new Float32Array(width*height*3)
  for(const i of [0,1]){
    const time=scene.time+(i-.5)*scene.shutter/2
    const sample=sceneFrame({...scene,time},{side:room.lodSide,aspect:width/height,instant:true})
    clean.upload(sample.geometry,sample.dynamic,atlas)
    clean.set(sample.params)
    clean.batch(width,height,0,height,i,1).forEach((v,j)=>sum[j]+=v)
  }
  assert.deepEqual(room.output.sum,sum)
}
console.log('Wet Quay and Alpine films matched cold starts after interrupted drafts.')

room.detail='native'
// A dense frame costs 20 ms at the floor, a checker frame costs 10 ms.
// This previously switched between the two sampling patterns each frame.
Object.assign(room,{detail:'detail',profile:{tier:'desktop'},aspect:1})
const budget=room.workerBudgetGrid=new FilmBudget({pixels:10000,min:10000,max:90000,ms:14})
room.adjust(100,20,false)
for(let i=0;i<20;i++){
  assert(room.checker)
  const size=Math.floor(Math.sqrt(budget.pixels))
  room.adjust(size,size**2/1000,false)
}
assert(budget.pixels>budget.min)
for(let i=0;i<10&&room.checker;i++)room.adjust(Math.floor(Math.sqrt(budget.pixels)),5,false)
assert(!room.checker&&budget.pixels>=budget.min&&budget.pixels<=budget.max/2)
budget.max=budget.pixels=budget.min
room.adjust(100,20,false)
assert(room.checker)
for(let i=0;i<4;i++)room.adjust(100,3,false)
assert(!room.checker&&budget.pixels===budget.min)
console.log('Superseded drafts, checkerboard recovery, Native and full-density WASM film equality passed.')
