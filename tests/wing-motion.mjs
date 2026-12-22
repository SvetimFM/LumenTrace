import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {street,attach} from '../dist/streets.js'
import {resolveBounces,resolveChecker} from '../dist/antialias.js'
import {membrane} from './wing-motion-fixture.mjs'

attach('probe',{lat:47.6,lon:-122.34,buildings:[],roads:[]})
const scene=street('probe','Wing','2026-06-14',13,0,false)
const w=24,h=16,atlas=readFileSync('dist/type.bin')
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(readFileSync('dist/'+name+'.wasm')))
 function change(limit,quick){
   function image(theme){
     const {geometry,dynamic,params}=membrane({params:pack(scene)},theme,limit)
     lens.upload(geometry,dynamic,atlas)
     lens.set(params)
     const n=quick?1:256
     if(quick)lens.render(w,h,0,h,0,0)
     const values=quick?lens.pixels.slice(0,w*h*3):lens.batch(w,h,0,h,0,n)
     return values.map(x=>x/n)
   }
   const red=image(1),yellow=image(2),mean=[0,0,0]
   for(let i=0;i<red.length;i++)mean[i%3]+=(red[i]-yellow[i])/(w*h)
   return mean
 }
 // Check all strip phases. Reuse the WASM output buffer after a
 // different film and reverse the order in which strips complete.
 const frame=membrane({params:pack(scene)})
 const {geometry,dynamic,params}=frame
 lens.upload(geometry,dynamic,atlas)
 lens.set(params)
 const clean=lens.batch(w,h,0,h,0,8)
 function draw(block,quality){
   const rgb=new Float32Array(w*h*3),tags=rgb.slice()
   for(let end=h;end>0;end-=block){
     const y=Math.max(0,end-block),rows=end-y,n=3*w*rows
     lens.render(w,h,y,rows,0,quality)
     rgb.set(lens.pixels.subarray(0,n),3*w*y)
     tags.set(lens.pixels.subarray(n,2*n),3*w*y)
   }
   let samples=0
   for(let i=0;i<w*h;i++){
     if(quality===0||!(((i%w)+Math.floor(i/w))&1)){
       assert(tags[3*i]<0)
       samples++
     }else assert.equal(tags[3*i],0)
   }
   assert.equal(samples,quality===0?w*h:w*h/2)
   resolveBounces(rgb,tags,w,h)
   if(quality<0)resolveChecker(rgb,w,h)
   return rgb
 }
 for(const q of [0,-1]){
   const full=draw(h,q)
   assert(full.every(v=>v>=0&&Number.isFinite(v)))
   for(const block of [1,3,7])assert.deepEqual(draw(block,q),full)
 }
 assert.deepEqual(lens.batch(w,h,0,h,0,8),clean)
 const reference=change(1,false),moving=change(1,true)
 console.log(name,{reference,moving})
 assert(reference[0]>1&&reference[1]<-.2)
 assert.deepEqual(change(0,true),[0,0,0])
 for(let i=0;i<3;i++)assert(Math.abs(moving[i]-reference[i])<.06*Math.abs(reference[i]),'Motion transmission drift')
}
