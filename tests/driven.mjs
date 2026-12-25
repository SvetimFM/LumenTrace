// A vehicle that a visitor drives is one of the others: whoever comes behind it stops when
// it stops, whoever crosses its way lets it through even if it had to wait, and all of them
// go on when it has gone. Nobody hits it unless it is thrown in front of them.
import assert from 'node:assert/strict'
import {overlap} from '../dist/contact.js'
import {HZ,newTape,write,tail,poseAt,known,honk,park} from '../dist/driven.js'
import {resolveTraffic} from '../dist/traffic.js'
import {vehicleId} from '../dist/vehicles.js'
import {road,town,from,driver} from './roads-fixture.mjs'
const {hypot,max,sin,cos}=Math
// The first of the cast is driven: way(t) says where it is.
function watch(city,cast,seconds,way,visit,cut=false){
 const s={time:0,target:[900,1.62,900],objects:[],seed:100,people:1,traffic:1,rain:0}
 const queue=cast.map(({name,line,travel,cruise,seed},id)=>({id,x:0,z:0,angle:0,seed,speed:cruise,car:true,kind:vehicleId(name),route:{path:city.routes[0],line,travel,cruise,kind:vehicleId(name)}}))
 const tape=newTape({seed:cast[0].seed,kind:queue[0].kind},0),drives=[tape]
 for(let i=0;i<=HZ*seconds;i++)write(tape,way(i/HZ))
 for(let i=1;i<=HZ*seconds;i++){s.time=i/HZ;s.drives=cut?tail(drives,i-1):drives;visit(resolveTraffic(s,city,queue.map(q=>({...q}))),s.time)}
}
const touch=(a,b)=>a.bodies.some(p=>b.bodies.some(q=>overlap(p,q)))
const straight=(x,z,angle,v)=>t=>({x:x+sin(angle)*v*t,z:z+cos(angle)*v*t,angle,speed:v,steer:0,way:v*t})

// 1. It stops in its lane for 20 s and drives on. Four are behind it.
{
 const city=town([road([[0,-300],[0,300]],{w:8.5,lanes:2})]),A=from(city,'0 1 0')
 const cast=[150,135,118,104,90].map((at,i)=>driver(i===2?'city-bus':'saloon',A,at,9,.1+.13*i))
 const x=A.parts?resolve(city,cast[0]):0,way=t=>{const v=t<4||t>24?8:0,z=-150+(t<4?8*t:t<24?32:32+8*(t-24));return {x,z,angle:0,speed:v,steer:0,way:z}}
 let still=0,last=0
 watch(city,cast,45,way,(all,time)=>{
   const me=all.find(a=>a.seed===cast[0].seed)
   assert(me?.free,'it is not on the road')
   for(const b of all)if(b!==me){
     assert(!touch(me,b),`${b.row.name} runs into it at ${time} s`)
     if(time>20&&time<24&&b.speed<.05)still++
     if(time===45)last=max(last,b.speed)
   }
 })
 assert(still>=4*3*HZ,'those behind it do not wait')
 assert(last>4,'nobody goes on after it')
}
// Where a lane lies.
function resolve(city,who){
 const s={time:0,target:[900,1.62,900],objects:[],seed:100,people:1,traffic:1,rain:0}
 return resolveTraffic(s,city,[{id:0,x:0,z:0,angle:0,seed:who.seed,speed:8,car:true,kind:vehicleId(who.name),route:{path:city.routes[0],line:who.line,travel:who.travel,cruise:8,kind:vehicleId(who.name)}}])[0].x
}
// 2. It crosses a busy street without a look, at many moments.
let hits=0,runs=0,crossed=0
const city=town([road([[0,-160],[0,160]],{w:8.5,lanes:2}),road([[-160,0],[160,0]],{w:8.5,lanes:2})]),[A,B,C]=['0 1 0','1 1 0','1 -1 0'].map(l=>from(city,l))
for(let k=0;k<16;k++){
 const cast=[driver('saloon',A,40,8,.77)]
 for(let i=0;i<8;i++)for(const line of [B,C])cast.push(driver('saloon',line,150-19*i-(line===C?6:0),8,.1+.04*i+(line===C?.02:0)))
 let hit=false
 watch(city,cast,16,straight(2.1,-70-1.3*k,0,7),(all,time)=>{
   const me=all.find(a=>a.free)
   for(const b of all)if(b!==me&&touch(me,b))hit=true
   if(me.z>8)crossed++
 })
 hits+=hit;runs++
}
assert(crossed>0)
assert(hits<=1,`${hits} of ${runs} times somebody runs into whoever crosses the street`)

