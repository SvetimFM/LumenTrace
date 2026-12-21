import {places} from './streets.js?v=5e3975753feb'
import {frameSampler} from './track.js?v=5e3975753feb'
import {exposeFrame,resolution} from './exposure.js?v=5e3975753feb'

// A take owns a world snapshot and a single shutter lock. Fractions of a
// frame are legal pose indices. An offline encoder never advances time.
export async function renderFilm({
 room,base,width,height,samples,bounces=room.bounces??10,spectral=room.spectral,raw=false,
 frames=1,fps=24,signal=new AbortController().signal,poseAt=()=>({}),progress=()=>{},onFrame,
 resolvePose,readLinear
}){
 signal.throwIfAborted()
 if(room.exporting)throw Error('The shutter is already open.')
 if(![width,height,frames].every(n=>Number.isSafeInteger(n)&&n>0)
    ||!(Number.isFinite(fps)&&fps>0))throw RangeError('Invalid film dimensions or timing.')
 const choice={side:Math.max(width,height),n:samples,bounces,spectral,raw:+!!raw,coating:room.coating}
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 const city=base.type===6&&room.city?{...room.city,walls:null,bodies:[],contactStamp:0}:null
 const film={canvas,city,ground:{city,map:places.get(base.key)},side:Math.max(960,choice.side),spec:resolution(room,choice),readLinear}
 const sample=frameSampler({room,base,film,signal,poseAt,resolvePose,frames,fps})
 let completed=0
 room.lock()
 try{
   for(let i=0;i<frames;i++){
     signal.throwIfAborted()
     await sample(i)
     const result=await exposeFrame(room,choice,signal,({done,total,backend})=>{
       completed=Math.max(completed,(i+.98*done/total)/frames)
       progress(completed,backend)
     },film)
     signal.throwIfAborted()
     await onFrame({...result,scene:film.scene},i)
     signal.throwIfAborted()
     completed=(i+1)/frames
     progress(completed,result.stats.backend)
   }
 }finally{
   film.worker?.terminate()
   room.unlock()
 }
}
