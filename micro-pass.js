// Rebase the same field address for every exposure. The relief is built
// once per grid and all refinements accumulate on scene-linear film.
import {passes} from './transport.js?v=1b325994520c'
import {wingProbe} from './wing-field.js?v=1b325994520c'
import {exposeSensor} from './negative.js?v=1b325994520c'
import {dng} from './dng.js?v=1b325994520c'
import {wingGeometry,wingProjection,hindwing,objective} from './wing.js?v=1b325994520c'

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
 return async function expose({w,h,data,snapshot,quality,detector,source,coarse},valid=()=>true,pause=null,progress=null){
   if(w<1||h<1||w>1920||h>1920||data.length!==20)throw RangeError('Invalid slide size')
   if(!valid())return {cancelled:true}
   if(quality===2&&coarse&&progress){
     const [width,height]=coarse
     const step=await expose({w:width,h:height,data,snapshot,quality:1,source},valid,pause)
     if(step.cancelled||!valid())return {cancelled:true}
     progress({...step,progress:true,grid:coarse})
   }
   let last=performance.now()
   const projection=snapshot.mode===8?wingProjection(snapshot,w,h):null
   const field=projection?probe(source,snapshot,projection):null
   if(field?.uploaded)venation=null
   const params=new Float32Array(a.memory.buffer,a.input(),26)
   params.set(data)
   if(projection){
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
     if(pause&&performance.now()-last>16){
       await pause();last=performance.now()
       if(!valid())return {cancelled:true}
     }
   }
   // microPrepare may grow the WASM heap and invalidate older views.
   const out=new Float32Array(a.memory.buffer,a.output(),1920*12*3)
   const film=new Float32Array(w*h*3)
   const sigma=projection?objective(snapshot,w,h).sigma:null
   const spp=quality===1?1:4
   for(const {sample,count:batch,last:final} of passes(spp,progress&&quality===2?1:spp)){
     if(!valid())return {cancelled:true}
     for(let y=0;y<h;y+=12){
       const rows=Math.min(h-y,12),offset=y*w*3
       a.microFilm(y,rows,sample,batch,4)
       if(!sample)film.set(out.subarray(0,w*rows*3),offset)
       else for(let j=0;j<w*rows*3;j++)film[offset+j]+=out[j]
       if(pause&&performance.now()-last>16){
         await pause();last=performance.now()
         if(!valid())return {cancelled:true}
       }
     }
     // Publish at 1, 2 and 4 samples. The detector runs only on the final
     // capture. Never accumulate blurred or gamma-encoded intensities.
     if(!final&&(!progress||quality!==2||sample===2))continue
     const count=sample+batch,blur=sigma&&sigma[0]>=.1
     const image=blur&&!final?film.slice():film
     if(blur)filterObjective(image,w,h,sigma)
     let digital=null
     if(detector&&final){
       if(count>1)for(let j=0;j<image.length;j++)image[j]/=count
       const s={...detector,type:13,seed:snapshot.seed,auto:true,ev:0,stop:1,shutter:1}
       const shot=exposeSensor(image,w,h,s,detector.raw!==0)
       if(shot.codes)digital=dng(shot,s,'Simulated microscope exposure')
     }
     const pixels=new Uint8ClampedArray(w*h*4),scale=detector&&final?1:1/count
     for(let i=0,j=0;i<image.length;j+=4){
       pixels[j]=255*Math.sqrt(image[i++]*scale)
       pixels[j+1]=255*Math.sqrt(image[i++]*scale)
       pixels[j+2]=255*Math.sqrt(image[i++]*scale)
       pixels[j+3]=255
     }
     const frame={pixels,digital,field:!!field?.active,backend:'Path tracing',spp:count}
     if(final)return frame
     progress({...frame,progress:true})
   }
 }
}
