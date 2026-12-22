import {packetSize} from '../dist/practical.js'
// Exact corner and material recovery, including a mixed daylight / dusk
// population. Exercise different seeds, flight phases and LRU churn.
import assert from 'node:assert/strict'
import {waterfrontView} from './seattle.mjs'
import {buildSubject} from '../dist/subjects.js'
import {compactPlants} from '../dist/plant-packet.js'
import {plantedScene,resolveBed} from '../dist/light-field.js'
import * as instances from '../dist/instances.js'

const {g,city,patch}=waterfrontView()
const beds=city.habitat.patches.slice(0,instances.maxBeds)
assert.equal(beds.length,8)
assert(city.habitat.patches.length>beds.length)
let count=0,vertices=0
function verify(entries){
 const {detail:a,vertices:b,offsets}=compactPlants(entries)
 assert.equal(b.length%4,0)
 let ordinal=0
 for(const [id,{mesh}] of entries.entries()){
   const {static:s,dynamic:v,order}=mesh
   const base=offsets[id],pose=-a[base+3]
   assert.deepEqual(a.subarray(base+a[base+2],base+a[base+1]),s.subarray(s[2],s[1]))
   for(let j=0;j<v.length/4;j++){
     for(let k=0;k<3;k++)assert.equal(b[pose+j*3+k],v[j*4+k])
     assert.equal(b[j],v[j*4+3])
     if(!(j%2))vertices++
   }
   let index=0
   for(let j=0;j<a[base];j++){
     const node=base+4+8*j,word=a[node+7]
     if(!word)continue
     assert.equal((word>>5)%4,0)
     for(let k=0;k<(word&31);k++){
       const q=(word>>5)+4*k,t=base+a[base+1]+16*b[q+3]
       const i=s[1]+16*order[index++]
       for(const f of [3,7,11,12,13,14,15])assert.equal(a[t+f],s[i+f],'Part '+index+' property '+f)
       if(s[i+7]){
         for(const f of [0,1,2,4,5,6])assert.equal(a[t+f],s[i+f])
       }else{
         for(let h=0;h<3;h++)assert.equal(b[q+h],s[i+8+h])
       }
       for(let h=0;h<3;h++)assert(a[node+h]<=s[i+h]&&a[node+h+4]>=s[i+h+4])
       ordinal++
     }
   }
   assert.equal(index,order.length)
 }
 count+=ordinal
 return a.byteLength+b.byteLength
}
for(const time of [0,.189,8.317]){
 const parts=beds.map((patch,i)=>{
   const wildlife=time===0||time<1&&i%2?1:0
   const s=plantedScene({...g,time,wildlife},patch)
   const mesh=buildSubject(s)
   return {patch,mesh,anchor:patch.anchor}
 })
 const bytes=verify(parts)
 assert(bytes<=5*1048576)
 verify(parts.toReversed())
}
console.log('Exact plant primitives and vertices',count,vertices)
// A background edit can change one stem without touching the most
// recently departed planting. Only the edited site updates.
const original=resolveBed(g,city,720).study
const memory=structuredClone(original)
const canonical=buildSubject(original)
assert.equal(canonical===buildSubject(memory),true,'A serialized pose duplicated its BVH')
memory.blooms.points[0]+=.006
assert.equal(canonical===buildSubject(memory),false,'A same-tick edit reused the old pose')
const adjusted=buildSubject(memory)
assert.equal(canonical.dynamic.every((v,i)=>v===adjusted.dynamic[i]),false)
const edit={...g,plantings:{[memory.seed]:memory}}
const moved=resolveBed(edit,city,720).study
assert.equal(moved.blooms.points[0],memory.blooms.points[0])
assert.equal(resolveBed(g,city,720).study.blooms.points[0],original.blooms.points[0])
// An odd number of vertices still has to address a whole WGSL vec4.
const m=buildSubject(original)
const dynamic=new Float32Array(m.dynamic.length+8)
dynamic.set(m.dynamic)
verify([{mesh:{...m,dynamic}}])
// Panning rotates the packet's first instance. Allocations for all
// eight past permutations must not remain resident together.
const all=beds.map(p=>({patch:p,anchor:p.anchor,mesh:buildSubject(plantedScene(g,p))}))
try{
 for(const mb of [5,12,24,5]){
   instances.setBedBudget(mb)
   for(let i=0;i<all.length;i++){
     const params=new Float32Array(packetSize(0))
     const packet=instances.assemble(all,patch,params)
     const replay=instances.assemble(all,patch,params)
     assert.equal(replay.detail===packet.detail,true)
     assert(instances.cachedPlantBytes()<=instances.bedBudget())
     all.push(all.shift())
   }
   console.log('Resident buffers',mb,instances.cachedPlantBytes())
 }
}finally{instances.setBedBudget(12)}
