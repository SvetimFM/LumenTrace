// Compare display reconstruction in linear light. Reference rays start
// after the tested sequence. None of these estimates touch the negative.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {engine,generate,reconstruct,windowPreview} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {windowFields} from '../dist/window-frame.js'

const camera=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const atlas=read('dist/type.bin')
const w=128,h=72,n=8,m=240
const setup=generate(13,13130)
const scene={...setup,lightField:3}
const line=new Float32Array(3*w*h)
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const j=3*(y*w+x)
 line.fill(x===y||x===45||x>98?n:0,j,j+3)
}
const view=windowPreview(line,w,h,n,scene)
const at=x=>view[3*(w*7+x)]/n
assert(at(7)>.9&&at(45)>.95&&at(98)<.01&&at(99)>.99)
assert.equal(windowPreview(line,w,h,n,{...scene,focus:999}),null)
// Rain Glass opens on a live canyon. The three studio presets are
// explicit here so a change of default cannot invalidate this control.
for(const lightField of [0,1,2]){
 assert(windowPreview(line,w,h,n,{...setup,lightField})===null)
}
assert.equal(windowPreview(line,w,h,48,scene),null)

let total=0,prior=0
for(const [index,id] of windowFields.entries()){
 const s={...setup,lightField:3+index}
 const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h})
 camera.upload(geometry,dynamic,atlas)
 camera.set(params)
 const frame=camera.batch(w,h,0,h,0,n),snapshot=frame.slice()
 const reference=camera.batch(w,h,0,h,16,m)
 const error=a=>a.reduce((sum,v,j)=>sum+Math.abs(v/n-reference[j]/m),0)/a.length
 const before=error(reconstruct(frame,w,h,n,s))
 const filtered=windowPreview(frame,w,h,n,s,frame)
 assert.deepEqual(frame,snapshot)
 const scratch=new Float32Array(frame.length)
 assert.equal(windowPreview(frame,w,h,n,s,scratch),scratch)
 assert.deepEqual(filtered,scratch)
 const after=error(filtered)
 console.log(id,{before,after})
 assert(after<before)
 prior+=before
 total+=after
}
console.log('Mean absolute linear RGB error at 8 spp vs 240 spp',prior/windowFields.length,total/windowFields.length)
assert(total<.92*prior)
