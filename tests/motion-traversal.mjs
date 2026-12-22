// Compare threaded motion traversal with a flat list of the same leaves.
// Preserve exact sample values, chart bytes, leaf order and absolute IDs.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {street,attach,buildCity,moving} from '../dist/streets.js'
import {checkActors} from './actor-fixture.mjs'

function ungroup(a){
 const n=(a.length-a[1])/16,shift=8*(a[0]-n)
 const flat=new Float32Array(a.length-shift)
 flat[0]=n;flat[1]=a[1]-shift
 flat.set(a.subarray(4+a[0]*8),4+n*8)
 let dst=4
 for(let j=4;j<4+8*a[0];j+=8)if(a[j+7]){
   flat.set(a.subarray(j,j+8),dst)
   flat[dst+3]=1+(dst-4)/8
   flat[dst+7]-=shift
   dst+=8
 }
 assert.equal(dst,4+8*n)
 return flat
}
const lens=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const atlas=read('dist/type.bin'),w=40,h=24
let rays=0,binary=0,compact=0
for(const key of ['seattle','tokyo','nyc']){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const s=street(key,key),city=buildCity(s)
 for(const [t,quick] of [[0,true],[1.42,false],[3.21,true]]){
   s.time=t;s.yaw+=.11;s.shutter=.03
   const a=moving(s,city,quick,3840)
   checkActors(a)
   const n=(a.length-a[1])/16
   assert(a[0]<(2*n-1)*.95,'redundant motion bounds on '+key)
   const raw=ungroup(a)
   const energy=packet=>{
     lens.upload(city.static,packet,atlas)
     lens.set(pack(s))
     if(!quick)return lens.batch(w,h,0,h,0,3).slice()
     lens.render(w,h,0,h,0,0)
     return lens.pixels.slice(0,w*h*3)
   }
   assert.deepEqual(energy(a),energy(raw))
   rays+=w*h*(quick?1:3);compact+=a[0];binary+=2*n-1
 }
}
console.log({binary,compact,rays})
