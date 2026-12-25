// The next steps of the traffic are worked out beside the pictures, in the thread of
// the district worker. Nobody can tell: everybody is where one solver alone has them,
// whether its steps come in time, late or never. And whoever drops something or changes
// the hour does not wait for the whole past.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {workers,idle,close} from './thread-fixture.mjs'
const {street,attach,buildCity,trafficAt}=await import('../dist/streets.js')
const {trafficWork}=await import('../dist/traffic-time.js')
const {scheduleEdit}=await import('../dist/world-edits.js')
const key='tokyo',record=JSON.parse(read('dist/locations/'+key+'.json'))
const who=list=>list.map(({id,seed,car,x,z,angle,speed,vx,vz,travel})=>[id??-1,seed,+car,x,z,angle,speed,vx??0,vz??0,travel??0])
attach(key,record)
const start=hour=>street(key,key,'2026-06-17',hour)
// One solver alone, from the beginning on, while nobody can help it yet.
function alone(s,times){
 attach(key,structuredClone(record))
 const c=structuredClone(s),city=buildCity(c)
 return times.map(t=>{c.time=t;return who(trafficAt(c,city))})
}
const at=i=>i/60,plain=start(17.5),marks=[0,1,40,200,360,430]
const [t0,t1,t40,t200,t360,t430]=alone(plain,marks.map(at))
// Something lies in the way of somebody who drives.
const driver=t360.find(a=>a[2]&&a[6]>4),[,,,x,z,angle]=driver
const dropped=structuredClone(plain),drop=360.5/60
scheduleEdit(dropped,drop,{objects:[{x:x+7*Math.sin(angle),y:1,z:z+7*Math.cos(angle),r:1.2,form:0,angle:0}]})
const [d362,d430,d490]=alone(dropped,[362,430,490].map(at))
assert.notDeepEqual(d430,t430,'what lies in the way changes nothing')
const noon=structuredClone(dropped);noon.hour=12
const [n491,n600]=alone(noon,[491,600].map(at))
const morning=structuredClone(noon);morning.hour=8
const [m600,m601]=alone(morning,[600,601].map(at))
const night=structuredClone(noon);night.hour=23
const [l603]=alone(night,[603].map(at))

const {mesh}=await import('../dist/stream.js')
const map=attach(key,structuredClone(record)),s=start(17.5)
s.time=0
const city=await mesh(s,map),steps=()=>trafficWork(map).steps
const picture=(i,live=true)=>{s.time=at(i);return who(trafficAt(s,city,undefined,live))}
// The first pictures have all they need from whoever built the town.
assert.deepEqual(picture(0),t0);assert.deepEqual(picture(1),t1)
assert.equal(steps(),0,'the first two pictures wait for a step')
let i=2
for(;i<=360;i++){
 const now=picture(i)
 if(i===40)assert.deepEqual(now,t40)
 if(i===200)assert.deepEqual(now,t200)
 if(i===360)assert.deepEqual(now,t360)
 if(i%4===0)await idle()
}
const played=steps()
assert(played<=2,'six seconds took '+played+' steps beside the pictures')
// Whatever is dropped, everything before stays as it was.
scheduleEdit(s,drop,{objects:dropped.journal.events[0].changes.objects})
assert.deepEqual(picture(362),d362,'somebody is elsewhere after something was dropped')
const fell=steps()-played
assert(fell<=2,'something dropped takes '+fell+' steps again')
// Pictures that come faster than the steps do.
for(i=363;i<=430;i++)picture(i)
assert.deepEqual(picture(430),d430,'steps that are late change something')
await idle()
for(i=431;i<=490;i++){picture(i);if(i%4===0)await idle()}
assert.deepEqual(picture(490),d490)
// Another hour has another past. The people of before are there until it is known.
const before=steps(),crowd=list=>list.filter(a=>a[0]>=0).map(a=>a[1])
s.hour=12
const old=picture(491)
assert.deepEqual(crowd(old),crowd(d490),'another hour empties the street')
assert.notDeepEqual(old,n491)
let waited=0
for(i=492;i<600&&crowd(picture(i)).join()===crowd(d490).join();i++){waited++;await idle()}
assert(waited<8,'the new hour takes '+waited+' answers')
for(;i<600;i++){picture(i);if(i%4===0)await idle()}
assert.deepEqual(picture(600),n600,'another hour ends elsewhere')
assert(steps()-before<=4,'another hour takes '+(steps()-before)+' steps beside the pictures')
// A still shows the hour that it says.
s.hour=8
assert.deepEqual(picture(600,false),m600,'a still shows the people of before')
assert.deepEqual(picture(601),m601)
// Nobody helps any more: then it is worked out here.
workers.at(-1).onerror()
s.hour=23
picture(602);await idle()
assert.deepEqual(picture(603),l603,'without a worker the people of before stay for ever')
console.log(`traffic-ahead: ${s.time.toFixed(1)} s in Tokyo, ${played} steps beside the first 360 pictures, ${fell} for what was dropped, another hour after ${waited} answers`)
close()
