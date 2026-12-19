// One shutter lock, timeline and encoder for all instruments. The camera
// moves, while simulation time stays pinned at the picked surface.
import {framePosition,scalePath} from './scale-path.js?v=85795f56c66f'
import {orbitalMatch} from './scale-loop.js?v=85795f56c66f'
import {createVideo} from './agent-video.js?v=85795f56c66f'
import {slideParams} from './matter.js?v=85795f56c66f'
import {wingSource} from './wing-field.js?v=85795f56c66f'
import {microscopeRenderer} from './micro-pass.js?v=85795f56c66f'
import {earthOpening} from './earth-zoom.js?v=85795f56c66f'
import {mesoBridge} from './meso.js?v=85795f56c66f'
import {exposeFrame,resolution} from './exposure.js?v=85795f56c66f'
import {places} from './streets.js?v=85795f56c66f'
import {cloth} from './drape.js?v=85795f56c66f'

function frame(width,height){
 const c=document.createElement('canvas')
 c.width=width;c.height=height
 return c
}
function copy(source){
 const c=frame(source.width,source.height)
 c.getContext('2d',{alpha:false}).drawImage(source,0,0)
 return c
}

// Keep at most one worker request in flight. The in-process fallback
// cooperatively yields between strips on devices without module workers.
function microscopeFilm(room,slide,w,h,samples,signal){
 let worker,local,sent=false,rejectPending
 const module=room.previewAssets.module,source=wingSource(room,slide)
 const abort=()=>{worker?.terminate();rejectPending?.(signal.reason)}
 signal.addEventListener('abort',abort,{once:true})
 try{worker=new Worker('./matter-worker.js?v=85795f56c66f',{type:'module'})}catch{}
 async function render(snapshot){
   signal.throwIfAborted()
   const task={w,h,snapshot,data:slideParams(snapshot),quality:samples===1?1:3}
   let result
   if(worker){
     try{
       result=await new Promise((resolve,reject)=>{
         rejectPending=reject
         worker.onmessage=({data})=>{
           if(data.error)reject(Error(data.error))
           else if(!data.progress&&!data.working)resolve(data)
         }
         worker.onerror=e=>{e.preventDefault();reject(Error(e.message))}
         worker.onmessageerror=()=>reject(Error('Film worker unavailable'))
         worker.postMessage(sent?task:{...task,module,source})
         sent=true
       })
     }catch{
       worker.terminate();worker=null
       signal.throwIfAborted()
     }finally{rejectPending=null}
   }
   if(!result){
     local??=microscopeRenderer(module)
     result=await local({...task,source},()=>!signal.aborted,()=>new Promise(resolve=>setTimeout(resolve,0)))
   }
   signal.throwIfAborted()
   return new ImageData(result.pixels,w,h)
 }
 return {render,dispose(){signal.removeEventListener('abort',abort);worker?.terminate()}}
}

export async function renderScaleFrames({room,scene,slide,chosen,width,height,frames,samples=1,
 from,to,roundTrip=false,loop=false,signal=new AbortController().signal,progress=()=>{},onFrame}){
 signal.throwIfAborted()
 if(room.exporting)throw Error('The shutter is already open.')
 if(![width,height].every(n=>Number.isInteger(n)&&n>=2&&n<=1920&&n%2===0))
   throw RangeError('Choose even film dimensions up to 1920 pixels.')
 if(loop&&(from!=='earth'||to!=='quarks'||roundTrip||frames<12))
   throw RangeError('Loop to Earth needs a one-way Earth to quarks take of at least 12 frames.')
 const tail=loop?Math.max(2,Math.round(.09*frames)):0
 let opening,match
 const route=scalePath({scene,slide,chosen,width,height,from,to})
 framePosition(0,frames,roundTrip)
 const {wide}=route
 const globe=route.orbit?earthOpening(wide,{width,height,module:room.previewAssets.module,
   map:places.get(wide.surround?.ground?.key??wide.key),samples,signal,coating:room.coating}):null
 const canvas=frame(width,height),ctx=canvas.getContext('2d',{alpha:false})
 const choice={side:Math.max(width,height),n:samples,bounces:room.bounces??10,
   spectral:room.spectral,raw:0,coating:room.coating}
 const city=room.city?{...room.city,walls:null,bodies:[],contactStamp:0}:null
 const film={city,canvas,side:Math.max(960,choice.side),spec:resolution(room,choice)}
 let scope,bridge
 // Stable object identity keeps the private cloth simulation and garden
 // caches alive throughout the shot. Only projection changes per frame.
 const local=wide?{...wide}:null
 if(local?.type===10)cloth(local).texture=cloth(room.scene).texture
 async function lens(pose){
   if(pose.type===local.type){
     delete local.inspect;delete local.landing
     film.scene=Object.assign(local,pose)
   }else film.scene=pose
   await exposeFrame(room,choice,signal,()=>{},film)
 }
 async function micro(m){
   scope??=microscopeFilm(room,slide,width,height,samples,signal)
   ctx.putImageData(await scope.render(m),0,0)
 }
 async function join(){
   await lens(route.macro)
   const outside=copy(canvas),{door}=route
   let wide
   if(door.mode!==8&&route.bridge.startNm>4*route.bridge.endNm){
     await micro({...door,z:-2})
     wide=copy(canvas)
   }
   await micro(door)
   return mesoBridge(outside,copy(canvas),{...route.bridge,wide,angle:door.angle})
 }
 room.lock()
 try{
   for(let i=0;i<frames;i++){
     signal.throwIfAborted()
     if(i>=frames-tail){
       match??=orbitalMatch(copy(canvas),opening)
       match(ctx,(i-frames+tail+1)/tail)
       await onFrame(canvas,i)
       progress((i+1)/frames,'Loop to Earth')
       continue
     }
     const shot=route.sample(framePosition(i,frames-tail,roundTrip))
     progress(i/frames,shot.label)
     switch(shot.kind){
       case 'earth':ctx.drawImage(await globe.render(shot.t),0,0);break
       case 'ground':await lens(globe.pose(shot.t));break
       case 'lens':await lens(shot.scene);break
       case 'bridge':
         bridge??=await join()
         bridge(ctx,shot.t)
         break
       case 'scope':await micro(shot.slide);break
     }
     signal.throwIfAborted()
     if(loop&&i===0)opening=copy(canvas)
     await onFrame(canvas,i)
     signal.throwIfAborted()
     progress((i+1)/frames,shot.label)
   }
 }finally{
   film.worker?.terminate()
   scope?.dispose()
   globe?.dispose()
   room.unlock()
 }
}
export async function renderScaleVideo(options){
 const {fps,seconds,onFrame}=options
 const frames=Math.round(seconds*fps)
 const encoder=await createVideo({...options,frames})
 try{
   await renderScaleFrames({...options,frames,onFrame:async(canvas,i)=>{
     await encoder.add(canvas)
     await onFrame?.(canvas,i)
   }})
   return await encoder.finish()
 }finally{encoder.close()}
}
