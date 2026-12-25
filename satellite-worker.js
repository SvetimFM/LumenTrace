// Fetches what a satellite saw around a pin, off the thread that flies the camera. The
// page ends this worker when somebody chooses another pin, and all its requests with it.
import {groundOf} from './satellite.js?v=21db25e10399'
// A browser opens six connections to the archive. A request that waits for one of them
// must not run out of time meanwhile.
const waiting=[]
let busy=0
async function ask(url,options,read){
 while(busy>=6)await new Promise(go=>waiting.push(go))
 busy++
 try{
   for(let left=2;;left--)try{
     const r=await fetch(url,{...options,signal:AbortSignal.timeout(20000)})
     // Without support for ranges this would be a whole file of a hundred megabytes.
     if(!r.ok||options.headers.Range&&r.status!==206){r.body?.cancel();throw Error('Archive unavailable ('+r.status+')')}
     return await read(r)
   }catch(e){
     if(!left)throw e
     await new Promise(go=>setTimeout(go,900))
   }
 }finally{busy--;waiting.shift()?.()}
}
const get=(url,first,last)=>ask(url,{headers:{Range:`bytes=${first}-${last}`}},async r=>new Uint8Array(await r.arrayBuffer()))
const post=(url,body)=>ask(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)},r=>r.json())
self.onmessage=async({data:{place,survey,finest}})=>{
 try{
   for await(const {words,source} of groundOf(place,{get,post,survey,finest}))postMessage({words,source},[words.buffer])
   postMessage({done:true})
 }catch(e){postMessage({error:e.message||'Archive unavailable'})}
}
