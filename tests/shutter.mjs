import assert from 'node:assert/strict'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {generate} from '../dist/world.js'
import {exposeFrame,traceShutter} from '../dist/exposure.js'
import {renderFilm} from '../dist/agent-film.js'
import {pathFor} from '../dist/agent-camera.js'
import {saveFrame} from '../dist/drape.js'
async function test(){
 const base=generate(9,9909),width=96,height=64,samples=4,bounces=4
 const room=await nodeRoom(base,width,height,3)
 const signal=new AbortController().signal
 const choice={side:width,n:samples,bounces,raw:1}
 const print=await exposeFrame(room,choice,signal,()=>{},{scene:base,side:960})
 const pixels=print.canvas.image.data
 const shot=[]
 await renderFilm({room,base,width,height,samples,bounces,raw:true,onFrame:({canvas,raw})=>shot.push([canvas.image.data,raw])})
 assert.deepEqual(await print.raw.arrayBuffer(),await shot[0][1].arrayBuffer())
 assert.deepEqual(pixels,shot[0][0])
 const record=async(options={})=>{
   const logged=[],frames=[]
   await renderFilm({room,base,width,height,samples,bounces,frames:3,fps:8,
     poseAt:i=>{logged.push(i);return {time:1.25,yaw:base.yaw+.45*i}},
     onFrame:({scene,canvas,stats},i)=>{
       assert.equal(scene.time,options.poseAt?base.time:1.25)
       assert.equal(stats.n,samples)
       frames.push(canvas.image.data.slice())
     },...options})
   return {logged,frames}
 }
 const a=await record()
 assert(a.logged.some(i=>!Number.isInteger(i)),'moving lens not evaluated inside exposure')
 assert.notDeepEqual(a.frames[0],a.frames[1])
 const still=await record({poseAt:()=>({time:base.time})})
 assert(still.frames.every(row=>row.every((v,i)=>v===pixels[i])),'pre-encode frame differs')
 room.backend='auto'
 let attempts=0
 room.gpu={photo(){attempts++;throw Error('Simulated device loss')}}
 assert.deepEqual((await record()).frames,a.frames)
 assert.equal(attempts,1)
 // Complete one partial exposure before dropping the device. None of
 // that radiance can enter the restarted exposure, including flash red.
 for(const type of [9,10]){
   const scene=saveFrame(generate(type,502))
   scene.shutter=.24
   if(type===10)scene.echo=2
   room.scene=scene
   let submissions=0
   room.backend='auto';room.photoFailed=false
   room.gpu={label:'Test only',photo(){return {
     dispose(){},
     async band(w,h,y,rows,n,progress){
       if(++submissions===2)throw Error('Lost at sample boundary')
       progress(w*rows*n)
       return new Float32Array(3*w*rows).fill(350*n)
     }
   }}}
   const recovered=await traceShutter(room,choice,signal,()=>{},{scene,unfiltered:true})
   assert.equal(submissions,2)
   assert.equal(recovered.stats.backend,'WASM')
   assert(recovered.stats.fallback&&/sample boundary/.test(recovered.stats.reason))
   room.backend='cpu'
   const fresh=await traceShutter(room,choice,signal,()=>{},{scene,unfiltered:true})
   assert.deepEqual(recovered.linear,fresh.linear,'partial lost film entered restart')
   console.log('Discarded partial exposure for',type,recovered.stats.shutterSamples)
 }
 room.backend='cpu'
 for(const type of [7,10]){
   const base=saveFrame(generate(type,7))
   room.scene=base
   const row=[]
   const restart=async()=>renderFilm({room,base,width,height,samples:1,bounces,frames:4,
     poseAt:i=>({time:base.time+[0,.2,.4,.2][Math.round(i)]}),
     onFrame:({canvas})=>row.push(canvas.image.data.slice())})
   await restart()
   assert.deepEqual(row[1],row[3])
   assert.notDeepEqual(row[0],row[2])
 }
 console.log('Developed frame and DNG equality, timed shutter, GPU retry and backward seek passed')
}
try{await test()}finally{await closeRoom()}
