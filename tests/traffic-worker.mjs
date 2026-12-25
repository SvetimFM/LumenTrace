// Simulate both structured-clone boundaries with the actual worker module.
// A still or Gallery link far down the clock must not block the main
// thread on a full contact replay. A moment between two ticks needs both of them:
// the worker hands over the first one. Timings are reported independently.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'

let prompt,returned
globalThis.self={}
globalThis.Worker=class{
 postMessage(msg){
   assert.equal(msg.job.kind,'mesh')
   prompt=structuredClone(msg)
   globalThis.postMessage=(value,transfer=[])=>{
     returned=structuredClone(value,{transfer})
     this.onmessage({data:returned})
   }
   self.onmessage({data:prompt})
 }
}
await import('../dist/district-worker.js')
const {street,attach,buildCity}=await import('../dist/streets.js')
const {actorFrame}=await import('../dist/actor-frame.js')
const {scheduleEdit}=await import('../dist/world-edits.js')
const {trafficWork}=await import('../dist/traffic-time.js')
const {mesh}=await import('../dist/stream.js')
for(const key of ['seattle','tokyo']){
 const map=JSON.parse(read('dist/locations/'+key+'.json'))
 attach(key,map)
 const s=street(key,key)
 s.time=16.03125
 scheduleEdit(s,1.5,{objects:[{x:0,y:1,z:-16,r:5,form:1,angle:0}]})
 scheduleEdit(s,9.125,{objects:[]})
 scheduleEdit(s,14.375,{power:3.7})
 s.photo='private-local-image'
 const expected=actorFrame(s,buildCity(s),false)
 const fresh=attach(key,structuredClone(map))
 const city=await mesh(s,fresh)
 const before=trafficWork(fresh)
 const here=actorFrame(s,city,false)
 const work=trafficWork(fresh)
 assert.deepEqual(here.dynamic,expected.dynamic)
 assert.equal(here.key,expected.key)
 assert(!JSON.stringify(prompt.job).includes(s.photo))
 assert(!JSON.stringify(prompt.job).includes('"power"'))
 console.log(key,'initial main thread steps',work.steps-before.steps,'checkpoint bytes',before.bytes)
 assert(work.steps-before.steps<=2,'cold Gallery link replayed the entire simulation on the main thread')
 assert(before.bytes>0&&before.bytes<=1024*1024)
 // A repeat view needs no extra solver work on either thread.
 const next=await mesh(s,fresh)
 assert(!prompt.job.motion)
 assert.deepEqual(actorFrame(s,next,false).dynamic,expected.dynamic)
 assert.equal(trafficWork(fresh).steps,work.steps)
}
