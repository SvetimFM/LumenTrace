// A browser gives a worker half the stack or less that Node has. A list of a
// whole city must never go into a call as its arguments: the page would fall
// back to building on its own thread, and stand still for as long.
import assert from 'node:assert/strict'
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import {readFileSync as read} from 'node:fs'
import {fileURLToPath} from 'node:url'

const places=['tokyo','seattle','nyc','paris','london','venice','town']
if(isMainThread){
 const built=await Promise.all([0,1].map(async half=>{
   const rows=[]
   for(const key of places.filter((_,i)=>i%2===half))rows.push(await new Promise((done,fail)=>{
     const worker=new Worker(fileURLToPath(import.meta.url),{workerData:key,resourceLimits:{stackSizeMb:.5}})
     worker.once('message',done);worker.once('error',e=>fail(new Error(key+': '+e.message,{cause:e})))
   }))
   return rows
 }))
 const rows=built.flat()
 assert.equal(rows.length,places.length)
 for(const {key,solids} of rows)assert(solids.every(n=>n>3000),key+' is there')
 assert(rows.find(q=>q.key==='town').walls>30000,'the town is large enough to tell')
 console.log('worker stack:',rows.map(q=>q.key+' '+q.solids.join('/')).join(', '))
}else{
 const key=workerData,{district}=await import('../dist/district.js'),{street,attach,detailView}=await import('../dist/streets.js')
 let g
 if(key==='town'){
   const {tilesOf,box}=await import('./tiles-fixture.mjs'),{extract}=await import('../dist/live-map.js'),{unproject}=await import('../dist/mapdata.js')
   const home=unproject(8415.026,5384.026)
   g=await extract(...home,tilesOf(home,{building:Array.from({length:2500},(_,i)=>[{render_height:8+i%9},'area',box(-480+(i%50)*20,-480+Math.floor(i/50)*20,6)]),
     transportation:[-90,10,110].map(z=>[{class:'minor'},'line',[-300,z,300,z]])}))
 }else g=JSON.parse(read('dist/locations/'+key+'.json'))
 attach(key,g)
 const s=street(key,key,'2026-06-14',14),solids=[];let walls=0
 for(const y of [s.target[1],150]){
   const scene={...s,target:[s.target[0],y,s.target[2]]},city=await district({kind:'mesh',scene,view:detailView(scene),g})
   solids.push(Math.floor(city.static.length/16));walls=Math.max(walls,city.boundaries.length)
 }
 parentPort.postMessage({key,solids,walls})
}
