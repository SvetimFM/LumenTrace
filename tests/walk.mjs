import {strict as assert} from 'node:assert'
import {readFileSync as read} from 'node:fs'
import {barriers,move} from '../dist/walk.js'
import {dimensions,resolution} from '../dist/exposure.js'
import {engine,pack,develop} from '../dist/world.js'
import {attach,street,buildCity,moving} from '../dist/streets.js'
const grid=barriers(new Float32Array([1,4,0,0,5.5,4.5,0,1,2.5,4.5,15,1,0,0,0,0,0,0,0,0]))
let pos=[0,1.6,0]
move(grid,pos,10,5)
assert(Math.abs(pos[0]-2.66)<.01&&Math.abs(pos[2]-5)<.01,'stop and slide')
move(grid,pos,-6,-8);assert(pos[0]<0)
pos=[0,20,0];move(grid,pos,5,0);assert(Math.abs(pos[0]-5)<1e-6)
assert(move(grid,[309,1,0],4,0))
assert.deepEqual(dimensions(16/9,3840),[3840,2160])
assert.deepEqual(dimensions(9/16,3840),[2160,3840])
assert.equal(resolution({backend:'auto',gpu:{}},{side:0}).n,32)
assert.equal(resolution({backend:'cpu',gpu:{}},{side:0}).gpu,false)
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
let s=street('tokyo','Shibuya','2026-06-14',20.5)
let geo=buildCity(s)
e.upload(geo.static,null,read('dist/type.bin'))
const w=96,h=56
for(let i=0;i<12;i++){
 s.time+=.025
 const a=moving(s,geo,true),b=moving(s,geo)
 e.upload(null,a);e.set(pack(s));e.render(w,h,0,h,0,0)
 const f=e.pixels.slice(0,w*h*3)
 e.upload(null,b);e.render(w,h,0,h,0,0)
 const err=f.reduce((sum,x,j)=>sum+Math.abs(x-e.pixels[j]),0)/f.length
 assert(err<.005,'refit geometry drift')
 e.render(w,h,0,h,0,-1)
 assert(e.pixels.slice(0,f.length).every(x=>Number.isFinite(x)&&x>=0))
}
const full=e.batch(w,h,0,h,0,4)
const band=e.batch(w,h,6,14,0,4)
assert.deepEqual(full.subarray(6*w*3,20*w*3),band)
const img=(n,rows,y=0)=>{const f=new Uint8ClampedArray(rows*w*4);develop(f,n,w,rows,4,s,y,h,true);return f}
assert.deepEqual(img(full,h).subarray(7*w*4,19*w*4),img(band,14,6).subarray(w*4,13*w*4))
console.log('Wall contact, sliding, camera bounds, frame sizing, motion tree refits, capture band alignment and sensor seams passed.')
