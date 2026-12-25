// Whoever drives out of one map drives on in the next one: at the same place and speed, in
// the same car, with nobody inside of it, and without a map that has to be worked out while
// the picture waits. Nothing that was driven before turns up at a wrong place.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {advance,scheduled,peekMesh} from '../dist/stream.js'
import {boxFree,dryAt} from '../dist/traffic.js'
import {onward,townOf} from '../dist/onward.js'
import {overlap} from '../dist/contact.js'
import {newTape,write,poseAt,HZ,LEAD} from '../dist/driven.js'
import {motor,others} from '../dist/motoring.js'
import {specOf,surfaceOf} from '../dist/vehicle-dynamics.js'
import {vehicles,templateOf} from '../dist/vehicles.js'
import {streetAt} from '../dist/wayfinding.js'
const {hypot,abs,sin,cos}=Math
const file=k=>JSON.parse(read(new URL(`../dist/locations/${k}.json`,import.meta.url)))
const home=file('paris')
attach('paris',home)
// The next piece of the ground is another town, so that nothing can be right by chance.
const there={...file('london'),lat:home.lat,lon:home.lon+192/(111320*cos(home.lat*Math.PI/180)),ox:192,oz:0},asked=[]
const ask=async job=>{asked.push(job);return there}
const s=Object.assign(street('paris','paris','2026-06-14',11),{time:20,traffic:.6,people:.5}),city=buildCity(s)
s.stream=true
const all=trafficAt(s,city,undefined,true),mine=all.find(a=>a.car&&!a.free&&vehicles[a.kind].plan==='car')
const parked=all.find(a=>a.car&&a!==mine)
const old=newTape(parked,s.time-5);write(old,{x:0,z:0,angle:0,speed:0,steer:0,way:0});old.to=undefined
const tape=newTape(mine,s.time);tape.open=true;tape.paint=7;tape.look=.4321
s.drives=[old,tape]
const row=vehicles[mine.kind],m=motor(specOf(row),row,surfaceOf({rain:0,snow:0}),{x:150,z:40,angle:Math.PI/2,speed:12})
m.tell(tape,s.time)
s.target=[m.body.x,1.6,m.body.z]
// The picture before the change has everybody in it, this car at its place.
s.time+=2/HZ;m.tell(tape,s.time)
const seen=()=>trafficAt(s,city,undefined,true).find(a=>a.seed===mine.seed)
assert(seen()?.free,'nobody sees it drive')
// 1. Within reach of the edge the next map is asked for, once, and one drives on meanwhile.
assert.equal(onward(s,m.body,tape.seed,ask),null);assert.equal(asked.length,1)
assert.equal(onward(s,m.body,tape.seed,ask),null);assert.equal(asked.length,1)
await scheduled(s).ready
assert(!scheduled(s).error,'the next map failed')
assert.equal(onward(s,m.body,tape.seed,ask),null,'it changes before one is there')
// 2. Beyond it one is on the next map. Where the street there is free for the next 45 m, for
// this test cannot steer.
const plan=await scheduled(s).ready.then(()=>{attach('next',there);return buildCity({...s,key:'next',drives:undefined})})
const free=({x,z,angle})=>{for(let t=0;t<34;t++)if(!boxFree(plan,{x:x+t*sin(angle),z:z+t*cos(angle),c:cos(angle),d:sin(angle),w:1.3,l:2.6},null)||!dryAt(plan,x+t*sin(angle),z+t*cos(angle)))return false;return true}
let at=null
for(let x=6;x<110&&!at;x+=2)for(let z=-150;z<150&&!at;z+=2)for(let angle=0;angle<6.2&&!at;angle+=.4)at=free({x,z,angle})&&{x,z,angle}
assert(at,'no free street')
Object.assign(m.body,{x:at.x+192,z:at.z,angle:at.angle});s.target[0]=m.body.x;s.target[2]=m.body.z
const from=s.key,on=onward(s,m.body,tape.seed,ask)
assert(on?.tape,'the car stays behind');assert.notEqual(s.key,from);assert.equal(on.dx,192);assert.equal(on.dz,0)
assert(abs(m.body.x-at.x)<1e-9);assert.equal(m.body.z,at.z);assert.equal(m.body.ahead,12)
assert(on.city&&on.city.key===s.key&&peekMesh(s)===on.city,'its town is not ready')
assert.equal(townOf({city:()=>city},s),on.city,'the page takes the last town for this one')
assert.deepEqual(s.drives,[on.tape],'a car of the last map stands on this one')
m.tell(on.tape,s.time)
// 3. It is there at once, looks as it did, and nobody else has its number.
const now=trafficAt(s,on.city,undefined,true),me=now.filter(a=>a.car&&a.seed===on.tape.seed)
assert.equal(me.length,1);assert(me[0].free)
assert(hypot(me[0].x-at.x,me[0].z-at.z)<.01,`it is at ${me[0].x}, ${me[0].z}`)
assert.equal(me[0].paint,7);assert.equal(me[0].look,.4321);assert.equal(me[0].kind,mine.kind)
assert.equal(on.tape.seed,mine.seed,'it has lost its number, and somebody else has gone for it')
// 4. It drives on through that town: the traffic knows of it from tick to tick.
let inside=0
for(let i=1;i<=HZ*4;i++){
 s.time+=1/HZ
 const list=trafficAt(s,on.city,undefined,true),it=list.find(a=>a.seed===on.tape.seed)
 assert(it?.free,'it is lost after '+i/HZ+' s')
 m.step(on.city,{pedal:0,brake:.3,steer:0},others(list,on.tape.seed),1/HZ);m.tell(on.tape,s.time)
 const p=poseAt(on.tape,s.time);assert(hypot(p.x-m.body.x,p.z-m.body.z)<.6,'the tape leads somewhere else')
 for(const a of list)if(a.car&&a!==it&&i>16&&a.speed>1&&a.bodies?.some(b=>it.bodies.some(q=>overlap(b,q))))inside++
}
assert(inside<3,'others drive through it: '+inside)
// 5. Whoever got out and walks on leaves the car where it is: it is not on the next map.
const walk=Object.assign(street('paris','paris','2026-06-14',11),{time:20,traffic:.6,people:.5,stream:true,drives:[old],target:[198,1.6,40]})
advance(walk,undefined,ask);await scheduled(walk)?.ready
assert(walk.key!=='paris'||advance(walk,undefined,ask),'the walk ends at the edge')
assert.equal(walk.drives,undefined,'a car that was left behind has come along')
console.log(`onward: from Paris to the next map at 43 km/h, ${now.length} people and vehicles there, and it kept its number`)
