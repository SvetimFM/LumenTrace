import assert from 'node:assert/strict'
import {actorLimit,dynamicWords} from '../dist/actor-id.js'

// Check both the capacity and the packed range. The optional rest
// transform occupies one vec4 per leaf between the bounds and solids.
export function checkActors(a){
 assert(a.every(Number.isFinite))
 if(a.length===4){assert.equal(a[0],0);return}
 const end=4+8*a[0],records=(a.length-a[1])/16
 assert(Number.isInteger(records)&&records<=actorLimit)
 assert(a[0]<=2*records-1&&a[0]>=records)
 assert.equal(a[7],a[0])
 const seen=new Uint8Array(records)
 for(let j=4;j<end;j+=8){
   const skip=a[j+3],p=a[j+7]
   assert(Number.isInteger(skip)&&skip>(j-4)/8&&skip<=a[0])
   if(!p)continue
   assert.equal(skip,(j+4)/8)
   const k=(p-a[1])/16
   assert(Number.isInteger(k)&&k>=0&&k<records&&!seen[k])
   seen[k]=1
 }
 assert(seen.every(Boolean))
 assert(a[1]===end||a[1]===end+4*records)
 assert(end+records*16<=4+32*actorLimit)
 assert(a.length<=dynamicWords&&a.byteLength<=4*dynamicWords)
}
