// Run the real optics preview worker on a simulated asynchronous message port.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {previewKit} from '../dist/kit.js'
import {engine,pack,develop} from '../dist/world.js'
import {attach,street,buildCity,moving} from '../dist/streets.js'
const module=new WebAssembly.Module(read('dist/lens.wasm')),atlas=read('dist/type.bin')
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const scene=street('tokyo','Shibuya','2026-06-14',20.5)
const city=buildCity(scene),geo=city.static,dynamic=moving(scene,city,true)
const room={geometry:geo,dynamic,previewAssets:{module,atlas}}
let port,preview,exposed=false
const packets=[],frames=[]
const dialog=new EventTarget(),note={},canvas={isConnected:true,
 getContext:()=>({putImageData:p=>{preview=p;frames.push(p.w)}}),classList:{add:name=>exposed=name==='exposed'}}
globalThis.document={getElementById:id=>({dialog,kitFrame:canvas,kitWait:note})[id]}
globalThis.ImageData=class{constructor(data,w,h){Object.assign(this,{data,w,h})}}
globalThis.onmessage=null
globalThis.postMessage=data=>queueMicrotask(()=>port.onmessage({data}))
await import('../dist/kit-worker.js')
globalThis.Worker=class{
 constructor(){port=this}
 postMessage(m,transfer){
   const data=structuredClone(m,{transfer})
   packets.push(data);queueMicrotask(()=>globalThis.onmessage({data}))
 }
 terminate(){port=null}
}
async function wait(goal){
 const t=performance.now()
 while(!goal()){
   if(performance.now()-t>10000)throw Error('Kit worker timed out')
   await new Promise(ok=>setTimeout(ok,5))
 }
}
previewKit(room,scene)
scene.lens=50;previewKit(room,scene)
scene.lens=2400;previewKit(room,scene)
await wait(()=>preview?.w===432)
assert(exposed&&note.hidden)
assert.deepEqual(frames,[156,432])
assert.equal(packets.filter(p=>p.module&&p.atlas&&p.geo&&p.dynamic).length,1)
assert.equal(packets.filter(p=>p.cancel).length,1)
assert.equal(packets.filter(p=>p.params).length,2)
const last=packets.at(-1)
assert.equal(last.params[33],2400)
assert(!last.module&&!last.geo&&!last.atlas&&!last.dynamic)
const ref=engine(module)
ref.upload(geo,dynamic,atlas)
ref.set(pack(scene))
const {w,h,data}=preview
ref.render(w,h,0,h,0,0)
const rgba=new Uint8ClampedArray(w*h*4)
develop(rgba,ref.pixels,w,h,1,scene,0,h,false,true)
assert.deepEqual(data,rgba)
dialog.dispatchEvent(new Event('close'))
assert.equal(port,null)
console.log('Kit preview: cancellation, latest zoom, resident geometry, stripe equality and cleanup passed.')
