// Foliage belongs to the stem's rest chart. A gust, hand motion or a
// wildlife setting must never detach a leaf or change its anatomy.
import {waterfrontView} from './seattle.mjs'
import {subjectBase,buildSubject} from '../dist/subjects.js'
import {stepGarden} from '../dist/garden.js'
import {plantContact} from '../dist/plant-site.js'
import assert from 'node:assert/strict'
let leaves=0,gap=0,distortion=0,pick=0,variation=new Set()
for(const seed of [8322,47841]){
 const {study:s}=waterfrontView({seed,time:.53}),base=subjectBase(s)
 const bare=subjectBase({...s,wildlife:0})
 s.wind=1.65
 for(let step=0;step<13;step++){
   const mesh=buildSubject(s),v=mesh.dynamic,p=s.blooms.points
   for(const [i,f] of base.flowers.entries()){
     assert.equal(f.leaves?.length,6,'Expected living leaves on the five-link stem')
     for(const {start,end,link,t,part} of f.leaves){
       const l=i*18+link*3
       const node=[0,1,2].map(j=>p[l+j]+(p[l+j+3]-p[l+j])*t)
       const root=start+2*8,tip=end-3*8
       const span=a=>Math.hypot(...[0,1,2].map(j=>a[tip+j]-a[root+j]))
       const length=span(v)
       assert(length>.068&&length<.24)
       gap=Math.max(gap,Math.hypot(...node.map((a,j)=>a-v[root+j])))
       distortion=Math.max(distortion,Math.abs(span(base.dynamic)-length))
       if(!step){
         assert.deepEqual(base.dynamic.subarray(start,end),bare.dynamic.subarray(start,end))
         variation.add(Math.round(length*1000))
       }
       if(step%6===0){
         const c=plantContact(s,[i+1,part,.5,1,0])
         pick=Math.max(pick,Math.hypot(...c.point.map((x,j)=>x-v[tip+j])))
       }
       for(let j=start+4;j<end;j+=8)assert(Math.abs(Math.hypot(...v.subarray(j,j+3))-1)<1e-6)
       leaves++
     }
   }
   stepGarden(s,base,1/30,step<6?{i:1,goal:[.17,.02,-.014]}:null)
 }
}
console.log({leaves,gap,distortion,pick,lengths:variation.size})
assert(variation.size>15&&gap<=1e-7&&distortion<=2e-7&&pick<=1e-7)
