// Start only when the landing map is open. One advancing school at
// a time. Closing the map discards the worker and all its histories.
import {chasePair} from './school-pair.js?v=a24778a34563'
import {compareSpots} from './school-spots.js?v=a24778a34563'

self.onmessage=async({data:indices})=>{
 try{
   const run=compareSpots(await chasePair())
   for(const index of indices){
     const delta=run(index)
     self.postMessage({index,delta},[delta.buffer])
     await new Promise(resolve=>setTimeout(resolve,12))
   }
 }catch{
   self.postMessage({failed:true})
 }
}
