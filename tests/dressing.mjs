// A town opens with everybody dressed, and the page draws on while they are: the clothes are
// made in short steps before the first picture, which is then the same as without, and sooner.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'

// Each way in a thread of its own, because clothes once made are kept.
if(!isMainThread){
 const {attach,street,buildCity,trafficAt,moving}=await import('../dist/streets.js')
 const {trafficState}=await import('../dist/traffic-time.js'),{dressing}=await import('../dist/actors.js')
 const {geometrySide}=await import('../dist/spatial.js')
 attach('paris',JSON.parse(read('dist/locations/paris.json')))
 const s=street('paris','Paris'),city=buildCity(s),all=trafficAt(s,city,trafficState(s)),steps=[]
 let undressed=0
 if(workerData&&dressing){
   let last=0
   for(const n of dressing(s,city,all,geometrySide)){steps.push(n-last);last=n}
   undressed=all.filter(a=>!a.car&&!a.route?.pet&&!a.dress).length
 }
 const from=performance.now(),packet=moving(s,city,false,geometrySide),ms=performance.now()-from
 parentPort.postMessage({steps,undressed,ms,crowd:all.length,look:createHash('sha256').update(new Uint8Array(packet.buffer,packet.byteOffset,packet.byteLength)).digest('hex')})
}else{
 const run=way=>new Promise((yes,no)=>new Worker(new URL(import.meta.url),{workerData:way}).once('message',yes).once('error',no))
 // One after the other: they are timed.
 const plain=await run(false),dressed=await run(true)
 console.log({crowd:dressed.crowd,steps:dressed.steps.length,most:Math.max(...dressed.steps),first:[plain.ms,dressed.ms].map(Math.round)})
 assert(dressed.steps.length>=5,'the crowd is dressed in steps: '+dressed.steps.length)
 assert(Math.max(...dressed.steps)<dressed.crowd/2,'and never most of it in one')
 assert.equal(dressed.undressed,0,'nobody is left without clothes')
 assert(dressed.ms<.7*plain.ms,`the first picture finds them ready: ${dressed.ms|0} ms, ${plain.ms|0} ms without`)
 assert.equal(dressed.look,plain.look,'and is the same picture')
}
