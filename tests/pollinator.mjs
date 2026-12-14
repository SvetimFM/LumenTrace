import assert from 'node:assert/strict'
import {generate} from '../dist/world.js'
import {subjectBase,buildSubject} from '../dist/subjects.js'
import {pollinatorPose,stepGarden,plants} from '../dist/garden.js'

const s=generate(7,7707),base=subjectBase(s),p=plants(s,base)
const out=base.dynamic.slice()
const distance=(center,i)=>Math.hypot(...center.map((x,k)=>x-p.points[18*i+k]))
function pose(t){
 const center=pollinatorPose(base,p.points,t,out)
 assert(out.every(Number.isFinite))
 assert.deepEqual(out.subarray(0,base.butterfly.start),base.dynamic.subarray(0,base.butterfly.start))
 return center
}
for(let i=0;i<3;i++){
 const arrival=3.6*i,perched=pose(arrival),snapshot=out.slice()
 assert(distance(perched,i)<.025)
 assert.deepEqual(pose(arrival+1),perched)
 assert.notDeepEqual(out,snapshot)
 const flight=pose(arrival+2.84)
 for(let j=0;j<3;j++)assert(distance(flight,j)>.09)
 pose(arrival)
 assert.deepEqual(out,snapshot)
}
for(let frame=1;frame<=120;frame++){
 stepGarden(s,base,1/30)
 if(frame!==28&&frame!==85&&frame!==120)continue
 const {static:mesh,dynamic:v}=buildSubject(s)
 const center=pose(s.time)
 if(frame!==85)assert(distance(center,frame===28?0:1)<.025)
 assert(mesh.length<=960004&&v.length<=179204)
 assert.deepEqual(v.subarray(base.butterfly.start),out.subarray(base.butterfly.start))
 let triangles=0
 for(let j=mesh[1];j<mesh.length;j+=16){
   if(mesh[j+15]!==-1)continue
   triangles++
   for(let k=8;k<11;k++)for(let t=0;t<3;t++){
     const x=v[8*mesh[j+k]+t]
     assert(x>=mesh[j+t]&&x<=mesh[j+4+t])
   }
 }
 assert(triangles>0)
}
console.log('Pollinator follows three blossoms, flutters, flies and refits its ray bounds deterministically.')
