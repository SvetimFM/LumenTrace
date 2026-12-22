// Decode the actual, compacted BVH payload, independent of the ray shader.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,detailView,buildCity} from '../dist/streets.js'
import {pierPoint} from '../dist/pier-site.js'
import {pier} from '../dist/continuum.js'

function field(city){
 const a=city.static,words=4+8*a[0],patches=[]
 for(let k=a[1];k<a.length;k+=16){
   if(a[k+3]!==9||a[k+10]!==129)continue
   const q=a.slice(k,k+16)
   const x=q[0]-q[4],z=q[2]-q[6],stride=q[8]
   const shift=q[11]===1?1:3
   assert(q[7]===65535||q[7]<0)
   if(q[7]<0){
     const end=words+4*(-1-q[7]+stride*2*q[6]/(1<<shift)*2)
     assert(end<=a[1])
   }
   patches.push({q,x,z,stride,shift})
 }
 return (X,Z)=>{
   let owners=0
   for(const {x,z,q,stride,shift} of patches){
     if(x>X||z>Z||X>=x+2*q[4]||Z>=z+2*q[6])continue
     if(q[7]>=0)owners++
     else{
       const i=Math.floor((X-x)*16)>>shift,j=Math.floor((Z-z)*16)>>shift
       const tile=(i>>3)+(j>>3)*stride
       const mask=a[words+4*(-q[7]-1+tile)+((j&7)>>1)]
       owners+=(mask>>((i&7)+8*(j&1)))&1
     }
   }
   assert(owners<=1)
   return owners
 }
}

const map=JSON.parse(read('dist/locations/seattle.json'))
attach('seattle',map)
const s=Object.assign(street('seattle','Seattle'),{seed:8322,target:pier.anchor})
const at=field(buildCity(s,detailView(s)))
let failures=0
for(const [lo,hi,want] of [[-1.07,1.07,0],[-1.54,-1.32,.85],[-2,-1.55,.95],[-.8,.8,.93]]){
 const end=hi===.8?1.9:-.13,start=hi===.8?.31:-40.8
 let n=0,count=0
 for(let u=lo;u<=hi;u+=.046875)for(let v=start;v<end;v+=.09375){
   const [x,,z]=pierPoint(s,u,0,v)
   n++
   count+=at(x,z)
 }
 const ok=want?count/n>=want:count===0
 console.log(lo,hi,'planted',count,'of',n,count/n,ok?'ok':'gap')
 if(!ok)failures++
}
assert.equal(failures,0)
