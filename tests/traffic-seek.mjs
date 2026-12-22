// Motion at the same time with the same visible props may have a different
// past. A stand that was in traffic must still have delayed nearby drivers.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {trafficWork} from '../dist/traffic-time.js'
import {street,attach,buildCity} from '../dist/streets.js'
import {actorFrame} from '../dist/actor-frame.js'
import {History} from '../dist/temporal.js'
import {pack} from '../dist/world.js'
import {observe} from '../dist/observation.js'
import {scheduleEdit} from '../dist/world-edits.js'

const key='seattle',map=JSON.parse(read('dist/locations/'+key+'.json'))
attach(key,map)
const base=street(key,key)
base.time=2.375
const city=buildCity(base)
const poses=frame=>frame.population.map(a=>[a.seed,+a.car,a.x,a.z,a.vx,a.vz,a.angle,a.speed])
const clean=actorFrame(base,city,false)
const nearest=clean.population.filter(a=>a.car).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0]
const scene=structuredClone(base)
scheduleEdit(scene,.375,{objects:[{x:nearest.x,z:nearest.z,y:1,angle:0,r:4,form:1}]})
scheduleEdit(scene,2.25,{objects:[]})
assert.deepEqual(scene.objects,base.objects)
const expected=actorFrame(scene,buildCity(scene),false)
assert.notDeepEqual(poses(expected),poses(clean))
assert.notDeepEqual(expected.dynamic,clean.dynamic)
// The same distinction must survive on film and in motion history.
// Require an exact invalidation even when no obstacles are visible.
const history=new History(),device={}
assert.equal(history.write(pack(base),base,64,48,device,0),false)
assert.equal(history.write(pack(structuredClone(base)),base,64,48,device,16),true)
assert.equal(history.write(pack(scene),scene,64,48,device,32),false,'old shadows survived a changed traffic history')
assert.notEqual(observe(base).frame.revision,observe(scene).frame.revision)
assert.equal(observe(scene).frame.revision,observe(structuredClone(scene)).frame.revision)
const revisit=actorFrame(scene,city,false)
assert.notEqual(revisit.key,clean.key,'editing the past reused stale moving geometry')
assert.deepEqual(poses(revisit),poses(expected))
assert.deepEqual(revisit.dynamic,expected.dynamic)
assert.deepEqual(poses(actorFrame(base,city,false)),poses(clean))
console.log('Removed barrier at',nearest.x,nearest.z,'preserved momentum at equal visible geometry')

// Prime a long interval in one pass, then jump around it in both
// directions. Count real solver calls independently of host load.
const travel={...base,time:0}
const route=[12,15,24,41,52.4,56]
const frames=new Map()
for(const time of route){
 travel.time=time
 frames.set(time,poses(actorFrame(travel,city,false)))
}
const work=()=>trafficWork(map)
let worst=0
for(const time of [12,24,41,56,15,56,52.4,12,56]){
 travel.time=time
 const before=work().steps
 const next=actorFrame(travel,city,false)
 const cost=work().steps-before
 worst=Math.max(worst,cost)
 assert.deepEqual(poses(next),frames.get(time),'moving pose changed after seeking to '+time)
 // Bound replay to 4 seconds (32 steps) plus the fractional shutter.
 assert(cost<=33)
}
const memory=work()
assert(memory.bytes<=2*1024*1024&&memory.records<=64)
console.log('Maximum steps after 56 s',worst,'two histories',memory)
// A light-only event cannot invalidate motion. An explicit walker can.
const relit=structuredClone(travel)
scheduleEdit(relit,1,{power:3})
const count=work().steps
assert.deepEqual(poses(actorFrame(relit,city,false)),frames.get(travel.time))
assert.equal(work().steps,count)
const blocked={...base,walker:[nearest.x,1.7,nearest.z]}
assert.notDeepEqual(poses(actorFrame(blocked,city,false)),poses(clean))
// A new map identity has no access to the previous history.
const fresh=attach(key,structuredClone(map))
assert.equal(trafficWork(fresh).records,0)
assert.deepEqual(poses(actorFrame(travel,buildCity(travel),false)),frames.get(travel.time))
