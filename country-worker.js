// Lays the land of dist/country.js out around a point, off the thread that flies the camera.
import {squaresAround,readTile} from './country.js?v=21db25e10399'
let survey=null
self.onmessage=async({data:{place,layout,words}})=>{
 if(words)survey=words
 try{
   const out=await squaresAround(place,layout,readTile,survey)
   postMessage({out},[out.buffer])
 }catch(e){postMessage({error:e.message||'Land unavailable'})}
}
