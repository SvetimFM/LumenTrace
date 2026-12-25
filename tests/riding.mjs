// Whoever gets in sits where the drawing seats people: the eyes are where the head of
// somebody in that seat would be, under the roof and above the floor. They see their
// own hands and not their own head, the ride has no steps in its speed, and whoever
// gets out stands on free ground.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {vehicles,vehicleId,templateOf} from '../dist/vehicles.js'
import {actors,actorPose,eyesAboard,VISITOR} from '../dist/actors.js'
import {bones,personOf} from '../dist/people.js'
import {tagActor} from '../dist/actor-id.js'
import {seatsOf,seatAt,doorstep,nameOf,tileOf,rides,near,opens} from '../dist/seats.js'
import {drawings} from '../dist/riding.js'
import {rolled} from '../dist/traffic-time.js'
import {boxFree,dryAt} from '../dist/traffic.js'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {landOf} from '../dist/fleets.js'
import {yard} from './finish-fixture.mjs'
import {bygone} from '../dist/bygone-vehicles.js'
const {abs,hypot,max,min,PI,sin,cos}=Math
// The vehicles of other years as well.
bygone()
const rows=vehicles.filter(r=>r?.crew)

// 1. Every seat of every vehicle, on both sides of the road, straight on and in a bend.
let seats=0,worst=0
const drawnParts=(s,a,city)=>{
 const packet=actors(s,1440,true,city).build([a]),at=packet[1],out=[]
 for(let i=0;at+16*i<packet.length;i++){
   const hit=[0,0,0];tagActor(packet,hit,at+16*i)
   out.push({joint:hit.actor[2],q:[...packet.subarray(at+16*i,at+16*i+16)]})
 }
 return out
}
for(const r of rows)for(const [country,hand] of [['fr',-1],['uk',1]]){
 const t=templateOf(r.id,country,hand),list=seatsOf(t)
 assert(drawings[tileOf(r)],`${r.name} has no drawing for its tile`);assert(nameOf(r))
 if(r.plan!=='cycle')assert(!list.includes(0),r.name+': a passenger does not steer')
 const cycle=r.plan==='cycle'
 for(const k of list)for(const angle of [0,2.1]){
   const a={x:3,z:-5,angle,seed:.37,car:true,speed:4,kind:r.id,travel:3,way:3,steer:cycle?.1:.2,folds:r.hinges?.map(()=>.2)??null,vx:4*sin(angle),vz:4*cos(angle),land:country,hand}
   const s=yard({target:[3,1.4,-5],lens:35,hour:15,time:3,date:'2026-05-14',lat:48})
   s.riding={actor:[a.seed,1],seat:k}
   const e=eyesAboard(s,a,{country,hand}),c=cos(angle),d=sin(angle),X=e.x-a.x,Z=e.z-a.z,u=X*c-Z*d,v=X*d+Z*c,seat=seatAt(t,k)
   const said=`${r.name}, seat ${k} (${seat.act})`
   // Inside the walls, and higher than what one sits or stands on by what a head is.
   if(!r.hinges)assert(abs(u)<r.wide/2+(cycle?.35:.05)&&abs(v)<r.long/2,`${said}: the eyes are outside, ${u.toFixed(2)} ${v.toFixed(2)}`)
   if(/car|truck|bus|tram/.test(r.plan)&&!r.open)assert(e.y<r.high-.04,`${said}: the eyes are in the roof, ${e.y.toFixed(2)} of ${r.high}`)
   const up=e.y-seat.y,[low,high]=/sit|drive/.test(seat.act)?[.5,.85]:/straddle|pedal/.test(seat.act)?[.45,1]:[1.3,1.72]
   assert(up>low&&up<high,`${said}: the eyes are ${up.toFixed(2)} m above it`)
   // The drawing of the same seat, with somebody whole in it, has its head there.
   const parts=drawnParts(s,a,{left:hand>0,country}),me=parts.filter(p=>(p.joint/1000|0)===k+1),names=me.map(p=>p.joint%1000-1)
   assert(me.length>8,`${said}: nobody is drawn there, so there are no hands to see`)
   const role=(cycle?'legs':'')+' bare '+(/sit|drive/.test(seat.act)?'sits':''),kit=personOf(VISITOR,a.climate,role)
   const seen=new Set(names.map(i=>bones[kit.bone[i]]))
   assert(!seen.has('head')&&!seen.has('neck'),`${said}: the visitor looks out of the inside of a head`)
   assert(seen.has('handL')&&seen.has('handR')&&seen.has('thighL'),`${said}: neither hands nor knees`)
   const head=[...kit.bone].findIndex(b=>bones[b]==='head'),{origin}=actorPose(s,a,1000*(k+1)+1+head),off=hypot(origin[0]-e.x,origin[1]-e.y,origin[2]-e.z)
   worst=max(worst,off);assert(off<.2,`${said}: the eyes are ${off.toFixed(2)} m from the middle of the head`)
   seats++
 }
}

