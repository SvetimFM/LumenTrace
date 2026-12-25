// A city goes on. Nobody is ever inside anybody else, and nobody stands for good: not at
// a kerb, not in the crowd, not behind whoever waits for them. Vehicles that wait at a
// busy crossing get through it, and people who are together find one another again.
// SECONDS=600 is the whole of it, CITY=, HOUR=, FULL=1 for full streets (1.5 is as many as
// the controls allow).
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {overlap,separate} from '../dist/contact.js'
import {secondOf} from '../dist/company.js'
import {bodyOf} from '../dist/spots.js'
import {vehicles} from '../dist/vehicles.js'
const {hypot,max,min}=Math,only=process.env.CITY?.split(','),seconds=+(process.env.SECONDS??150),full=+(process.env.FULL??0)
// How long one may stand at most: whoever walks, and whoever drives. And how many of
// those who drive may stand for longer than one light takes, at any time. Where the
// streets are full it may be more than half of them, as at the Etoile in the evening. But
// that comes and goes, and even then everybody gets on.
const PATIENCE=seconds>300?180:100,LIGHTS=300,JAM=full?.7:.45,ON=full?8:20
let met=0
for(const key of ['tokyo','seattle','nyc','paris','london','venice'].filter(k=>!only||only.includes(k))){
 attach(key,JSON.parse(read(new URL('../dist/locations/'+key+'.json',import.meta.url))))
 const s=street(key,key,'2026-06-17',+(process.env.HOUR??14))
 if(full)s.people=s.traffic=full
 const city=buildCity(s),still=new Map(),parked=(city.plan.parked??[]).map(({box})=>({...box,w:box.w-.06,l:box.l-.06,of:null}))
 const long={person:[0],vehicle:[0]},deep={people:0,mixed:0,resting:0};let most=0,walked=0,driven=0,minute=0,slowest=Infinity
 for(let i=0;i<=seconds*8;i++){
   s.time=i/8
   // Trains and whatever flies keep to a timetable and have a way of their own.
   const list=trafficAt(s,city).filter(a=>!a.car||a.bodies),cars=list.filter(a=>a.car)
   for(const a of list){
     const q=still.get(a.id)
     if(q){const l=hypot(a.x-q.X,a.z-q.Z);if(l<3)if(a.car){driven+=l;minute+=l/cars.length}else walked+=l}
     // Whoever sits on a bench or looks at a shop window stands because they want to.
     if(!q||hypot(a.x-q.x,a.z-q.z)>.8||a.spot)still.set(a.id,{x:a.x,z:a.z,X:a.x,Z:a.z,t:s.time})
     else{
       q.X=a.x;q.Z=a.z
       const kind=a.car?'vehicle':'person',d=s.time-q.t
       if(d>long[kind][0])long[kind]=[d,`${a.car?vehicles[a.kind].name:'person'} ${a.id} at ${a.x.toFixed(1)}, ${a.z.toFixed(1)} since ${q.t} s`]
     }
   }
   const jam=cars.filter(a=>s.time-still.get(a.id).t>45).length/max(1,cars.length)
   most=max(most,jam)
   if(i&&i%480===0){slowest=min(slowest,minute);minute=0}
   assert(jam<JAM,`${key} at ${s.time} s: ${(100*jam).toFixed()} % of all vehicles stand`)
   if(i%4)continue
   // Whoever walks is a disk or two, a vehicle some boxes, and somebody who sits or stands
   // about fills the place that everybody else's way leads round.
   const all=parked.concat(list.flatMap(a=>a.car?a.bodies.map(b=>({...b,of:a})):a.spot?[{...bodyOf(a.spot),of:a,rests:true}]:[{x:a.x,z:a.z,radius:a.radius,of:a},...[secondOf(a)].filter(Boolean).map(b=>({...b,of:a}))])).sort((a,b)=>a.x-b.x)
   for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length&&all[j].x-all[i].x<14;j++){
     const p=all[i],q=all[j]
     if(p.of===q.of||p.rests&&q.rests||Math.abs(p.z-q.z)>14)continue
     met++
     if(!p.radius&&!q.radius)assert(!overlap({...p,w:p.w-.1,l:max(.01,p.l-.06)},q),`${key} at ${s.time} s: ${[p,q].map(b=>b.rests?'somebody':b.of?vehicles[b.of.kind].name+' '+b.of.id:'parked').join(' in ')} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`)
     else if(p.radius&&q.radius)deep.people=max(deep.people,p.radius+q.radius-hypot(p.x-q.x,p.z-q.z))
     else{const d={...(p.radius?p:q)},{x,z}=d;if(separate(d,p.radius?q:p)){const k=p.rests||q.rests?'resting':'mixed';deep[k]=max(deep[k],hypot(d.x-x,d.z-z)-.0001)}}
   }
 }
 console.log(`${key}: ${(walked/1000).toFixed(1)} km walked, ${(driven/1000).toFixed(1)} km driven in ${seconds} s; the longest stands: ${long.person.map(v=>v.toFixed?.()??v).join(' s, ')}; ${long.vehicle.map(v=>v.toFixed?.()??v).join(' s, ')}; at most ${(100*most).toFixed()} % of the vehicles for more than 45 s, and in the slowest minute they get ${slowest.toFixed()} m further; people touch by ${(1000*deep.people).toFixed(1)} mm, vehicles by ${(1000*deep.mixed).toFixed(1)} mm, come by ${(1000*deep.resting).toFixed(1)} mm into the place of somebody who rests`)
 // Somebody who rests is narrower than their place.
 assert(deep.people<.01&&deep.mixed<.01&&deep.resting<.035,key+': somebody is inside somebody else')
 assert(long.person[0]<PATIENCE,`${key}: ${long.person[1]} has stood for ${long.person[0]} s`)
 assert(slowest>ON,`${key}: only ${slowest.toFixed(1)} m in a minute`)
 assert(long.vehicle[0]<LIGHTS,`${key}: ${long.vehicle[1]} has stood for ${long.vehicle[0]} s`)
}
assert(met>1e4)
