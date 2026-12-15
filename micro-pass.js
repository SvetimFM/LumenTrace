// Fast preview, settled image and capture all consume the same fixed-point
// field address. Only the latter two allocate a traceable relief patch.
import {wingProbe} from './wing-field.js?v=3f580377ebbd'
import {exposeSensor} from './negative.js?v=3f580377ebbd'
import {dng} from './dng.js?v=3f580377ebbd'
import {wingGeometry,wingProjection,hindwing,objective} from './wing.js?v=3f580377ebbd'

// Three separable box passes approximate a Gaussian in linear light.
// Fractional weights on the outer taps match its variance continuously,
// including sub-pixel pupils. Storage outside the film is just two lines.
export function filterObjective(film,w,h,sigma){
 let a=new Float32Array(Math.max(w,h)),b=new Float32Array(a.length)
 for(let c=0;c<3;c++){
   if(sigma[c]<.1)continue
   const v=sigma[c]**2/3,r=Math.floor((Math.sqrt(1+12*v)-1)/2)
   const edge=(2*r+1)*(v-r*(r+1)/3)/(2*((r+1)**2-v)),inv=1/(2*r+1+2*edge)
   for(const vertical of [false,true]){
     const size=vertical?h:w,lines=vertical?w:h,step=vertical?3*w:3
     for(let line=0;line<lines;line++){
       const start=c+line*(vertical?3:3*w)
       for(let i=0;i<size;i++)a[i]=film[start+i*step]
       for(let pass=0;pass<3;pass++){
         let sum=(r+1)*a[0]
         for(let j=1;j<=r;j++)sum+=a[Math.min(j,size-1)]
         for(let i=0;i<size;i++){
           const next=a[Math.min(i+r+1,size-1)]
           b[i]=(sum+edge*(next+a[Math.max(0,i-r-1)]))*inv
           sum+=next-a[Math.max(0,i-r)]
         }
         const swap=a;a=b;b=swap
       }
       for(let i=0;i<size;i++)film[start+i*step]=a[i]
     }
   }
 }
}

export function microscopeRenderer(module){
 const a=new WebAssembly.Instance(module,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
 const probe=wingProbe(a)
 let venation=null
 return async function expose({w,h,data,snapshot,quality,detector,source},valid=()=>true,pause=null){
   const path=quality>1,spp=quality===3||path&&snapshot.mode===8&&snapshot.z<2?4:1
   if(w<1||h<1||w>1920||h>1920||data.length!==20)throw RangeError('Invalid slide size')
   let last=performance.now()
   const params=new Float32Array(a.memory.buffer,a.input(),26)
   const projection=path&&snapshot.mode===8?wingProjection(snapshot,w,h):null
   const field=projection?probe(source,snapshot,projection):null
   if(field?.uploaded)venation=null
   params.set(data)
   if(path){
     if(snapshot.mode===8){
       const geometry=wingGeometry(hindwing(snapshot))
       if(venation!==geometry){
         new Float32Array(a.memory.buffer,a.blocks(),geometry.length).set(geometry)
         venation=geometry
       }
       params.set(projection,20)
       params[5]=+!!field?.active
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
   const sigma=path&&snapshot.mode===8?objective(snapshot,w,h).sigma:null
   const film=detector||sigma&&sigma[0]>=.1?new Float32Array(w*h*3):null
   const pixels=new Uint8ClampedArray(w*h*4)
   const out=new Float32Array(a.memory.buffer,a.output(),1920*12*3)
   for(let y=0;y<h;y+=12){
     const rows=Math.min(h-y,12)
     if(path)a.microTrace(y,rows,spp,4)
     else a.microscopic(w,h,y,rows)
     if(film)film.set(out.subarray(0,w*rows*3),y*w*3)
     else for(let j=y*w*4,i=0;i<w*rows*3;j+=4){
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
   let digital=null
   if(film){
     if(sigma)filterObjective(film,w,h,sigma)
     if(detector){
       // The objective has already filtered this irradiance. Record charge
       // directly and keep the slide's transfer curve for the developed JPEG.
       const s={...detector,type:13,seed:snapshot.seed,auto:true,ev:0,stop:1,shutter:1}
       const shot=exposeSensor(film,w,h,s,detector.raw!==0)
       if(shot.codes)digital=dng(shot,s,'Simulated microscope exposure')
     }
     for(let i=0,j=0;i<film.length;j+=4){
       pixels[j]=255*Math.sqrt(film[i++])
       pixels[j+1]=255*Math.sqrt(film[i++])
       pixels[j+2]=255*Math.sqrt(film[i++])
       pixels[j+3]=255
     }
   }
   return {pixels,digital,field:!!field?.active,backend:path?'Path tracing':'WASM',spp}
 }
}
