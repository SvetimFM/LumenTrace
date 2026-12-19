import {setFrame} from './bracket.js?v=217fbe275e73'
import {cloth} from './drape.js?v=217fbe275e73'
import {exposeFrame,resolution} from './exposure.js?v=217fbe275e73'

// A take owns a simulation snapshot and holds a single shutter lock. Its
// timeline depends on the frame index, never the renderer or encoder speed.
// The consumer must finish reading the reusable canvas before resolving.
export async function renderFilm({
 room,base,width,height,samples,bounces=room.bounces??10,spectral=room.spectral,raw=false,
 frames=1,fps=24,signal=new AbortController().signal,poseAt=()=>({}),progress=()=>{},onFrame
}){
 signal.throwIfAborted()
 if(room.exporting)throw Error('The shutter is already open.')
 if(![width,height,frames].every(n=>Number.isSafeInteger(n)&&n>0)
    ||!(Number.isFinite(fps)&&fps>0))throw RangeError('Invalid film dimensions or timing.')
 const scene=structuredClone(base)
 const choice={side:Math.max(width,height),n:samples,bounces,spectral,raw:+!!raw,coating:room.coating}
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 if(scene.type===10)cloth(scene).texture=cloth(room.scene).texture
 // Leave live collision bodies, wall stamps and the active detail mesh alone.
 const city=scene.type===6?{...room.city,walls:null,bodies:[],contactStamp:0}:null
 const film={scene,canvas,city,side:Math.max(960,choice.side),spec:resolution(room,choice)}
 let lastTime=base.time,completed=0
 room.lock()
 try{
   for(let i=0;i<frames;i++){
     signal.throwIfAborted()
     const {time=base.time+i/fps,...pose}=poseAt(i)
     if(!Number.isFinite(time))throw RangeError('Invalid scene time.')
     if((scene.type===10||scene.type===7)&&time<lastTime)
       throw RangeError('Flowers and silk require forward scene time.')
     lastTime=time
     setFrame(scene,base,{...pose,at:time-base.time},film.city,film.side)
     const result=await exposeFrame(room,choice,signal,({done,total,backend})=>{
       // A lost device can restart the current frame on the CPU.
       completed=Math.max(completed,(i+.98*done/total)/frames)
       progress(completed,backend)
     },film)
     signal.throwIfAborted()
     await onFrame({...result,scene},i)
     signal.throwIfAborted()
     completed=(i+1)/frames
     progress(completed,result.stats.backend)
   }
 }finally{
   film.worker?.terminate()
   room.unlock()
 }
}
