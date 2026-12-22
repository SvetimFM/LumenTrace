// Wall time for a changing water surface, including worker transfers.
// Print percentiles separately from preparation and cold start.
import {pack,generate} from '../dist/world.js'
import {cpu} from '../dist/exposure.js'
import {nodeRoom,closeRoom} from './node-room.mjs'
import assert from 'node:assert/strict'

const scene=generate(4,1558),width=Number(process.argv[2]||224),height=Math.round(width*9/16)
const count=Number(process.env.REPS||9),refs=[]
const room=await nodeRoom(scene,width,height,1)
const ms=value=>Math.round(value*100)/100
try{
 for(const lanes of [1,2,4,6]){
   room.workerBudget=lanes
   const times=[]
   let cold
   for(let i=0;i<=count;i++){
     const start=performance.now()
     const engine=cpu(room,pack({...scene,time:(i+1)*.16}),null,null)
     const rgb=await engine.band(width,height,0,height,1,()=>{},()=>{})
     engine.dispose()
     const elapsed=performance.now()-start
     if(i)times.push(elapsed)
     else cold=elapsed
     if(lanes===1)refs[i]=rgb
     else assert.deepEqual(rgb,refs[i])
   }
   times.sort((a,b)=>a-b)
   const p=q=>ms(times[Math.ceil(q*times.length)-1])
   console.log(JSON.stringify({width,height,lanes,count,cold:ms(cold),p50:p(.50),p95:p(.95),p99:p(.99),times:times.map(ms)}))
 }
}finally{await closeRoom()}
