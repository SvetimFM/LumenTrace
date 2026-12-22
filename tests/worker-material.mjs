// Follow a real worker message sequence. Typed-array copies lose host
// properties. A separately posted texture must bind after the BVH, even
// when the preceding camera was using that storage for terrain or silk.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine,generate} from '../dist/world.js'
import {earthMasks} from '../dist/earth-masks.js'
import {readPortrait} from '../dist/subjects.js'
import {syncWorker} from '../dist/residency.js'
import {sceneFrame} from '../dist/scene-frame.js'

readPortrait(readFileSync('dist/portrait.glb').buffer)
globalThis.onmessage=null
let output
globalThis.postMessage=m=>output=m
await import('../dist/trace-worker.js')
const module=new WebAssembly.Module(readFileSync('dist/lens.wasm'))
const worker={postMessage(data){onmessage({data:structuredClone(data)})}}
worker.postMessage({module})
const w=64,h=36,scene=generate(8,8322)
let rev=0
const reference=engine(module)
function render(texture){
 const {geometry,dynamic,params}=sceneFrame(scene,{portrait:texture,aspect:w/h})
 reference.upload(geometry,dynamic)
 reference.set(params)
 const target=reference.batch(w,h,0,h,0,4)
 syncWorker(worker,geometry,dynamic)
 worker.postMessage({rev:++rev,pack:params,special:true,w,h,y:0,rows:h,sample:0,batch:4})
 const error=target.reduce((sum,v,i)=>sum+Math.abs(v-output.pixels[i]),0)/target.length
 console.log('Portrait binding',rev,error)
 assert.equal(error,0)
 return target
}
const skin=new Uint8Array(4194304).fill(195),neg=new Uint8Array(4194304).fill(32)
const a=render(skin)
const b=render(neg)
assert.notDeepEqual(a,b)
syncWorker(worker,{source:new Float32Array(4),planet:{atlas:earthMasks()}},null)
assert.deepEqual(a,render(skin))
assert.deepEqual(a,render(skin))
