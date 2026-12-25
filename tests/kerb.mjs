// Hands stay on what they push while a kerb is between the two: the pram is already
// down in the road and whoever pushes it still stands on the pavement, or the other way
// round. In the cities that is a matter of chance, here it happens to everybody.
import assert from 'node:assert/strict'
import {actorPose} from '../dist/actors.js'
import {fistOf} from '../dist/people.js'
import {outings,farOf} from '../dist/company.js'
import {vehicles,vehicleId,templateOf} from '../dist/vehicles.js'
const {hypot,max,min}=Math,KERB=.124
let hands=0,worst=0,where=''
for(const w of outings){
 const kind=w.cart&&vehicleId(w.cart),row=w.cart&&vehicles[kind]
 if(!row?.hold||row.seat||row.pull)continue
 const T=templateOf(kind),bars=[...Array(T.n).keys()].filter(i=>T.q[16*i+3]===24)
 for(let n=0;n<16;n++)for(const speed of [0,1.2])for(const [here,there] of [[0,0],[KERB,0],[0,KERB]])for(const time of [12,12.4]){
   // The pavement ends halfway between them. Everybody walks along z.
   const edge=farOf(w)/2,s={time,rain:0,seed:n}
   const a={id:n+1,x:0,z:0,angle:0,aim:0,speed,vx:0,vz:speed,seed:(n*.6180339887)%1,climate:'mild',cartKind:kind,at:0,
     route:{with:w,role:w.role?.trim()},ground:(x,z)=>z<edge?here:there}
   const {origin:[X,,Z],basis:[[C,,S]]}=actorPose(s,a,0)
   const fists=[0,1].map(j=>{const p=[0,0,0];fistOf(j,p);return [X+p[0]*C-p[2]*S,p[1],Z+p[0]*S+p[2]*C]})
   const poses=bars.map(i=>actorPose(s,a,1001+i))
   for(const j of [0,1])if(row.hold[j]){
     let off=9
     for(const [k,i] of bars.entries()){
       const {origin:o,basis}=poses[k],way=T.q[16*i+11]&3,axis=basis[way===1?0:way===2?2:1],h=T.q[16*i+5]
       const d=fists[j].map((v,k)=>v-o[k]),on=max(-h,min(h,d.reduce((n,v,k)=>n+v*axis[k],0)))
       off=min(off,hypot(...d.map((v,k)=>v-on*axis[k])))
     }
     hands++
     if(off>worst){worst=off;where=`${w.name}, person ${n}, ${speed} m/s, the person ${here} m and the wheels ${there} m high`}
   }
 }
}
console.log(`${hands} hands on a bar, the worst is ${(100*worst).toFixed(1)} cm beside it (${where})`)
assert(hands>300&&worst<.02,`a hand is ${(100*worst).toFixed(1)} cm from the bar: ${where}`)
