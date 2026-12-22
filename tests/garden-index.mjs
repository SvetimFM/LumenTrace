// Profile the actual hierarchy seen by a picked camera while the
// pollinator crosses three independently moving flower heads.
import assert from 'node:assert/strict'
import {waterfrontView} from './seattle.mjs'
import {buildSubject} from '../dist/subjects.js'
import {advanceTo} from '../dist/clock.js'
import {pollinatorPose} from '../dist/garden.js'
import {subjectBase} from '../dist/subjects.js'

const {study:s}=waterfrontView({time:.4}),base=subjectBase(s)
const observations=[]
for(const t of [.4,2.75,3.7,6.39,7.4]){
 advanceTo(s,t)
 const {static:m,dynamic:v}=buildSubject(s)
 const eye=pollinatorPose(base,s.blooms.points,t)
 const groups=new Set()
 let worst=0,area=0,span=0,root=0
 const nested=(a,b)=>{
   for(let i=0;i<3;i++){
     assert(m[a+i]<=m[b+i]&&m[a+4+i]>=m[b+4+i],'lost moving primitive')
   }
 }
 function visit(i){
   const k=i*8+4,end=m[k+3],leaf=m[k+7]
   assert(i<end&&end<=m[0])
   if(leaf){
     nested(k,leaf)
     groups.add(m[leaf+15])
     return m[leaf+15]
   }
   const children=new Set()
   for(let j=i+1;j<end;j=m[j*8+7]){
     nested(k,4+j*8)
     children.add(visit(j))
   }
   assert(children.size>0)
   if(children.size!==1||children.has(null)){
     if(!i)root=children.size
     worst++
     return null
   }
   if(children.has(-1)){
     const [x,y,z]=[0,1,2].map(q=>m[k+4+q]-m[k+q])
     area+=x*y+x*z+y*z
     span=Math.max(span,Math.hypot(x,y,z))
   }
   return [...children][0]
 }
 visit(0)
 let steps=0
 for(let row=-10;row<=10;row++)for(let col=-10;col<=10;col++){
   const x=eye[0]+col*.0014,y=eye[1]+row*.0014
   for(let j=0;j<m[0];){
     const k=j*8+4
     steps++
     if(x<m[k]||x>m[k+4]||y<m[k+1]||y>m[k+5])j=m[k+3]
     else j++
   }
 }
 assert(m.byteLength+v.byteLength<=2.5*1048576,'lost the second low-memory garden')
 observations.push({t,visits:Math.round(steps/441),bytes:m.byteLength+v.byteLength,groups:groups.size,
   root,worst,area,span})
}
console.table(observations)
for(const r of observations){
 assert(r.worst<r.groups,'independent deformations are interleaved in the BVH')
 assert(r.span<.06&&r.visits<275,'unbounded refit cost')
}
