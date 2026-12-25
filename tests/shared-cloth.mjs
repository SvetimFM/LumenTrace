// Copies of a scene resume the cloth from states that another copy has solved.
// A solver without any memory is the judge: whatever was asked before, and in
// whatever order, the threads, their velocities, the poses behind the shutter
// and the ripples have to be the same bits. Then count what a drag and a still
// exposure of paused silk may cost.
import assert from 'node:assert/strict'
import {setFlagsFromString} from 'node:v8'
import {runInNewContext} from 'node:vm'
import {generate} from '../dist/world.js'
import {Drape,cloth,HZ} from '../dist/drape.js'
import {DRIVE,HOLD,RELEASE,GUST,PLUCK,SPLASH} from '../dist/forces.js'
import {advanceTo} from '../dist/clock.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {fixedShutter} from '../dist/shutter.js'

// A slider goes through many histories. Only the latest may stay in memory.
setFlagsFromString('--expose_gc')
// What a weak map holds goes with the second collection.
const gc=runInNewContext('gc'),held=()=>(gc(),gc(),process.memoryUsage().arrayBuffers)
const before=held()
for(let i=0;i<30;i++)new Drape({...generate(10,14032),forces:{initial:[.5+i*.01,0,1],events:[]},time:1})
const kept=(held()-before)/2**20
assert(kept<4,`30 histories of one second keep ${kept.toFixed(1)} MB`)

let ticks=0
const {tick}=Drape.prototype
Drape.prototype.tick=function(s){ticks++;return tick.call(this,s)}
let word=20261222
const random=()=>(word=Math.imul(word^word>>>15,0x2c1b3c6d)+0x6d2b79f5|0,(word>>>0)/2**32)
const pick=a=>a[Math.floor(random()*a.length)]
function tape(){
 const events=[]
 let step=0
 while(events.length<7&&(step+=Math.floor(random()*22))<130){
   const kind=pick([DRIVE,HOLD,RELEASE,GUST,PLUCK,SPLASH])
   const at=()=>Math.fround(random()*2-.5)
   events.push([step,kind,...kind===DRIVE?[.2+random()*2,Math.floor(random()*3),random()*2]:
     kind===HOLD||kind===PLUCK?[Math.floor(random()*1074),at(),Math.fround(at()+1),at()]:
     kind===GUST?[random()*2]:kind===SPLASH?[at(),at(),random()*2,step/HZ]:[]])
 }
 return events
}
const scene=(events,time)=>({...generate(10,14032),forces:{initial:[1,0,1],events:structuredClone(events)},time})
const told=(sim,s,ages=[0,.004,.31,1.2])=>({steps:sim.steps,lag:sim.lag,cursor:sim.cursor,contact:sim.lastContact,held:sim.held??null,drive:sim.drive,
 rings:s.rings,wind:[s.wind,s.pin,s.gravity],p:sim.p,prev:sim.prev,
 past:ages.map(age=>sim.sample(age).slice())})
// Histories that part from each other after a few shared events.
const root=tape(),tapes=[root,...[1,2,4].map(n=>[...root.slice(0,n),...tape().filter(e=>e[0]>=(root[n-1]?.[0]??0))]),[]]
let asked=0,resumed=0
for(let i=0;i<36;i++){
 // Five histories push each other out of the memory. Three fit in.
 const events=pick(i<16?tapes:tapes.slice(0,3)),time=random()*130/HZ,a=scene(events,time),b=scene(events,time)
 ticks=0
 const warm=new Drape(a),cold=new (await import('../dist/drape.js?cold='+i)).Drape(b)
 assert.deepEqual(told(warm,a),told(cold,b),'a resumed cloth differs from a new one')
 // The next step has to agree as well, with a hand on it or not.
 warm.tick(a);cold.tick(b)
 assert.deepEqual(warm.p,cold.p)
 if(i>=20){asked+=cold.steps-1;resumed+=ticks-1}
}
assert(resumed<asked*.4,`the solvers ran ${resumed} of ${asked} steps`)

const paused=generate(10,14032);paused.time=9.6
ticks=0
sceneFrame(paused,{quick:true})
const first=ticks
for(let i=0;i<30;i++){paused.yaw+=.01;sceneFrame(paused,{quick:true})}
assert(first>600&&ticks===first,`turning around paused silk took ${ticks-first} solver steps`)
// The poses of the last four seconds go round in a ring that copies share.
// One copy moves on and must not write over what another still looks back at.
new Drape(scene([],9.1))
const back=scene([],9),alone=scene([],9)
assert.deepEqual(told(new Drape(back),back,[2,3.95,4]),
 told(new (await import('../dist/drape.js?cold=ring')).Drape(alone),alone,[2,3.95,4]),'the past of a resumed cloth has changed')

const live=generate(10,14032)
cloth(live)
for(let i=0;i<300;i++)advanceTo(live,live.time+1/60)
live.shutter=1/125
const {request}=sceneFrame(live,{quick:false})
ticks=0
for(const part of fixedShutter(live,live,24,request.world))sceneFrame(part.resolve?.()?.scene??request.scene(),{instant:true})
assert(ticks<=30,`a still of 24 samples took ${ticks} solver steps`)

console.log(`Shared cloth: 36 visits in any order match a new solver and took ${resumed} of ${asked} steps; ${kept.toFixed(1)} MB kept`)
