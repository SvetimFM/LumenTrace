import assert from 'node:assert/strict'
import {generateField,frameField} from '../dist/field.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {tagInstance} from '../dist/actor-id.js'
import {addressHit} from '../dist/surface-site.js'

let total=0
const errors=[]
for(const [id,seed] of [['alpine',8322],['canyon',7396],['alpine',46],['canyon',54]]){
 const trees=(ox,oz)=>{
   const g=generateField(id,seed,ox,oz)
   return g.trees.map(([x,z,h,k])=>[x+ox,z+oz,h,k])
     .filter(([x,z])=>Math.max(Math.hypot(x,z),Math.hypot(x-192,z+192))<289)
     .map(row=>row.map(x=>x.toFixed(8)).join()).sort()
 }
 const a=trees(0,0),b=trees(192,-192)
 const missing=a.filter(x=>!b.includes(x)).length+b.filter(x=>!a.includes(x)).length
 console.log(id,seed,a.length,b.length,missing)
 if(missing)errors.push('tree '+seed)
 total+=a.length
}
// A coarse oriented box and a resolved footprint refer to one lot.
for(const [key,seed] of [['quay',8220],['estuary',9413]]){
 const g=attach(key,generateField(key,seed))
 const s=frameField(street(key,key,'2026-06-14',19),key)
 s.seed=seed
 const lots=new Set(g.buildings.map(b=>b[4]?.id).filter(Number.isFinite))
 const boats=new Set(g.wharves.map(b=>b.key))
 for(const pixels of [180,1024,4096]){
   const {static:b,instances}=buildCity(s,{x:0,z:0,altitude:0,pixels})
   let shells=0,roofs=0,missing=0
   for(let i=b[1];i<b.length;i+=16){
     const type=b[i+3]
     if(type!==1&&type!==2)continue
     if(type===1)shells++;else roofs++
     const hit=[-4,2,b[i],b[i+1],b[i+2],type,1,0,0,type===2?b[i+10]:0]
     tagInstance(b,hit,i)
     const instance=instances[(i-b[1])/16]
     const owners=hit[9]===97?boats:lots
     if(!owners.has(instance)||hit.instance!==instance){missing++;continue}
     const site=addressHit(s,hit)
     if(hit[9]===97)assert.equal(site.material,0)
     assert.equal(site.seed,b[i+12])
     assert.equal(site.material,b[i+13])
   }
   console.log(key,pixels,{shells,roofs,missing})
   assert(shells>100&&roofs>8)
   if(missing)errors.push([key,pixels,missing])
 }
}
assert(total>150)
assert.deepEqual(errors,[])
