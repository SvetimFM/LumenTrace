// The low-resolution motion gear is driven by measured frames. Run with
// node tests/fidelity.mjs. tests/fidelity.py executes real convergence rays.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {Darkroom} from '../dist/darkroom.js'
import {History} from '../dist/temporal.js'
import {engine,pack} from '../dist/world.js'
import {tree,street,attach} from '../dist/streets.js'
import {generateField,frameField} from '../dist/field.js'

attach('alpine',generateField('alpine',8322))
const base=frameField(street('alpine','Mirror Lake','2026-06-14',11.5),'alpine')
Object.assign(base,{seed:8322,weather:.18,wind:.65,rain:.12,pitch:-1.1,lens:52,shutter:1/1000})
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
e.upload(tree([]),tree([]),read('dist/type.bin'))
function render(s){
 e.set(pack(s))
 const rgb=e.batch(72,48,0,48,0,1)
 assert(rgb.every(v=>v>=0&&Number.isFinite(v)))
 return rgb
}
const mean=(a,b)=>a.reduce((sum,x,j)=>sum+Math.abs(x-b[j]),0)/a.length
const high=render({...base,target:[0,2500,0]})
const sky=render(base)
assert(mean(sky,high)>.018,'cloud volume must be below the high camera')
assert(mean(sky,render({...base,time:90}))>.01,'cloud advection')
const target=base.target.slice();target[0]-=192
const rebased={...base,target,key:'alpine/8322/192/0',ox:192}
assert(mean(sky,render(rebased))<1e-5,'weather seam')
const hist=new History(),device={}
assert(!hist.write(pack(base),base,960,720,device,0))
const packet=pack(rebased)
assert(hist.write(packet,rebased,960,720,device,16))
assert(Math.hypot(...packet.slice(1058,1061))<1e-6)
assert(!hist.write(packet,{...rebased,seed:3000},960,720,device,32))

// Wind is geometric. It changes the ray intersection, not just the color.
const cluster=[0,2,1.5,9,1.12,.36,1.12,1,0,.725,120,100.232,0,0,0,1]
e.upload(tree([cluster]))
function rays(wind,time){
 e.set(pack({...base,target:[0,1.6,0],pitch:-.25,yaw:0,wind,time}))
 return Array.from({length:64*40},(_,i)=>e.pick(i%64+.5,Math.floor(i/64)+.5,64,40)[1])
}
assert.deepEqual(rays(0,0),rays(0,.22))
const still=rays(1,0),gust=rays(1,.22)
assert(gust.filter((d,i)=>Math.abs(still[i]-d)>1e-5).length>40)

const room=Object.assign(new Darkroom({getContext:()=>({})},()=>{}),{
 detail:'detail',target:60,reconstruct:true,displaySide:1920,detailFloor:922,floor:922,gpuSpeed:922
})
for(let i=0;i<12;i++)room.adjust(room.gpuSpeed,38,true)
assert(room.relief&&room.gpuSpeed<922)
room.floor=557
for(let i=0;i<90;i++)room.adjust(room.gpuSpeed,5,true)
assert(!room.relief&&room.gpuSpeed>922)
room.detail='native'
const size=room.gpuSpeed
for(let i=0;i<24;i++)room.adjust(size,50,true)
assert.equal(room.gpuSpeed,size)
console.log('Cloud parallax, advection, origin shifts, wind geometry, sustained overload and recovery passed.')
