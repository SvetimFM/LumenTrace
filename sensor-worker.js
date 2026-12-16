import {develop} from './world.js?v=e18846b59080'
import {negative} from './negative.js?v=e18846b59080'
import {dng} from './dng.js?v=e18846b59080'

// The main thread remains free to draw progress and cancel a 4K exposure.
// Transfer the sensor image back for a sequence grade, or a finished print.
self.onmessage=({data:{rgb,w,h,s,options,composite}})=>{
 try{
   const sensor=negative(rgb,w,h,s,options)
   const raw=sensor.codes?dng(sensor,s,composite||'Simulated exposure'):null
   const {clip,profile}=sensor
   if(composite)self.postMessage({raw,rgb,clip,profile},[rgb.buffer])
   else{
     const pixels=new Uint8ClampedArray(4*w*h)
     develop(pixels,rgb,w,h,1,s,0,h,false,false,null,true)
     self.postMessage({raw,pixels,clip,profile},[pixels.buffer])
   }
 }catch(e){self.postMessage({error:e.message})}
}
