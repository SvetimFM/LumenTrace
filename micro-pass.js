// Fast preview, settled image and capture all consume the same fixed-point
// field address. Only the latter two allocate a traceable relief patch.
import {wingGeometry,wingProjection} from './wing.js?v=46610664ed1b'

export function microscopeRenderer(module){
 const a=new WebAssembly.Instance(module,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
 let venation=false
 return async function expose({w,h,data,snapshot,quality},valid=()=>true,pause=null){
   const path=quality>1,spp=quality===3||path&&snapshot.mode===8&&snapshot.z<2?4:1
   if(w<1||h<1||w>1920||h>1920||data.length!==20)throw RangeError('Invalid slide size')
   let last=performance.now()
   const params=new Float32Array(a.memory.buffer,a.input(),26)
   params.set(data)
   if(path){
     if(snapshot.mode===8){
       if(!venation){
         new Float32Array(a.memory.buffer,a.blocks(),wingGeometry().length).set(wingGeometry())
         venation=true
       }
       params.set(wingProjection(snapshot,w,h),20)
     }
     const n=a.microPrepare(w,h,snapshot.seed)
     if(!n)throw Error('Not enough memory for the microscope')
     for(let y=0;y<n;y+=12){
       a.microBuild(y,Math.min(n-y,12))
       if(pause&&performance.now()-last>21){
         await pause();last=performance.now()
         if(!valid())return {cancelled:true}
       }
     }
   }
   // microPrepare can grow the WASM heap. Read fresh views after it runs.
   const pixels=new Uint8ClampedArray(w*h*4)
   const out=new Float32Array(a.memory.buffer,a.output(),1920*12*3)
   for(let y=0;y<h;y+=12){
     const rows=Math.min(h-y,12)
     if(path)a.microTrace(y,rows,spp,4)
     else a.microscopic(w,h,y,rows)
     for(let j=y*w*4,i=0;i<w*rows*3;j+=4){
       // Keep the interactive slide's transfer curve. Average radiance before
       // display conversion, never gamma-encoded samples.
       pixels[j]=255*(path?Math.sqrt(out[i++]):out[i++])
       pixels[j+1]=255*(path?Math.sqrt(out[i++]):out[i++])
       pixels[j+2]=255*(path?Math.sqrt(out[i++]):out[i++])
       pixels[j+3]=255
     }
     if(pause&&performance.now()-last>21){
       await pause();last=performance.now()
       if(!valid())return {cancelled:true}
     }
   }
   return {pixels,backend:path?'Path tracing':'WASM',spp}
 }
}
