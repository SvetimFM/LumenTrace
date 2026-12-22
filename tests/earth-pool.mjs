import assert from 'node:assert/strict'
import {nodeRoom,chartCanvas,closeRoom} from './node-room.mjs'
import {earthLanes} from './earth-lanes.js'
import {generate} from '../dist/world.js'
await nodeRoom(generate(0,8322),420,252,1)
chartCanvas()
try{
 const run=(lanes,fallback=false)=>earthLanes({lanes,rounds:1,fallback},id=>import('../dist/'+id+'.js'))
 const one=await run(1),five=await run(5)
 for(const [label,r] of Object.entries(one)){
   if(label==='negative'){assert.equal(r,five[label]);continue}
   const b=five[label]
   assert.equal(r.signature,b.signature,label)
   assert(!r.rows&&b.rows&&b.active===5,label)
   console.log(label,'one and five workers',r.ms[0].toFixed(2),b.ms[0].toFixed(2),'ms')
 }
 assert.equal(await run(5,true),one.orbit.signature)
 console.log('Earth and survey replay, DNG, cancellation and worker recovery passed')
}finally{await closeRoom()}
