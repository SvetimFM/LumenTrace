import {district} from './district.js?v=85795f56c66f'
self.onmessage=async({data:{id,job}})=>{
 try{
   const value=await district(job)
   postMessage({id,value},value.static?[value.static.buffer]:value.relief?[value.relief.y.buffer]:[])
 }catch(e){postMessage({id,error:e.message||'District unavailable'})}
}
