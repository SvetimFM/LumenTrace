// An overlapping site does not acquire a different colony, pebble or
// luminous grain as the camera crosses the old 23 / 25 / 26 m cutoffs.
import assert from 'node:assert/strict'
import {sediment} from '../dist/drop.js'
import {generateField,frameField} from '../dist/field.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {tagInstance} from '../dist/actor-id.js'
import {addressHit} from '../dist/surface-site.js'

let missing=0,changed=0,unnamed=0,seen=0
for(const seed of [6739,8322,1]){
 const read=(x,z,ox=0,oz=0)=>{
   const records=sediment({seed,ox,oz},{x:x-ox,z:z-oz},{})
   assert(records.length<=30000)
   const parts=new Map()
   for(const p of records){
     const [ax,az]=[p[0]+ox,p[2]+oz]
     if(Math.hypot(ax,az)>30||Math.hypot(ax-13,az+8)>30)continue
     const id=p.instance
     const k=[id,p[10],p[9],p[1]].join()
     if(id==null)unnamed++
     const entry=[ax,p[1],az,...p.slice(3)]
     parts.set(k,entry)
   }
   if(x>-100)assert(parts.size>450)
   return parts
 }
 const a=read(0,0)
 read(-369,19,-384,0)
 for(const b of [read(13,-8),read(13,-8,192,-192),read(0,0)]){
   for(const [k,v] of a){
     const w=b.get(k)
     seen++
     if(!w)missing++
     else if(v.some((x,i)=>Math.abs(x-w[i])>1e-10))changed++
   }
 }
}
console.log({seen,missing,changed,unnamed})
assert.deepEqual([missing,changed,unnamed],[0,0,0])
const seed=6739
attach('drop',generateField('drop',seed))
const s=frameField(street('drop','Living Drop','2026-06-14',10.8),'drop')
s.seed=seed
const {static:g,instances}=buildCity(s)
assert(g.length<=960004)
assert.equal(instances.length,(g.length-g[1])/16)
for(let k=g[1];k<g.length;k+=16){
 const hit=[-4,1,g[k],g[k+1],g[k+2],g[k+3],0,1,0,g[k+10]]
 tagInstance(g,hit,k)
 const site=addressHit(s,hit)
 assert(!site.cell&&site.instance!=null)
 assert.equal(site.seed,g[k+12])
 assert.equal(site.material,g[k+13])
}
console.log('Drop colony, detritus and substrate membership verified',instances.length)
