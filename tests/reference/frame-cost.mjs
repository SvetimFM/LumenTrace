// Drive actual production exposure sampling without tracing the film.
// Separate geometry preparation cost from full-frame path/encoding costs.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {openTake} from '../waterfront-take-fixture.mjs'
import {captureTrack,frameSampler} from '../../dist/track.js'
import {preparePlants} from '../../dist/plant-stream.js'
import {sceneFrame} from '../../dist/scene-frame.js'
import {resolveDistrict} from '../../dist/stream.js'
import {cachedPlantBytes} from '../../dist/instances.js'

const {pose,plan,width,fps,aspect,count,gate,signal,origin,base,room,close}=await openTake()
const {id}=JSON.parse(readFileSync('tests/waterfront-expected.json'))
const film={ground:{city:null},side:width}
const shot=frameSampler({room,base,film,signal,frames:count,fps,...captureTrack(base,plan,count,gate,origin)})
const indices=process.argv.length>2?process.argv.slice(2).map(Number):[383,432,475,506,568,756]
function summary(values){
 const rows=values.toSorted((a,b)=>a-b)
 return [.5,.95].map(p=>+rows[Math.ceil(p*rows.length)-1].toFixed(3))
}
try{
 for(const frame of indices){
   const t=performance.now()
   const centre=await shot(frame)
   const samples=await centre.exposureAt(pose.shutter,plan.samples)
   const thread=[],elapsed=[],bytes=[],packets=[]
   for(const part of samples){
     const start=performance.now()
     const {scene:s,city:source,projection}=part.resolve?await part.resolve():centre
     if(s.inspect)assert.equal(s.inspect.site.id,id)
     const city=await resolveDistrict(s,source,signal,film.ground)
     await preparePlants(s,city,aspect,signal,width)
     const cpu=process.threadCpuUsage()
     const {geometry:tree,dynamic}=sceneFrame(s,{city,projection,side:width,aspect,instant:true,bounces:plan.bounces,samples:plan.samples})
     const {user,system}=process.threadCpuUsage(cpu)
     thread.push((user+system)*.001)
     elapsed.push(performance.now()-start)
     const plants=(tree.detail?.byteLength??0)+(tree.vertices?.byteLength??0)
     packets.push(plants)
     bytes.push(plants+(dynamic?.byteLength??0))
   }
   console.log(JSON.stringify({frame,samples:thread.length,ms:+(performance.now()-t).toFixed(2),
     stepMs:summary(elapsed),threadMs:summary(thread),plantBytes:summary(packets),
     geometryBytes:summary(bytes),plantCache:cachedPlantBytes()}))
 }
}finally{await close()}
