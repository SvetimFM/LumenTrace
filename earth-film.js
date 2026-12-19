import {maskBytes,unpackMasks} from './earth-coast.js?v=217fbe275e73'
export const planetLens=module=>new WebAssembly.Instance(module,
  {wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports

// A zoom can cross several ray-cost regimes before one frame completes.
// Keep separate timing histories for deep space, a filled frame, resolved
// cloud volumes and the local district. These thresholds are in km.
export const planetBand=(km,district)=>district?'ground':km<320?'cloud':km<6500?'region':'globe'

// Film uses the very same pixel space as pickEarth. Scale intrinsics rather
// than recomposing the frame when the exposure requests a larger sensor.
export function planetCamera(view,sun,clouds,key,seed,chartState,width,height){
 const {basis,camera:[cx,cy,f,h],centre}=view
 const local=[0,3,6].map(i=>sun.reduce((t,q,j)=>t+q*basis[i+j],0))
 const tile=basis.slice(6).map(n=>(6371*n+key)%16)
 return [...local,...basis,cx*width/view.width,cy*height/view.height,f*height/view.height,h,
   clouds.phase,clouds.amount,key,chartState,...centre,seed,0,...tile,
   Math.sin(view.yaw||0),Math.cos(view.yaw||0),view.groundSeed||0,clouds.time||0,clouds.wind||0,clouds.weather||0]
}
// Bytes 0..1638399 hold the three 1-bit land cover masks, followed by
// 1024x512 city intensity and the RGBA octave table. See planet-path.h.
export function packPlanet(api,images,read){
 const heap=new Uint8Array(api.memory.buffer,api.portrait(),4194304)
 let offset=0
 for(const [idx,[w,h]] of [[4096,2048],[2048,1536],[1024,1536]].entries()){
   const rgba=read(images[idx],w,h)
   for(let j=0;j<rgba.length;j+=32){
     let mask=0
     for(let b=0;b<8;b++)mask|=(rgba[j+4*b]>>>7)<<b
     heap[offset++]=mask
   }
 }
 const cities=read(images[3],1024,512)
 for(let j=0;j<cities.length;j+=4)heap[offset++]=cities[j]
 heap.set(read(images[4],512,512),offset)
}

// One initialization per worker. Generate the same periodic texture directly
// in the spare portrait heap, without a canvas, bitmap or readback.
export function installPlanet(api,atlas){
 const address=api.portrait()
 unpackMasks(atlas,new Uint8Array(api.memory.buffer,address,maskBytes))
 const data=new Uint8ClampedArray(api.memory.buffer,address+maskBytes,512*512*4)
 let seed=3543
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const mix=(a,b,t)=>a+(b-a)*t
 for(let j=0;j<data.length;j+=4){data[j]=r()*256;data[j+1]=r()*256;data[j+3]=255}
 // All six octaves are powers of two. Share corner samples across each
 // run, use exact dyadic weights and round only the final byte as before.
 const weight=new Float64Array(32),row=new Float64Array(512)
 for(let j=0;j<32;j++){const x=j/32;weight[j]=x*x*(3-2*x)}
 for(let y=0;y<512;y++){
   row.fill(0)
   for(let k=32,a=.5;k>=1;k>>=1,a*=.55){
     const y0=y&-k,v=y0*2048,b=((y0+k)&511)*2048,step=32/k,dy=weight[(y-y0)*step]
     for(let x=0;x<512;x+=k){
       const u=x*4,t=((x+k)&511)*4
       const nw=data[v+u],ne=data[v+t],sw=data[b+u],se=data[b+t]
       for(let j=0;j<k;j++){
         const dx=weight[j*step]
         row[x+j]+=a*mix(mix(nw,ne,dx),mix(sw,se,dx),dy)
       }
     }
   }
   for(let x=0;x<512;x++)data[4*(x+512*y)+2]=row[x]
 }
}
