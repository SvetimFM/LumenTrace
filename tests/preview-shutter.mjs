// The settled full-density film has no draft samples. Compare it before
// reconstruction against the same unfiltered sensor exposure and budget.
import assert from 'node:assert/strict'
import {generate} from '../dist/world.js'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {traceShutter} from '../dist/exposure.js'
import {waterfrontView,sitePick} from './seattle.mjs'
import {selection,startDetail,detailZoom} from '../dist/inspection.js'
import {saveFrame} from '../dist/drape.js'
import {warm} from '../dist/stream.js'

const width=96,height=54,n=4,signal=AbortSignal.timeout(90000)
const room=await nodeRoom(generate(7),width,height,2)
const check=async s=>{
 s.shutter=.125
 const ready=Promise.withResolvers()
 room.feedback=name=>{if(name==='ready')ready.resolve()}
 room.still=n;room.detail='native';room.bounces=5;room.covers.clear()
 room.update(s)
 const id=setTimeout(()=>ready.reject(Error('settling timeout')),15000)
 try{await ready.promise}finally{clearTimeout(id)}
 const {sum,w,h}=room.output
 assert.deepEqual([w,h,room.output.n,room.output.quality],[width,height,n,1])
 room.lock()
 const side=room.lodSide??1440
 const photo=await traceShutter(room,{side:width,n,bounces:room.bounces},signal,()=>{},{scene:s,side,unfiltered:true})
 const raw=photo.linear
 let high=0,mean=0
 for(let i=0;i<raw.length;i++){
   const d=Math.abs(raw[i]-sum[i]/n)
   mean+=d
   high=Math.max(high,d)
 }
 console.log('family',s.type,s.echo??'',high,mean/raw.length)
 room.cover(true)
 room.unlock()
 return high
}
const results=[]
try{
 for(const type of [7,10,13,0,4]){
   const scene=saveFrame(generate(type,8322))
   results.push(await check(scene))
   if(type===10)for(const echo of [1,2])results.push(await check({...scene,echo}))
 }
 const {g,city}=waterfrontView({time:.4})
 const x=248,y=188,w=640,h=360
 const hit=await sitePick(g,city,w,h,x,y)
 assert(startDetail(g,selection(hit),undefined,{x,y,w,h}))
 detailZoom(g,3,true)
 await warm(g)
 results.push(await check(g))
 assert.equal(Math.max(...results),0,'viewfinder film does not match the shutter')
}finally{await closeRoom()}
