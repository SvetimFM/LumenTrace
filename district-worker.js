import {district} from './district.js?v=1f299a82ae99'
// The last maps that a mesh was made of, oldest first.
const maps=new Map(),most=3
// What the colour of the land is, for the jobs that were faster than the map of the globe.
const later=new Map()
self.onmessage=async({data:{id,job,colour}})=>{
 if(!job){later.get(id)?.(colour);later.delete(id);return}
 if(job.awaits)job.later=new Promise(done=>later.set(id,done))
 if(job.map){
   job.g??=maps.get(job.map)
   if(!job.g){postMessage({id,missing:job.map});return}
   maps.delete(job.map);maps.set(job.map,job.g)
   if(maps.size>most)maps.delete(maps.keys().next().value)
 }
 try{
   const value=await district(job)
   if(job.kind==='traffic'){postMessage({id,value},value.map(([,transit])=>transit?.data.buffer).filter(Boolean));return}
   if(job.kind==='plant'){
     const buffers=[value.static,value.dynamic,value.order,value.rest,value.lengths,value.butterfly?.local]
     postMessage({id,value},buffers.filter(Boolean).map(a=>a.buffer))
     return
   }
   const buffers=value?.static?[value.static.buffer,...(value.instances?[value.instances.buffer]:[])]:value?.relief?[value.relief.y.buffer]:[]
   if(value?.checkpoints)for(const {ticks,coming} of [value.checkpoints])for(const transit of [...ticks.values(),...coming.values()])
     if(transit)buffers.push(transit.data.buffer)
   postMessage({id,value},buffers)
 }catch(e){postMessage({id,error:e.message||'District unavailable'})}
}
