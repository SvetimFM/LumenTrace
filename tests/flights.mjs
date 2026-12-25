// A helicopter now and then: a function of the clock, over every roof, and it comes from
// beyond the last ray.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unpack} from '../dist/facts.js'
import {flightOf,flightsAt,SLOT,SPEED} from '../dist/flights.js'
import {vehicleId,templateOf,setVehicle,movesOf} from '../dist/vehicles.js'
import {inside} from '../dist/mapdata.js'
const {hypot,abs}=Math
if(vehicleId('helicopter')<0){console.log('Flights: no helicopter among the vehicles yet');process.exit()}
const load=name=>unpack(JSON.parse(readFileSync(new URL('../dist/locations/'+name+'.json',import.meta.url))))
let seen=0,slots=0
for(const name of ['nyc','tokyo','paris']){
 const g=load(name),again=load(name)
 for(let slot=0;slot<12;slot++){
   slots++
   const f=flightOf(g,slot);if(!f)continue
   seen++
   let last=null
   for(let t=slot*SLOT;t<(slot+1)*SLOT;t+=2){
     const [a]=flightsAt(g,{time:t})
     if(!a){if(last)assert(hypot(last.x,last.z)>1300,name+': gone in the picture');last=null;continue}
     if(!last)assert(hypot(a.x,a.z)>1300,name+': begins in the picture')
     else assert(abs(hypot(a.x-last.x,a.z-last.z)-2*SPEED)<1e-6,name+': a jump')
     for(const [h,p] of g.buildings)if(h>a.lift-20)assert(!inside(a.x,a.z,p),name+': into a tower')
     last={...a}
   }
   assert.deepEqual({...flightOf(again,slot)},{...f},name+': another one after a seek')
 }
 assert.equal(flightsAt(g,{time:100,hour:3}).length,0)
}
assert(seen>.4*slots&&seen<slots,seen+' of '+slots)
// A blade smears along the way that it goes, unless that is a good part of a round.
{
 const t=templateOf(vehicleId('helicopter'),'fr',-1),{rotor}=t.row.turning,dt=1e-4
 const draw=(time,shutter)=>{const out=new Float32Array(16*900),n=setVehicle(out,0,t,2,{x:0,z:0,c:.6,d:.8},{paint:1,paint2:1,way:0,steer:0,turn:0,beacon:0,moves:movesOf(t.row,time,.3),shutter});return Array.from({length:n},(_,i)=>[...out.subarray(16*i,16*i+16)])}
 const a=draw(1,1/125),b=draw(1+dt,1/125),long=draw(1,.25);let blades=0
 for(const [i,q] of a.entries()){
   if(hypot(q[12],q[13])<1)continue
   blades++
   const go=[b[i][0]-q[0],b[i][2]-q[2]].map(v=>v/dt),fast=hypot(q[12],q[13])
   assert(hypot(go[0]-q[12],go[1]-q[13])<.02*fast,'a blade goes another way than it smears')
   assert(abs(hypot(long[i][12],long[i][13])*.25-.9*fast/rotor)<1e-3,'a blade leaves its round')
 }
 assert(blades>=3,blades+' blades smear')
}
console.log(`Flights: ${seen} in ${slots*SLOT/60} minutes, none lower than the roofs`)
