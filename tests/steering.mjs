// Drive the touch stick against a manual display clock, without a GPU.
import assert from 'node:assert/strict'
import {walker} from '../dist/walk.js'

let reads=0,paints=0,starts=0,finishes=0,t=performance.now(),tick
const nub={style:{}}
const pad={
 firstElementChild:nub,
 setPointerCapture(){},
 getBoundingClientRect(){reads++;return {left:0,top:0,width:100,height:100}}
}
globalThis.document={getElementById:id=>id==='stick'?pad:{},addEventListener(){}}
globalThis.addEventListener=()=>{}
globalThis.requestAnimationFrame=fn=>{assert(!tick);tick=fn;return 1}
globalThis.cancelAnimationFrame=()=>{tick=null}
function frame(){const fn=tick;tick=null;fn(t+=16)}
const scene={yaw:0,target:[0,1.6,0]}
walker({current:()=>scene,enabled:()=>true,room:{geometry:new Float32Array()},
 start:()=>starts++,finish:()=>finishes++,frame:()=>paints++})

const point=(clientX,clientY=50)=>({pointerId:3,clientX,clientY})
pad.onpointerdown(point(5))
for(let x=6;x<=95;x++)pad.onpointermove(point(x))
assert.equal(reads,1)
frame()
assert.equal(reads,2)
assert.equal(paints,1)
assert(scene.target[0]>0,'tick uses the newest stick direction')
assert.equal(nub.style.transform,'translate(30px,0px)')

pad.onpointermove(point(50))
for(let i=0;i<60&&tick;i++)frame()
assert(!tick,'no display callbacks while held still at center')
pad.onpointermove(point(50,5))
frame()
assert(scene.target[2]>0,'touch can resume after going idle')
pad.onpointermove(point(1))
pad.onlostpointercapture(point(1))
for(let i=0;i<60&&tick;i++)frame()
assert.equal(nub.style.transform,'','release discards queued position')
assert(!tick)
assert.equal(starts,1)
assert.equal(finishes,1)
console.log('Stick sampling, settling, resume and lost capture passed.')
