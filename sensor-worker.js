import {sensorProcessor} from './sensor-simd.js?v=a24778a34563'
import {develop} from './world.js?v=a24778a34563'
import {negative,response} from './negative.js?v=a24778a34563'
import {dng} from './dng.js?v=a24778a34563'

// The main thread remains free to draw progress and cancel a 4K exposure.
// Transfer the sensor image back for a sequence grade, or a finished print.
self.onmessage=async({data:{rgb,w,h,s,options,composite}})=>{
 try{
   // A camera for warmth, X-rays or the night has no such lens and no such sensor, and no negative to keep.
   const sensor=s.eyes===1||s.eyes>3&&s.eyes!==7?{clip:0,profile:response(s,w,h)}:negative(rgb,w,h,s,options,w*h>=32768?await sensorProcessor():null)
   const raw=sensor.codes?dng(sensor,s,composite||'Simulated exposure'):null
   const {clip,profile,lights}=sensor
   if(composite)self.postMessage({raw,rgb,clip,profile},[rgb.buffer])
   else{
     const pixels=new Uint8ClampedArray(4*w*h)
     develop(pixels,rgb,w,h,1,s,0,h,false,false,null,true)
     self.postMessage({raw,pixels,clip,profile,lights},[pixels.buffer])
   }
 }catch(e){self.postMessage({error:e.message})}
}
