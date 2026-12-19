// Run the real WASM tracer while a cold WebGPU driver holds the shutter.
// A draft remains the last complete frame until the dense image is ready.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {Darkroom} from '../dist/darkroom.js'
import {capture,resolution} from '../dist/exposure.js'
import {deviceProfile,cpuFilm} from '../dist/device.js'
import {engine,generate} from '../dist/world.js'

globalThis.devicePixelRatio=1
globalThis.ImageData=class{constructor(w,h){this.data=new Uint8ClampedArray(w*h*4)}}
globalThis.document={createElement:()=>({getContext:()=>({putImageData(){}})})}
globalThis.onmessage=null
await import('../dist/trace-worker.js')
const queue=[],bands=[],displays=[]
const worker={postMessage(m,transfer=[]){queue.push(structuredClone(m,{transfer}))}}
const width=790,height=260
const canvas={clientWidth:width,clientHeight:height,getContext:()=>({
  drawImage(tmp,x,y,w,h){displays.push([tmp.width,w,h])},
  putImageData(image,x,y,left,top,w,h){
    if(top===undefined)return
    assert.equal(room.output.quality,0)
    assert.equal(room.pendingFrame.n,0)
    assert.equal(room.pendingFrame.scan.ready.subarray(top,top+h).every(Boolean),true)
    assert.equal(image.data[4*top*w+3],255)
    bands.push([top,top+h])
  }
})}
const room=Object.assign(new Darkroom(canvas,()=>{}),{
  detail:'detail',live:{hidden:true},team:[worker],workerBudget:1,still:1,target:60,
  profile:deviceProfile({hardwareConcurrency:12,deviceMemory:8},{},false)
})
globalThis.postMessage=data=>room.complete(worker,data)
function advance(){
  assert(queue.length)
  if(room.pendingFrame?.scan)room.pendingFrame.scan.stamp=-Infinity
  onmessage({data:queue.shift()})
}
const module=new WebAssembly.Module(read('dist/lens.wasm')),atlas=read('dist/type.bin')
worker.postMessage({module,atlas})
const cold=new Promise(()=>{})
room.gpu={canPresent:true,compiling:()=>cold}
const scene=generate(7,7707)
room.update(scene,true)
const cancel=new AbortController(),reports=[]
const shot=capture(room,{n:1},cancel.signal,r=>reports.push(r.status))
assert(room.exporting)
assert.equal(reports[0],'Compiling WebGPU')
while(!bands.length)advance()
assert(room.remaining>0)
assert.equal(room.output.w,416)
assert.deepEqual(displays,[[416,width,height]])
assert(bands.some(([a,b])=>a<=height/2&&b>=height/2))
cancel.abort()
await assert.rejects(shot,{name:'AbortError'})
assert(!room.exporting)

// Supersede the partially revealed image with a new lens and focus plane.
// Repainting WB should preserve all completed rows of the new image.
room.backend='cpu'
room.update({...scene,lens:86,focus:20.26})
while(displays.length<2)advance()
room.update({...room.scene,wb:6200},false,true)
while(queue.length)advance()
assert.equal(displays.length,3)
assert(!room.busy)
assert.equal(room.output.quality,1)
assert.equal(room.output.n,1)
const ref=engine(module)
ref.upload(room.geometry,room.dynamic,atlas)
ref.set(room.packed)
for(let y=0;y<height;y+=20){
  const h=Math.min(height-y,20)
  assert.deepEqual(room.output.sum.subarray(3*width*y,3*width*(y+h)),ref.batch(width,height,y,h,0,1))
}

// Larger settled film only for capable desktops. Keep the shutter defaults.
canvas.clientWidth=2558;canvas.clientHeight=1036
room.update(scene)
assert(room.full>2200)
assert.equal(resolution(room,{}).side,1050)
assert.equal(cpuFilm(room.profile,true).area,864000)
assert.equal(cpuFilm(deviceProfile({hardwareConcurrency:4,deviceMemory:2},{},true)).area,320000)
console.log('Centre-first WASM refinement, cancellation during GPU compilation and changed-focus film verified.')

// Changing inspection after the approach has stopped keeps the eye and
// physical lens fixed. Both the still and walking hierarchies must refresh.
const {attach,street}=await import('../dist/streets.js')
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const city=street('tokyo','Tokyo','2026-06-14',13)
const cache=Object.assign(new Darkroom(canvas,()=>{}),{
 detail:'detail',live:{hidden:true},backend:'cpu',start(){}
})
city.optic=0
city.inspect={point:city.target.slice(),ratio:7,deep:true}
cache.update(city)
const key=cache.primaryKey,actors=cache.actorsKey
city.inspect.ratio=7.01
cache.update(city)
assert.notEqual(cache.primaryKey,key)
assert.notEqual(cache.actorsKey,actors)
cache.update(city,true)
const cone=cache.cone.key
city.inspect.deep=false
cache.update(city,true)
assert.notEqual(cache.cone.key,cone)
console.log('Inspection projection and aperture invalidate the correct camera caches.')

// Hand over exactly once after compilation. A cold shader failure should
// take the existing WASM fallback, without starting a second GPU exposure.
for(const success of [true,false]){
  const signal=new AbortController(),state=[]
  const shotRoom={
    scene,aspect:width/height,geometry:room.geometry,packed:room.packed,
    rev:0,team:[{}],gpu:{
      compiling:()=>success?Promise.resolve({}):Promise.reject(Error('cold failure')),
      photo(){
        state.push('photo')
        signal.abort()
        return {dispose(){state.push('disposed')}}
      }
    },
    lock(held){state.push(held?'held':'locked')},
    unlock(){state.push('unlocked')},
    feedback(){},
    async request(){return {prepared:{}}},
    ensureWorkers(){state.push('unexpected fallback work')}
  }
  const shot=capture(shotRoom,{n:1},signal.signal,r=>{
    if(r.backend==='WASM'){state.push('fallback');signal.abort()}
  })
  await assert.rejects(shot,{name:'AbortError'})
  assert.deepEqual(state,success?
    ['held','locked','photo','disposed','unlocked']:['held','locked','fallback','unlocked'])
  assert.equal(!!shotRoom.photoFailed,!success)
}
console.log('Warm GPU handoff and cold shader failure fall back or cancel cleanly.')
