import {district} from './district.js?v=46610664ed1b'
self.onmessage=async({data:{id,job}})=>{
 try{
   const value=await district(job)
   postMessage({id,value},value.static?[value.static.buffer]:value.relief?[value.relief.y.buffer]:[])
 }catch(e){postMessage({id,error:e.message||'District unavailable'})}
}
