// Motion, refinement and capture use the same relief and optical integrator.
import {microscopeRenderer} from './micro-pass.js?v=264916d3846b'

let expose,cancelled=false,checkpoint
// A posted task services input between strips without chaining clamped
// timers. One job runs at a time, so only one continuation can be pending.
const channel=new MessageChannel()
function pause(){
 // Only restart on a stalled worker. Slow, high-resolution frames can run
 // for longer than the watchdog timeout while still advancing every strip.
 const now=performance.now()
 if(now-checkpoint>4000){postMessage({working:true});checkpoint=now}
 return new Promise(resolve=>{channel.port1.onmessage=resolve;channel.port2.postMessage(0)})
}
function send(result){
 postMessage(result,result.pixels?[result.pixels.buffer]:[])
}
onmessage=async({data:m})=>{
 if(m.cancel){cancelled=true;return}
 cancelled=false
 try{
   if(m.module)expose=microscopeRenderer(m.module)
   const start=performance.now()
   checkpoint=start
   const result=await expose(m,()=>!cancelled,m.quality>1?pause:null,send)
   if(m.quality===1)result.elapsed=performance.now()-start
   send(result)
 }catch(e){postMessage({error:e.message})}
}
