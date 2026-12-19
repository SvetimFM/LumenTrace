// Rebase the same field address for every exposure. The relief is built
// once per grid and all refinements accumulate on scene-linear film.
import {depthPlate,describeDepth,unitLabel} from './matter-depth.js?v=a2675409e454'
import {passes} from './transport.js?v=a2675409e454'
import {wingProbe} from './wing-field.js?v=a2675409e454'
import {exposeSensor} from './negative.js?v=a2675409e454'
import {dng} from './dng.js?v=a2675409e454'
import {wingGeometry,wingProjection,hindwing,objective} from './wing.js?v=a2675409e454'

// Three separable box passes approximate a Gaussian in linear light.
// Fractional weights on the outer taps match its variance continuously,
// including sub-pixel pupils. Storage outside the film is just two lines.
export function filterObjective(film,w,h,sigma){
 for(const _ of filterLines(film,w,h,sigma)){}
}
function* filterLines(film,w,h,sigma){
 let a=new Float32Array(Math.max(w,h)),b=new Float32Array(a.length)
 for(let c=0;c<3;c++){
   if(sigma[c]<.1)continue
   const v=sigma[c]**2/3,r=Math.floor((Math.sqrt(1+12*v)-1)/2)
   const edge=(2*r+1)*(v-r*(r+1)/3)/(2*((r+1)**2-v)),inv=1/(2*r+1+2*edge)
   for(const vertical of [false,true]){
     const size=vertical?h:w,lines=vertical?w:h,step=vertical?3*w:3
     for(let line=0;line<lines;line++){
       if((line&31)===31)yield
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

function display(image,pixels,scale,offset=0){
 for(let i=0,j=offset;i<image.length;j+=4){
   pixels[j]=255*Math.sqrt(image[i++]*scale)
   pixels[j+1]=255*Math.sqrt(image[i++]*scale)
   pixels[j+2]=255*Math.sqrt(image[i++]*scale)
   pixels[j+3]=255
 }
}

export function microscopeRenderer(module,{sliceMs=16}={}){
 const a=new WebAssembly.Instance(module,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
 const probe=wingProbe(a)
 let venation=null,relief=null
 // A single motion and settled film suffice for the objective controls.
 // Keep retained RGB floats below 16 MiB, including a 4:3 tablet view.
 const films=[]
 return async function expose({w,h,data,snapshot,quality,detector,source,coarse,refocus=false,bridge=false},valid=()=>true,pause=null,progress=null){
   if(w<1||h<1||w>1920||h>1920||data.length!==20)throw RangeError('Invalid slide size')
   if(!valid())return {cancelled:true}
   const model=depthPlate(snapshot),optical=!model||model.alpha<1
   const projection=optical&&snapshot.mode===8?wingProjection(snapshot,w,h):null
   const field=projection?probe(source,snapshot,projection):null
   if(field?.uploaded)venation=null
   if(!projection||field?.uploaded||quality===3||quality===1&&!bridge&&!refocus)films.length=0
   // The lamp direction changes the transport but never the relief.
   // A changed source forces a fresh probe and invalidates its film.
   const shape=[w,h,snapshot.seed,...data.slice(0,16),data[18],data[19],
     ...(projection?[+hindwing(snapshot),...projection]:[])].join('/')
   const retain=!model&&projection&&!detector&&!bridge&&quality<3&&w*h<=(quality===1?120000:1280*960)
   const key=retain?[shape,data[16],data[17],snapshot.angle,!!field?.active].join('/'):null
   const cached=retain&&refocus&&films[quality]?.key===key?films[quality].film:null
   if(!bridge&&!cached)films[quality]=null
   if(quality===2&&coarse&&progress&&!cached){
     const [width,height]=coarse
     const step=await expose({w:width,h:height,data,snapshot,quality:1,bridge:true},valid,pause)
     if(step.cancelled||!valid())return {cancelled:true}
     progress({...step,progress:true,grid:coarse})
   }
   let last=performance.now()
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
   const n=optical?a.microPrepare(w,h,snapshot.seed):1
   if(model&&!a.depthPrepare(w,h,model.key,model.material,model.nm,model.x,model.y,data[16],data[17]))throw Error('Invalid material field')
   if(!n)throw Error('Not enough memory for the microscope')
   // Each WASM call is indivisible. Limit the amount of work between
   // time checks on wide previews and when running on the UI thread.
   const strip=pause?Math.max(1,Math.min(12,Math.floor(sliceMs*256/w))):12
   if(optical&&!cached&&relief!==shape){
     // A cancellation can leave the heap holding two different grids.
     relief=null
     for(let y=0;y<n;y+=strip){
       a.microBuild(y,Math.min(n-y,strip))
       if(pause&&performance.now()-last>sliceMs){
         await pause();last=performance.now()
         if(!valid())return {cancelled:true}
       }
     }
     relief=shape
   }
   // microPrepare may grow the WASM heap and invalidate older views.
   const out=new Float32Array(a.memory.buffer,a.output(),1920*12*3)
   // Stream unfiltered motion strips directly into the transferable frame.
   const direct=!projection&&!detector&&quality===1?new Uint8ClampedArray(w*h*4):null
   const film=direct?null:cached||new Float32Array(w*h*3)
   let scratch
   const sigma=projection?objective(snapshot,w,h).sigma.map(v=>v*(1-(model?.alpha||0))):null
   const spp=quality===1?1:4
   for(const {sample,count:batch,last:final} of passes(spp,!cached&&progress&&quality===2?1:spp)){
     if(!valid())return {cancelled:true}
     if(!cached)for(let y=0;y<h;y+=strip){
       const rows=Math.min(h-y,strip),offset=y*w*3
       if(optical)a.microFilm(y,rows,sample,batch,4)
       if(model)a.depthFilm(y,rows,sample,batch,model.alpha)
       if(direct)display(out.subarray(0,w*rows*3),direct,1,y*w*4)
       else if(!sample)film.set(out.subarray(0,w*rows*3),offset)
       else for(let j=0;j<w*rows*3;j++)film[offset+j]+=out[j]
       if(pause&&performance.now()-last>sliceMs){
         await pause();last=performance.now()
         if(!valid())return {cancelled:true}
       }
     }
     // Publish at 1, 2 and 4 samples. The detector runs only on the final
     // capture. Never accumulate blurred or gamma-encoded intensities.
     if(!final&&(!progress||quality!==2||sample===2))continue
     const count=sample+batch,blur=sigma&&sigma[0]>=.1
     let image=film
     if(blur){
       // Reuse one work buffer for all refinements. Never filter the
       // retained radiance in place, even on the last sample.
       if(!final||retain){
         image=scratch??=new Float32Array(film.length)
         image.set(film)
       }
       for(const _ of filterLines(image,w,h,sigma)){
         if(pause&&performance.now()-last>sliceMs){
           await pause();last=performance.now()
           if(!valid())return {cancelled:true}
         }
       }
     }
     let digital=null
     if(detector&&final){
       if(count>1)for(let j=0;j<image.length;j++)image[j]/=count
       const s={...detector,type:11,seed:snapshot.seed,auto:true,ev:0,stop:1,shutter:1}
       const shot=exposeSensor(image,w,h,s,detector.raw!==0)
       if(shot.codes){
         const desc=model?describeDepth(snapshot):null
         const label=model?'Illustrative model | '+desc.title+' | '+desc.atom+' | field '+unitLabel(model.nm).replace('µ','u')+' | site '+model.key:'Simulated microscope exposure'
         digital=dng(shot,model?{...s,scienceModel:true}:s,label)
       }
     }
     const pixels=direct||new Uint8ClampedArray(w*h*4)
     if(!direct)display(image,pixels,detector&&final?1:1/count)
     if(final&&retain)films[quality]={key,film}
     const frame={pixels,digital,field:!!field?.active,backend:model?'Material model':'Path tracing',spp:count}
     if(final)return frame
     progress({...frame,progress:true})
   }
 }
}
