import {checkActors} from './actor-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {History} from '../dist/temporal.js'
import {street,buildCity,attach,moving,cameraTree} from '../dist/streets.js'
import {pack,engine,filmScale,formats} from '../dist/world.js'
import {actors} from '../dist/actors.js'
import {summarize} from '../dist/walk-test.js'
import {points} from '../dist/sampling.js'
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const s=street('tokyo','Shibuya','2026-06-14',20.5),city=buildCity(s)
const history=new History(),device={},u=pack(s)
const step=(now,w=1920)=>history.write(u,s,w,1080,device,now)
assert.equal(step(0),false)
assert(Math.abs(u[1061]-filmScale(s,1920,1080))<.001)
const home=s.target.slice()
s.target[0]+=.075
assert(step(16))
assert(Math.abs(u[1058]-.075)<1e-6)
assert(!step(33,1280))
assert(!step(50))
// A pause does not make a still world look any different. Only a clock that
// ran on while no frame was drawn does.
assert(step(710))
s.time+=.1
assert(!step(1210))
s.time+=.9
assert(!step(1227))
// Falling rain is drawn over the memory. A street that gets wet is not.
u[60]=.8;s.time+=1/60
assert(step(1244),'Rain erased the memory of the street')
u[60]=.7;u[48]+=.004;s.time+=1/60
assert(step(1260))
u[48]+=.1
assert(!step(1277))
s.time-=1/30;u[60]=0;step(1293)
u[52]+=.02
assert(!step(1310))
s.yaw+=.45
assert(!step(1326))
s.target[2]+=5
assert(!step(1342))
s.target=home;s.yaw-=.45;s.time-=1
const jitter=[0,0]
for(let i=0;i<8;i++){step(1800+i*16);jitter[0]+=u[1034];jitter[1]+=u[1035]}
assert.deepEqual(jitter,[0,0])
const tiers=[],models=new Set(),clothes=new Set(),stuffs=new Set()
for(const dist of [6,44,136]){
 const groups=actors({...s,rain:1,target:[0,1.62,0]},1280)
 for(let i=0;i<52;i++){
   groups.walker(i*.01,dist,1.3,i/52,1.3)
   groups.car(i*.01,dist,.4,i/52,5,{kind:1+i%41,paint:1,paint2:1})
 }
 const a=groups.build()
 checkActors(a)
 tiers.push((a.length-a[1])/16)
 for(let j=4;j<4+8*a[0];j+=8){
   const k=a[j+7]
   assert(a[j+3]<=a[0]&&a[j+3]>(j-4)/8)
   if(k){
     // The rows of the hull table: vehicles come before clothes.
     if(a[k+3]===25)(a[k+11]<105?models:clothes).add(a[k+11])
     if(a[k+10]>=200)stuffs.add(a[k+10])
     for(let i=0;i<3;i++)assert(a[j+i]<=a[k+i]&&a[k+i]<=a[j+i+4])
     continue
   }
   for(let b=j+8;b<4+a[j+3]*8;b=4+a[b+3]*8)for(let i=0;i<3;i++){
     assert(a[j+i]<=a[b+i]&&a[j+i+4]>=a[b+i+4])
   }
 }
}
console.log(models.size,clothes.size,stuffs.size)
assert(models.size>=40);assert(clothes.size>=8);assert(stuffs.size>=12)
assert(tiers[0]>tiers[1]&&tiers[1]>tiers[2])
const result=summarize(Array.from({length:301},(_,i)=>({now:i*1000/60,w:1280})))
assert.equal(result.fps,60)
assert(Math.abs(result.p95-1000/60)<1e-6)
console.log('Projection, resets, motion vectors,',models.size,'vehicle bodies,',clothes.size,'cuts of clothes, LOD counts',tiers,'and walk timing passed')
if(process.argv[2]){
 const dir=process.argv[2],w=+process.argv[3],h=+process.argv[4],put=(name,a)=>write(dir+'/'+name,a)
 const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
 const atlas=read('dist/type.bin'),items=moving(s,city,true)
 e.upload(city.static,items,atlas);e.set(pack(s))
 put('static',cameraTree(city.static,s,formats[0],true));put('atlas',atlas)
 const rows=Array.from({length:Math.ceil(h/32)},(_,j)=>Buffer.from(e.batch(w,h,j*32,Math.min(32,h-j*32),0,16).buffer))
 put('truth',Buffer.concat(rows))
 history.clear()
 let transit=s.transit
 for(let i=0;i<21;i++){
   const t=Math.max(0,i-11)/60
   const view={...s,transit,target:[home[0]+t*.4,home[1],home[2]+t*1.8],yaw:s.yaw+.17*t,time:s.time+t}
   const p=pack(view),k=i===20?.625:1
   p.set([Math.round(w*k),Math.round(h*k),0,Math.round(h*k),0,1,1,1,0,0,0,1],1020)
   points(p,0,1)
   if(i>0)history.write(p,view,w,h,device,i*16)
   put('params'+i,p);put('moving'+i,moving(view,city,true))
   transit=view.transit
   if(i===19){
     e.upload(null,moving(view,city));e.set(pack(view))
     put('walktruth',Buffer.concat(Array.from({length:Math.ceil(h/32)},(_,j)=>Buffer.from(e.batch(w,h,j*32,Math.min(32,h-j*32),0,16).buffer))))
   }
 }
}