// 2. Speed goes on without a step from one tick of the solver to the next: a car that
// pulls away and brakes, sampled at 240 pictures a second.
{
 const hz=8,v=[0,.2,.5,.9,1.3,1.6,1.8,1.9,1.9,1.4,.9,.4,0,0],way=[0]
 for(let i=1;i<v.length;i++)way.push(way[i-1]+(v[i-1]+v[i])/2/hz)
 const at=t=>{const i=min(v.length-2,Math.floor(t*hz)),f=t*hz-i;return way[i]+rolled(way[i+1]-way[i],v[i]/hz,v[i+1]/hz,f)}
 const dt=1/240;let before=0,step=0
 for(let t=0;t<(v.length-1)/hz-dt;t+=dt){const now=(at(t+dt)-at(t))/dt;step=max(step,abs(now-before));before=now}
 assert(step<.02,`the speed makes a step of ${step.toFixed(3)} m/s between two pictures`)
}

// 3. A real town: every sort of vehicle can be boarded, and beside each of them is a
// place to stand.
attach('paris',JSON.parse(read(new URL('../dist/locations/paris.json',import.meta.url))))
const s=street('paris','paris','2026-06-14',17);Object.assign(s,{time:4,traffic:.6,people:.5})
const city=buildCity(s),all=trafficAt(s,city),land=landOf(city),offer=rides(all,{x:s.target[0],z:s.target[2]},land)
assert(offer.length>=4,`only ${offer.map(o=>o.tile)} to get into`)
let doors=0
for(const a of all)if(a.car&&max(abs(a.x),abs(a.z))<295){
 a.bodies
 const row=vehicles[a.kind],at=doorstep(a,row,city,land.hand,{people:all})
 assert(dryAt(city,at.x,at.z)&&boxFree(city,{x:at.x,z:at.z,c:1,d:0,w:.25,l:.25},null),`${row.name} at ${a.x.toFixed()}, ${a.z.toFixed()} lets its passenger out into a wall`)
 assert(hypot(at.x-a.x,at.z-a.z)<row.long/2+14,`${row.name} at ${a.x.toFixed()}, ${a.z.toFixed()}: its door is ${hypot(at.x-a.x,at.z-a.z).toFixed()} m away`);doors++
}
// 4. The same town in 1900: a cab with a horse, and a seat on the roof of the omnibus.
const old=street('paris','paris','1900-06-14',17);Object.assign(old,{time:4,traffic:.6,people:.5})
const then=buildCity(old),carts=rides(trafficAt(old,then),{x:old.target[0],z:old.target[2]},landOf(then))
assert(carts.some(o=>o.tile==='carriage'),`no cab in 1900, only ${carts.map(o=>o.row.name)}`)
assert(carts.every(o=>!(o.row.from>1900)&&(o.row.from||/cycle|boat/.test(o.row.plan))),`too young for 1900: ${carts.map(o=>o.row.name)}`)
{
 const bus=vehicles[vehicleId('horse-bus')],t=templateOf(bus.id,'fr',-1)
 assert(seatAt(t,seatsOf(t)[0]).y>2.5,'the best seat of the omnibus is on its roof')
}
assert.equal(near(3.1,-3.1).toFixed(3),(3.1-2*PI).toFixed(3))
console.log(`riding: ${seats} seats in ${rows.length} vehicles, eyes at most ${(100*worst).toFixed()} cm from the middle of a head, ${doors} doors in Paris, and ${offer.map(o=>o.tile).join(', ')} to get into, in 1900 ${carts.map(o=>o.row.name).join(', ')}`)
// The lens opens with the speed, never by a jump, and not for whoever wants less motion.
{
 assert.equal(opens(4),1);assert.equal(opens(40,true),1)
 assert(opens(33)>.85&&opens(33)<.88&&opens(60)===opens(33)&&opens(-20)===opens(20),'the lens of a fast car')
 for(let v=0;v<50;v+=.5)assert(opens(v)-opens(v+.5)>=0&&opens(v)-opens(v+.5)<.004,'the lens jumps at '+v)
}