// 3. The solver only needs the end of the tape, and no more than is written is known.
{
 const cast=[driver('saloon',A,40,8,.4),driver('van',B,120,8,.6),driver('saloon',B,100,8,.7)],seen=[[],[]]
 for(const cut of [0,1])watch(city,cast,12,straight(2.1,-70,0,7),all=>seen[cut].push(all.map(a=>[a.seed,a.x,a.z,a.speed])),!!cut)
 assert.deepEqual(seen[0],seen[1],'the end of the tape tells another story')
 const tape=newTape({seed:.4,kind:3},10)
 tape.open=true
 for(let i=0;i<4;i++)write(tape,straight(0,0,.3,8)(i/HZ))
 assert.equal(known({drives:[tape]}),tape.from+3)
 const p=poseAt(tape,(tape.from+1.5)/HZ)
 assert(hypot(p.x-sin(.3)*1.5,p.z-cos(.3)*1.5)<1e-3&&Math.abs(hypot(p.vx,p.vz)-8)<.01)
}
// The page asks for the same tick again: whoever is driven is still there.
{
 const s={time:0,target:[900,1.62,900],objects:[],seed:100,people:1,traffic:1,rain:0},cast=[driver('saloon',A,40,8,.4),driver('van',B,120,8,.6)]
 const queue=()=>cast.map(({name,line,travel,cruise,seed},id)=>({id,x:0,z:0,angle:0,seed,speed:cruise,car:true,kind:vehicleId(name),route:{path:city.routes[0],line,travel,cruise,kind:vehicleId(name)}}))
 const tape=newTape({seed:.4,kind:vehicleId('saloon')},0);s.drives=[tape]
 for(let i=0;i<40;i++)write(tape,straight(2.1,-70,0,7)(i/HZ))
 for(let i=1;i<=16;i++){
   s.time=i/HZ
   const once=resolveTraffic(s,city,queue()),again=resolveTraffic(s,city,queue()),me=again.find(a=>a.free)
   assert(me,`who drives is gone when tick ${i} is asked for twice`)
   assert.deepEqual(again.map(a=>[a.seed,a.x,a.z]).sort(),once.map(a=>[a.seed,a.x,a.z]).sort())
 }
}
// After a reload nobody is at the wheel: the car stands, and the traffic is not kept waiting.
{
 const tape=newTape({seed:.4,kind:3},10)
 tape.open=true;tape.live={time:10.5}
 for(let i=0;i<4;i++)write(tape,straight(0,0,.3,8)(i/HZ))
 park(tape,25)
 const s={drives:[JSON.parse(JSON.stringify(tape))]}
 assert.equal(known(s),Infinity)
 for(const t of [20,25,400]){const p=poseAt(tape,t);assert(p.speed===0&&p.vx===0&&hypot(p.x-sin(.3)*3,p.z-cos(.3)*3)<1e-3,'it goes on without a driver')}
}
// 4. Somebody stands before the car. It waits, and at the horn they jump aside.
let aside=[]
for(const sounds of [false,true]){
 const s={time:0,target:[900,1.62,900],objects:[],seed:100,people:1,traffic:1,rain:0},kind=vehicleId('saloon')
 const tape=newTape({seed:.77,kind},0),still={x:0,z:0,angle:0,speed:0,steer:0,way:0}
 s.drives=[tape]
 let far=0
 for(let i=0;i<12;i++)write(tape,still)
 if(sounds)honk(tape)
 for(let i=1;i<=5*HZ;i++){
   write(tape,still);s.time=i/HZ
   const all=resolveTraffic(s,city,[{id:0,x:0,z:0,angle:0,seed:.77,car:true,speed:0,kind,route:{path:city.routes[0],line:A,travel:40,cruise:0,kind}},{id:1,x:.2,z:5,angle:1,seed:.31,speed:0}])
   const who=all.find(a=>!a.car)
   if(who)far=max(far,Math.abs(who.x-.2))
 }
 aside.push(far)
}
assert(aside[0]<.3,'somebody runs from a car that only stands there')
assert(aside[1]>1,`the horn moves nobody: ${aside[1]} m`)
console.log(`driven: ${runs} crossings without a look, ${hits} hits, a queue that waits and goes on, ${aside[1].toFixed(1)} m aside at the horn`)
