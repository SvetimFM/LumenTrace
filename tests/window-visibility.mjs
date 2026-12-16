// Exercise the camera-to-pane visibility shortcut through the shipping WASM.
// Optional timing comparison against a matching older binary:
// BASE=/tmp/before.wasm node tests/window-visibility.mjs
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {tree} from '../dist/streets.js'

const atlas=read('dist/type.bin')
const make=file=>engine(new WebAssembly.Module(read(file)))
const simd=make('dist/lens.wasm'),scalar=make('dist/lens-scalar.wasm')
const reference=process.env.BASE&&make(process.env.BASE)
const camera=generate(13,13130)
const empty=tree([])
const lamp=(x,z,vx=0)=>[x,2,z,13,.09,.12,.01,1,0,0,1,0,vx,0,0,0]
const {geometry,params}=sceneFrame({...camera,lightField:3,sheet:0,density:0,shutter:1},{bounces:0})
params.set([0,2,0,1,0,1,0],334)
params[53]=0
for(const e of [simd,scalar]){
 // The foreground emitter is the only bright signal at zero bounces.
 // Change just the geometry between renders. A cached clearance flag
 // surviving an upload would cause the second render to miss it.
 e.set(params)
 function shoot(source,dynamic){
   e.upload({...geometry,source},dynamic,atlas)
   const f=e.batch(16,12,0,12,0,32)
   return f.reduce((a,x,i)=>a+(i%3?0:x),0)/(16*12*32)
 }
 const clear=shoot(empty,empty)
 const occluder=tree([lamp(0,-.1)])
 const blocked=shoot(occluder,empty)
 assert(clear<.01&&blocked>11)
 assert.equal(shoot(empty,occluder),blocked)
 assert.equal(shoot(empty,empty),clear)
 // At shutter centre the entire leaf is outside the half-metre box.
 // During exposure it crosses the axis for about 0.18 / 1.6 seconds.
 const actor=tree([lamp(.65,-.1,1.6)],1)
 assert(actor[4]<0)
 const crossing=shoot(empty,actor)
 assert(crossing>1&&crossing<1.7)
 // A primary-only traversal tree stores offsets into the original array.
 const split=new Float32Array(occluder.length+12)
 split.set(occluder)
 split[0]=0
 split[2]=occluder.length
 split.set(occluder.subarray(0,12),occluder.length)
 assert.equal(shoot(split,empty),blocked)
 // Even with an empty box the pupil itself may be outside it.
 const far=params.slice()
 far[29]=.9
 e.set(far)
 assert(shoot(tree([lamp(0,-.66)]),empty)>11)
 // A ray outside the finite glass must continue into the district.
 const outside=params.slice()
 outside[30]=.2
 e.set(outside)
 assert(shoot(tree([lamp(.2,.7)]),empty)>11)
 console.log('Mean red, empty / blocked / shutter crossing',clear,blocked,crossing)
}

// Force ordinary traversal without changing any primitives or ray samples:
// expand the bounds on the leftmost branch to contain the pane anchor.
function expanded(dynamic,anchor){
 const b=dynamic.slice()
 assert(b[0]>0)
 for(let j=4;j<4+8*b[0];j+=8){
   for(let k=0;k<3;k++){
     b[j+k]=Math.min(b[j+k],anchor[k])
     b[j+k+4]=Math.max(b[j+k+4],anchor[k])
   }
   if(b[j+7])return b
 }
 throw Error('Missing moving leaf')
}
for(const lightField of [3,4,5,6]){
 const s={...camera,lightField}
 for(const spectral of [false,true]){
   const {geometry,dynamic,params}=sceneFrame(s,{spectral})
   const padded=expanded(dynamic,params.subarray(334,337))
   for(const e of [simd,scalar]){
     e.set(params)
     e.upload(geometry,dynamic,atlas)
     const film=e.batch(40,24,0,24,11,4)
     e.render(40,24,0,24,0,-1)
     const preview=e.pixels.slice(0,film.length)
     e.upload(geometry,padded,atlas)
     assert.deepEqual(e.batch(40,24,0,24,11,4),film)
     e.render(40,24,0,24,0,-1)
     assert.deepEqual(e.pixels.slice(0,film.length),preview)
   }
 }
 if(reference){
   const {geometry,dynamic,params}=sceneFrame(s,{aspect:16/9})
   const pair=[reference,simd],ms=[[],[]]
   for(const e of pair){
     e.upload(geometry,dynamic,atlas)
     e.set(params)
     e.batch(96,54,0,54,0,2)
   }
   for(let i=0;i<10;i++){
     const films=[]
     for(const j of [i%2,1-i%2]){
       const t=performance.now()
       films[j]=pair[j].batch(96,54,0,54,8*i,8)
       ms[j].push(performance.now()-t)
     }
     assert.deepEqual(...films)
   }
   console.log(lightField,'median ms before / after',ms.map(a=>{
     a.sort((a,b)=>a-b)
     return (a[4]+a[5])/2
   }))
 }
}
console.log('Matched visibility in RGB, spectral and checkerboard renders')
