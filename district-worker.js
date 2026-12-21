import {district} from './district.js?v=5e3975753feb'
self.onmessage=async({data:{id,job}})=>{
 try{
   const value=await district(job)
   if(job.kind==='plant'){
     const buffers=[value.static,value.dynamic,value.order,value.rest,value.lengths,value.butterfly?.local]
     postMessage({id,value},buffers.filter(Boolean).map(a=>a.buffer))
     return
   }
   const buffers=value.static?[value.static.buffer,...(value.instances?[value.instances.buffer]:[])]:value.relief?[value.relief.y.buffer]:[]
   if(value.checkpoints)for(const transit of value.checkpoints.ticks.values())
     if(transit)buffers.push(transit.data.buffer)
   postMessage({id,value},buffers)
 }catch(e){postMessage({id,error:e.message||'District unavailable'})}
}
