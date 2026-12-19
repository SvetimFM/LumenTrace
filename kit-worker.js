import {engine,develop} from './world.js?v=404052f204e8'
let e,cancelUntil=0
// Let superseding optical settings interrupt a long exposure at a strip
// boundary. No black or half-finished strips ever reach the viewfinder.
const checkpoint=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0))
onmessage=async({data:m})=>{
 if(m.cancel){cancelUntil=Math.max(cancelUntil,m.cancel);return}
 const {id,w,h,module,atlas,prints,geo,dynamic,art,params,s}=m
 try{
   e??=engine(module)
   e.upload(geo,dynamic,atlas,art)
   if(prints)e.setPrints(prints)
   e.set(params)
   // Start with a small exposure, then replace it with a complete one.
   for(const width of [156,w]){
     const height=Math.round(width*h/w),pixels=new Uint8ClampedArray(width*height*4)
     const stride=Math.max(4,Math.floor(8500/width))
     for(let y=0;y<height;y+=stride){
       if(y||width===w)await checkpoint()
       if(id<=cancelUntil){postMessage({id,cancelled:true});return}
       const rows=Math.min(height-y,stride)
       e.render(width,height,y,rows,0,0)
       develop(pixels.subarray(y*width*4),e.pixels,width,rows,1,s,y,height,true,true)
     }
     postMessage({id,pixels,width,height,quick:width!==w},[pixels.buffer])
   }
 }catch{postMessage({id})}
}
