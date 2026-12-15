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
