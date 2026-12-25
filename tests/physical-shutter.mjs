// An open shutter at t=1 is the same observation in the viewfinder,
// the public still tool and a 1x take before compression. Choose exact
// binary times to exclude different IEEE-754 round trips in this test.
import assert from 'node:assert/strict'
import {nodeRoom,closeRoom,chartCanvas} from './node-room.mjs'
import {captureTrack} from '../dist/track.js'
import {renderFilm} from '../dist/agent-film.js'
import {capture,exposeFrame} from '../dist/exposure.js'
import {worldState,stateAt} from '../dist/observation.js'
import {generate} from '../dist/world.js'
import {waterfrontView} from './seattle.mjs'
import {selection,startDetail,detailZoom} from '../dist/inspection.js'
import {sitePick} from './seattle.mjs'

// The still always has the sensor's 3 to 2, so the take does as well.
const width=60,height=40,gate={width,height},n=4,bounces=5
const ctrl=new AbortController(),signal=ctrl.signal
const room=await nodeRoom(generate(7,8101),width,height,2)
chartCanvas()
globalThis.FileReader=class{
 async readAsDataURL(blob){
   this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64')
   this.onload()
 }
}
const image=canvas=>canvas.getContext('2d').getImageData(0,0,width,height).data
const failures=[]
async function compare(initial,city){
 const base=stateAt(worldState(initial),.75)
 base.shutter=.125
 const s=stateAt(worldState(base),1)
 room.scene=s;room.city=city
 const choice={side:width,n,bounces,raw:1}
 const current={scene:s,side:960,city}
 const trace=[]
 const manual=await exposeFrame(room,choice,signal,()=>{},{...current,
   readLinear:(data,o)=>trace.push([data.slice(),o.frame])})
 const bytes=Buffer.from(await manual.raw.arrayBuffer())
 const pixels=image(manual.canvas)
 const still=await capture(room,choice,signal,()=>{})
 assert(bytes.equals(Buffer.from(await still.raw.arrayBuffer())),'UI changed the DNG')
 const video=async(frames,rate=1)=>{
   const fps=4,scene=frames===1?s:base
   const track=captureTrack(scene,{fps,speed:rate,duration:frames/fps},frames,gate)
   const images=[]
   await renderFilm({room,base:scene,...gate,frames,fps,samples:n,bounces,raw:true,...track,
      readLinear:(data,o)=>trace.push([data.slice(),o.frame]),
      onFrame:async ({canvas,raw})=>images.push([image(canvas),Buffer.from(await raw.arrayBuffer())])})
   return images
 }
 const [single]=await video(1),[,middle]=await video(3)
 const errors=[single,middle].map(([rgb,dng],j)=>{
   const [linear,frame]=trace[j===0?1:3]
   const [ref,refFrame]=trace[0]
   assert.deepEqual(frame.camera,refFrame.camera)
   assert.equal(frame.time,refFrame.time)
   let error=0,max=0
   for(let k=0;k<linear.length;k++){
     const d=Math.abs(linear[k]-ref[k])
     error+=d;max=Math.max(d,max)
   }
   const same=bytes.equals(dng)&&pixels.every((v,i)=>v===rgb[i])
   return {mae:error/ref.length,max,same}
 })
 if(errors.some(x=>!x.same||x.max))failures.push(s.type)
 console.log('family',s.type,s.echo??'',JSON.stringify(errors))
}
try{
 for(const type of [7,10,13,9,0]){
   const s=generate(type,8322)
   await compare(s)
   if(type===10)for(const echo of [1,2])await compare({...s,echo})
 }
 const {g,city}=waterfrontView({time:.4})
 const w=640,h=360,x=248,y=188
 const hit=await sitePick(g,city,w,h,x,y)
 assert(startDetail(g,selection(hit),undefined,{x,y,w,h}))
 detailZoom(g,0,true)
 await compare(g,city)
 assert.deepEqual(failures,[],'different linear film, DNG or developed pixels on the same shutter')
}finally{await closeRoom()}
