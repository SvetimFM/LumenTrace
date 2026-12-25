// The resident chart rolls underneath the camera at +/-196 m. Compare
// everything within 64 m of that point from both floating origins.
// No matching by proximity. IDs must agree exactly, poses within 0.1 mm, and speeds, which
// come from single-precision places a moment apart, within 1 mm/s.
import assert from 'node:assert/strict'
import {generateField,frameField} from '../dist/field.js'
import {attach,street,buildCity,moving} from '../dist/streets.js'
const errors=[]
const tours=process.env.LONG?[[196,196,192,192],[-196,-196,-192,-192]]:[[196,0,192,0],[0,-196,0,-192]]
const times=process.env.LONG?[11.43,27.792]:[.75,3.625]
for(const [id,seed] of [['quay',8220],['estuary',9413],['quay',8322],['estuary',14]]){
 for(const [x,z,ox,oz] of tours){
   function visit(u,v,t){
     const key=[id,seed,u,v].join('/')
     attach(key,generateField(id,seed,u,v))
     const s=frameField(street(key,id,'2026-06-14',20),id)
     Object.assign(s,{field:id,seed,ox:u,oz:v,people:.85,traffic:.7,target:[x-u,1.6,z-v],time:t})
     const city=buildCity(s)
     moving(s,city)
     const slots={}
     const near=(a,b)=>Math.hypot(a+u-x,b+v-z)<64
     const add=(kind,key,values)=>(slots[kind]??=new Map()).set(key,values)
     for(const a of city.population||[])if(near(a.x,a.z))
       add(a.car?'car':'person',a.seed,[a.x+u,a.z+v,a.angle,a.speed])
     for(const p of city.crosses)if(near(p.x,p.z))
       add('cross',Math.round((p.x+u)*100)+':'+Math.round((p.z+v)*100),[p.w,p.a,p.group])
     for(const p of city.habitat?.patches||[])if(Math.hypot(p.anchor[0]-x,p.anchor[2]-z)<64)
       add('garden',p.id,p.anchor)
     return slots
   }
   for(const time of times){
     const a=visit(0,0,time),b=visit(ox,oz,time)
     let total=0
     for(const k of ['car','person','cross','garden']){
       const l=a[k]??new Map(),r=b[k]??new Map()
       const common=[...l.keys()].filter(k=>r.has(k))
       const diff=common.filter(id=>l.get(id).some((v,i)=>Math.abs(v-r.get(id)[i])>(i===3&&(k==='car'||k==='person')?.001:.0001)))
       total+=common.length
       if(diff.length||l.size!==common.length||r.size!==common.length)
         errors.push([id,seed,x,z,time,k,l.size,r.size,common.length,diff.length])
     }
     console.log(id,seed,x,z,time,'matched',total)
     if(total<10)errors.push([id,seed,'empty'])
   }
 }
}
console.log('mismatches',errors.length,errors.slice(0,6))
assert.equal(errors.length,0)
