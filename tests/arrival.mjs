// Whoever walks up to a door gets another city from the worker, with the room
// behind it. What the page itself has to do then is less than three frames of
// work: it reads the message, finds the addresses, sorts what moves and packs
// the first picture. And no city is larger than the buffers that hold it.
// From across a street the rooms take less: their picture shrinks with the
// square of the distance, and so does what may be spent on them.
import assert from 'node:assert/strict'
import {street,buildCity} from '../dist/streets.js'
import {districtViews} from '../dist/district-views.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {outOf} from '../dist/premises.js'
import {roomsOf,cityAround} from './rooms-fixture.mjs'
import {sceneWords,cityLimit,actorLimit} from '../dist/budget.js'
const {hypot,max,min}=Math
const LIMIT=50,TIMES=4,PLACES=sceneWords(cityLimit),MOVING=actorLimit*16
const work=f=>{const from=process.cpuUsage(),value=f(),{user,system}=process.cpuUsage(from);return [value,(user+system)/1000]}
let rooms=0,longest=0,largest=0,moving=0,where=''
const FULL=6000,CLOSE=9,seen=[2,14,22].map(away=>({away,views:0,most:0}))
for(const key of ['tokyo','paris','nyc','london','venice','seattle']){
 const {g,list}=roomsOf(key)
 // The nearest ones and the one with most in it: a supermarket, a church.
 const near=list.filter(r=>r.q.open>0||r.q.over==='portal').slice(0,60),big=[...near].sort((p,q)=>(q.b-q.a)*q.d-(p.b-p.a)*p.d)
 for(const r of new Set([...near.slice(0,2),...big.slice(0,2)])){
   const [x,z]=outOf(r.q,r.door.u,1.2),s=Object.assign(street(key,key,'2026-06-14',21),{target:[x,(r.y??0)+1.62,z],yaw:r.q.yaw})
   const city=cityAround(s);let least=Infinity
   for(let i=0;i<5;i++){
     // The worker hands over its buffers and copies the rest. Some systems count
     // processor time in ticks of 16 ms, so one measure holds several arrivals.
     const all=Array.from({length:TIMES},()=>({...city,static:city.static.slice(),instances:city.instances?.slice()}))
     const [,ms]=work(()=>{for(const sent of all){
       const got=structuredClone(sent,{transfer:[sent.static.buffer,...sent.instances?[sent.instances.buffer]:[]]})
       districtViews.retain(g,got)
       const {dynamic}=sceneFrame(s,{city:got,aspect:1.6})
       moving=max(moving,dynamic?.length??0)
     }})
     least=min(least,ms/TIMES)
   }
   rooms++;largest=max(largest,city.static.length)
   if(least>longest)[longest,where]=[least,key+' '+(r.q.name??r.q.interior)]
   assert(city.static.length<=PLACES,`${key} ${r.q.name}: ${city.static.length} numbers do not fit`)
 }
 for(const r of near.slice(0,3))for(const at of seen){
   const [x,z]=outOf(r.q,r.door.u,-at.away),{stats,rooms:there}=buildCity(Object.assign(street(key,key,'2026-06-17',14),{target:[x,1.62,z],yaw:r.q.yaw}))
   const first=min(...there.map(q=>q.far)),{solids=0}=stats.rooms??{}
   assert(solids<=FULL*min(1,CLOSE/first)**2,`${key} ${r.q.name}: rooms from ${first.toFixed(0)} m on take ${solids} solids`)
   if(solids)at.views++
   at.most=max(at.most,solids)
 }
}
assert(seen[0].views>12&&seen[0].most>3000,'nobody who stands at a door sees a room in full')
assert(seen[1].views>8,'the rooms across the street are gone')
assert(longest<LIMIT,`the page works ${longest.toFixed(1)} ms when it comes to ${where}`)
console.log(`arrival: ${rooms} rooms, the page works at most ${longest.toFixed(1)} ms for one, a city has at most ${(largest/PLACES*100).toFixed(0)} % of its place; its rooms take at most ${seen.map(q=>q.most+' solids from '+q.away+' m').join(', ')}`)
