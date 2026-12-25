import {maskBytes,unpackMasks} from './earth-coast.js?v=e4181a4310c5'
// Film uses the very same pixel space as pickEarth. Scale intrinsics rather
// than recomposing the frame when the exposure requests a larger sensor.
export function planetCamera(view,sun,clouds,key,seed,chartState,width,height){
 const {basis,camera:[cx,cy,f,h],centre}=view
 const local=[0,3,6].map(i=>sun.reduce((t,q,j)=>t+q*basis[i+j],0))
 const tile=basis.slice(6).map(n=>(6371*n+key)%16)
 return [...local,...basis,cx*width/view.width,cy*height/view.height,f*height/view.height,h,
   clouds.phase,clouds.amount,key,chartState,...centre,seed,clouds.survey||0,...tile,
   Math.sin(view.yaw||0),Math.cos(view.yaw||0),view.groundSeed||0,clouds.time||0,clouds.wind||0,clouds.weather||0]
}
// One initialization per worker. Generate the same periodic texture directly
// in the spare portrait heap, without a canvas, bitmap or readback.
export function installPlanet(api,atlas){
 const heap=new Uint8Array(api.memory.buffer,api.portrait(),maskBytes+512*512*4)
 planetBytes(atlas,heap)
}
// Both devices use exactly the same mask packing and periodic noise bytes.
export function planetBytes(atlas,heap=new Uint8Array(maskBytes+512*512*4)){
 unpackMasks(atlas,heap.subarray(0,maskBytes))
 const data=new Uint8ClampedArray(heap.buffer,heap.byteOffset+maskBytes,512*512*4)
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
 // How land varies, for landGrain(): cells of 4, 8 and 16 texels of equal strength.
 for(let y=0;y<512;y++){
   row.fill(0)
   for(let k=4;k<=16;k*=2){
     const y0=y&-k,step=32/k,dy=weight[(y-y0)*step],corner=(x,z)=>data[4*((x+7*k&511)+512*(z+3*k&511))+1]/255-.5
     for(let x=0;x<512;x+=k){
       const nw=corner(x,y0),ne=corner(x+k,y0),sw=corner(x,y0+k),se=corner(x+k,y0+k)
       for(let j=0;j<k;j++)row[x+j]+=mix(mix(nw,ne,weight[j*step]),mix(sw,se,weight[j*step]),dy)
     }
   }
   for(let x=0;x<512;x++)data[4*(x+512*y)+3]=127.5+row[x]*255/2.6
 }
 return heap
}
