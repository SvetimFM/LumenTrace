// A queue callback on a 60 Hz boundary can span a whole refresh,
// even when every single submission completed in time. Drive the
// actual preview controller with fixed-grid timing probes.
import assert from 'node:assert/strict'
import {Darkroom} from '../dist/darkroom.js'
const room=Object.assign(new Darkroom({getContext:()=>({})},()=>{}),{
 detail:'detail',target:60,reconstruct:true,displaySide:1920,detailFloor:922,
 floor:557,gpuSpeed:557,relief:true
})
const refresh=1000/60
let time=1000
function windowAt(n,fn){
 const log=[]
 for(let i=0;i<n;i++){
   const [interval,service,latency]=fn(room.gpuSpeed,i)
   time+=interval
   room.adjust(room.gpuSpeed,service,true,{now:time,latency})
   log.push(room.gpuSpeed)
 }
 return log
}
const paced=(size,i)=>{
 const jitter=[1.2,-2.2,2.5,-.5,-1.7,.7][i%6]
 if(size>870)return [refresh*1.15+jitter,18+jitter*.38,30+jitter]
 return [refresh+jitter,16.5+jitter*.54,23.4+jitter]
}
const width=windowAt(260,paced),tail=width.slice(-80)
console.log('60 Hz floor to plateau',width[0],width[100],Math.min(...tail),Math.max(...tail))
assert(Math.min(...tail)>=736,'Paced completions trapped a sharp frame at the safety floor')
assert(Math.max(...tail)<=940,'Unbounded pressure on the presentation queue')
const high=room.gpuSpeed
windowAt(12,()=>[38,35,50])
assert(room.gpuSpeed<.85*high)
const low=room.gpuSpeed
windowAt(140,()=>[refresh,7,9])
assert(room.gpuSpeed>low&&room.gpuSpeed>=922)
room.detail='native'
const at=room.gpuSpeed
windowAt(20,()=>[72,64,102])
assert.equal(room.gpuSpeed,at)

// Recorded first-use service time looking into a full-gate flower. At
// this load a fixed 24% step traps the viewfinder in long GPU submissions
// for several seconds. Keep the cold compile exception, then recover
// within three warmed timing probes. Ignore late fences from old grids.
for(const detail of ['fast','detail']){
 Object.assign(room,{detail,gpuSpeed:1440,relief:false,
   floor:detail==='fast'?480:922,motionStamp:0,cadence:null})
 const widths=windowAt(4,size=>{
   const service=3+1041*(size/1440)**2
   return [service,service,service*1.8]
 })
 console.log('Long frame',detail,widths)
 assert.equal(widths[0],1440,'Cold compile time selected the motion grid')
 assert(widths.at(-1)<=400&&widths.at(-1)>=320,'Slow recovery from the long frame')
 const budget=room.gpuSpeed
 for(let k=0;k<4;k++)room.adjust(1440,1044,true,{now:time+=10,latency:1894})
 assert.equal(room.gpuSpeed,budget,'Previous grid changed the new budget')
}
