// Every participant owns geometry, even when the projected detail of
// nearer vehicles has exhausted the old 5,600-part allocation.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {street,attach,buildCity,moving} from '../dist/streets.js'
import {actors} from '../dist/actors.js'
import {tagActor} from '../dist/actor-id.js'
import {engine,pack} from '../dist/world.js'
import {vehicles} from '../dist/vehicles.js'
import {checkActors} from './actor-fixture.mjs'

const atlas=read('dist/type.bin')
const lenses=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm'))))
const keyOf=a=>a.seed+':'+(+a.car)
let total=0,missing=0,peak=0
for(const key of ['seattle','tokyo','nyc','paris','london','venice']){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const s=street(key,key),city=buildCity(s)
 for(const [lens,dense] of [[24,false],[140,false],[500,true],[20,true]]){
   s.lens=lens
   if(dense)s.people=s.traffic=1.5
   const packet=moving(s,city,false,3840)
   checkActors(packet)
   const owners=new Map()
   for(let i=packet[1];i<packet.length;i+=16){
     const h=[]
     tagActor(packet,h,i)
     if(!h.actor)continue
     const k=h.actor[0]+':'+h.actor[1]
     owners.set(k,1+(owners.get(k)??0))
   }
   const absent=city.population.filter(a=>!owners.has(keyOf(a)))
   missing+=absent.length
   total+=city.population.length
   peak=Math.max(peak,packet.byteLength)
   if(absent.length)console.log({key,lens,absent:absent.length,simulated:city.population.length})
   for(const a of city.population)if(owners.has(keyOf(a))){
     // A rowing boat is a hull and whoever stands in it.
     assert(owners.get(keyOf(a))>=(a.car?vehicles[a.kind].plan==='boat'?5:7:4),'missing head or lights')
   }
   if(!dense)continue
   for(const camera of lenses){
     assert(camera.pixels.buffer.byteLength<=56*1024**2)
     camera.upload(city.static,packet,atlas)
     camera.set(pack(s))
     assert(camera.batch(16,9,0,9,0,1).every(Number.isFinite))
   }
 }
}
console.log({total,missing,peak})
assert.equal(missing,0,'simulation participants missing from the optical hierarchy')

// Stress the capacity policy independently of the currently shipped maps.
// The tracked car and nearby traffic must retain the exact high-resolution parts
// used in a small crowd, even with a large queue in another district.
{
 const s=street('seattle','Seattle')
 s.lens=260
 const city=buildCity(s)
 const population=Array.from({length:1800},(_,i)=>({
   car:true,x:2.5*(i%40),z:4+6.2*Math.floor(i/40),angle:.02*i,seed:(1+i)/1801,
   speed:5,cruise:6,w:1.01,l:2.18
 }))
 const selected=population.at(-1)
 s.observedSite={actor:[selected.seed,1,0,0]}
 const profile=group=>{
   const data=actors(s,3840,false,city).build(group)
   checkActors(data)
   const ids=new Set()
   const target=[]
   for(let k=data[1];k<data.length;k+=16){
     const hit={}
     tagActor(data,hit,k)
     if(!hit.actor)continue
     ids.add(hit.actor[0])
     if(hit.actor[0]===selected.seed)target.push(...data.subarray(k,k+16))
   }
   assert.equal(ids.size,group.length,'omitted remote vehicle')
   return target
 }
 const full=profile([selected]),busy=profile(population)
 console.log('Tracked parts under load',busy.length/16,full.length/16)
 assert(full.length>16*20)
 assert(full.length===busy.length&&full.every((x,i)=>x===busy[i]),'crowd replaced the tracked car')
}
