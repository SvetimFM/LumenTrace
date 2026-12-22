// Collapsing a redundant bound must keep every leaf, the exact solid
// order used to break ties, and the full off-camera traversal. Compare
// primary rays to the unculled tree and compare every scattering order.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,formats,pack} from '../dist/world.js'
import * as streets from '../dist/streets.js'

const {attach,buildCity,cameraTree,street,tree}=streets
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const atlas=read('dist/type.bin'),w=64,h=36
let binary=0,compact=0,rays=0
for(const key of ['seattle','tokyo','nyc','paris']){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const s=street(key,key)
 const city=buildCity(s),blocks=city.static
 const n=(blocks.length-blocks[1])/16
 assert.equal(n,city.instances.length)
 assert(blocks[0]<.98*(2*n-1),'redundant binary bounds on '+key)
 const solids=Array.from({length:n},(_,i)=>blocks.slice(blocks[1]+16*i,blocks[1]+16*i+16))
 const ref=tree(solids,0,true)
 const full=streets.compactDistrict(ref.slice())
 assert.deepEqual(full.subarray(full[1]),ref.subarray(ref[1]))
 let count=0
 for(let j=4;j<full[1];j+=8){
   assert(full[j+3]>(j-4)/8&&full[j+3]<=full[0])
   if(full[j+7])assert.equal(full[j+7],full[1]+16*count++)
 }
 assert.equal(count,n)
 compact+=full[0];binary+=ref[0]
 const render=(data,preview)=>{
   lens.upload(data,tree([]),atlas)
   lens.set(pack(s))
   if(!preview)return lens.batch(w,h,0,h,0,4).slice()
   lens.render(w,h,0,h,0,0)
   return lens.pixels.slice(0,w*h*3)
 }
 for(const [yaw,lensMM,preview] of [[.05,6,true],[-.2,24,false],[1.23,85,false],[2.4,280,true]]){
   s.lens=lensMM;s.yaw+=yaw
   const view=cameraTree(full,s,formats[s.sensor||0],preview,true)
   const before=render(ref,preview)
   assert.deepEqual(render(full,preview),before)
   assert.deepEqual(render(view,preview),before)
   const pick=(b,x,y)=>{lens.upload(b,tree([]));lens.set(pack(s));return lens.pick(x,y,w,h)}
   for(const [x,y] of [[9,19],[42,11],[54,21]])assert.deepEqual(pick(view,x,y),pick(ref,x,y))
   rays+=w*h*(preview?1:4)
 }
}
console.log({binary,compact,rays})
assert(compact<.94*binary)
