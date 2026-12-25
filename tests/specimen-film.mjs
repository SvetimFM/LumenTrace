import assert from 'node:assert/strict'
import {readSlide} from '../dist/matter.js'
import {specimenScene,specimenInfo} from '../dist/specimen.js'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {captureTrack} from '../dist/track.js'
import {cameraPatch,catalog,describeCamera} from '../dist/agent-camera.js'
import {renderFilm} from '../dist/agent-film.js'
import {exposeFrame} from '../dist/exposure.js'
import {endField} from '../dist/inspection.js'

// A photograph is the whole sensor. The film has the same shape.
const width=126,height=84,aspect=width/height,frames=13,signal=new AbortController().signal
const m=readSlide('https://example.org/?slide=8&seed=8322')
m.aspect=aspect
const base=specimenScene(m),start=describeCamera(base).field
assert.equal(catalog().filter(x=>/^slide/.test(x.id)).length,9)
assert.equal(describeCamera(base).id,'slide8')
// Hold each matching pose over the whole shutter. In a moving shot
// clamping the ends gives different sample indices to different fields.
const plan={fps:12,duration:1,speed:0,easing:'linear',keyframes:[{at:1/12,field:start},{at:.5,field:endField},{at:11/12,field:start}]}
const room=await nodeRoom(base,width,height,2)
const track=captureTrack(base,plan,frames,{width,height})
const result=[]
try{
 const choice={side:width,n:2,bounces:4,raw:1}
 const still=await exposeFrame(room,choice,signal,()=>{},{scene:base,side:960})
 await renderFilm({room,base,frames,width,height,fps:plan.fps,samples:2,bounces:4,raw:true,...track,
   onFrame:async ({scene,raw,canvas,stats},i)=>{
     const field=start*(endField/start)**Math.max(0,1-Math.abs(6-i)/5)
     assert(Math.abs(stats.observation.field/field-1)<1e-9)
     assert.equal(specimenInfo(scene.specimen,aspect).field,stats.observation.field)
     const bytes=Buffer.from(await raw.arrayBuffer())
     if(i===6){
       for(const tag of ['Deep inelastic scattering','The smallest scale measured','Carbon-12','0.5 am'])assert(bytes.includes(tag),tag)
       assert(!bytes.includes('Illustrative model'))
     }
     result.push({bytes,pixels:canvas.image.data.slice()})
   }})
 assert.deepEqual(result.at(-1),result[0])
 assert.deepEqual(still.canvas.image.data,result[0].pixels)
 assert.deepEqual(Buffer.from(await still.raw.arrayBuffer()),result[0].bytes)
 assert.notDeepEqual(result[0],result[6])
 assert.equal(cameraPatch(base,{time:5}).specimen.time,5)
 console.log('Slide presets, physical field, shutter, worker film, DNG and scale metadata verified')
}finally{await closeRoom()}
