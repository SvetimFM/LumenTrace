// Same flower count and ground anchors across district rebases. Distinct
// inclinations and blade geometry must survive the tight Seattle budget.
import assert from 'node:assert/strict'
import {tree} from '../dist/streets.js'
import {shoreline} from '../dist/seasons.js'
const plant=(seed,ox=0,oz=0)=>{
 const a=[]
 function box(buf,x,y,z,t,w,h,l,angle,k,hue,code=0){
   buf.push([x+ox,y,z+oz,t,w,h,l,Math.cos(angle),Math.sin(angle),k,hue,code,0,0,0,1])
 }
 shoreline(a,box,{seed,key:'seattle',ox,oz},2400,1,[])
 return a.filter(q=>q[10]===83||q[10]===84)
}
const result=[]
for(const seed of [8322,23232]){
 const flowers=plant(seed),shifted=plant(seed,192,-384)
 assert.equal(flowers.length,shifted.length)
 assert(flowers.every((q,i)=>q.every((x,j)=>Math.abs(x-shifted[i][j])<1e-10)))
 assert.equal(flowers.length%19,0)
 const count=flowers.length/19
 const disks=flowers.filter((q,i)=>i%19===18)
 const tilt=new Set(disks.map(q=>Math.round(q[14]*100)))
 const leaves=flowers.filter(q=>q[10]===83&&q[11]>=2&&q[11]<3)
 const petals=flowers.filter(q=>q[10]===84&&q[11]>=3&&q[11]<4)
 // Sweep all eight support corners through roll, pitch and yaw. A
 // tilted rim is wider than a vertical ellipse in the same frame.
 for(const q of [...petals,...leaves]){
   const bounds=tree([q])
   const s=(Math.floor((q[11]%1)*2048)-1024)/1024,c=Math.sqrt(1-s*s)
   for(const x of [-q[4],q[4]])for(const y of [-q[5],q[5]])for(const z of [-q[6],q[6]]){
     const a=c*x-s*y,b=s*x+c*y,v=b*q[15]-z*q[14],t=b*q[14]+z*q[15]
     const p=[a*q[7]+t*q[8],v,t*q[7]-a*q[8]]
     for(const i of [0,1,2]){
       const world=p[i]+q[i]
       assert(bounds[4+i]-1e-5<=world&&bounds[8+i]+1e-5>=world)
     }
   }
 }
 let loose=0,protrude=0,rollError=0
 // The base of each leaf belongs to one segment. All petals touch
 // their own receptacle rather than a random neighbouring head.
 function end(q,f){
   return [q[0]+q[8]*q[15]*q[6]*f,q[1]-q[14]*q[6]*f,q[2]+q[7]*q[15]*q[6]*f]
 }
 function inside(q,p){
   const [a,b,c]=p.map((n,j)=>n-q[j])
   const x=a*q[7]-c*q[8],z=a*q[8]+c*q[7]
   return (x/q[4])**2+((b*q[15]+z*q[14])/q[5])**2+((z*q[15]-b*q[14])/q[6])**2<=1
 }
 for(let i=0;i<count;i++){
   const parts=flowers.slice(i*19,i*19+19)
   const center=parts[18]
   if(!inside(center,end(parts[2],1)))protrude++
   const head=[center[8]*center[14],center[15],center[7]*center[14]]
   for(const q of parts.slice(10,18)){
     // The whole corolla shares the normal of the disc to within
     // the petal's own cup and spread.
     const s=(Math.floor((q[11]%1)*2048)-1024)/1024,c=Math.sqrt(1-s*s)
     const n=[-s*q[7]+q[8]*q[14]*c,c*q[15],s*q[8]+q[7]*q[14]*c]
     rollError=Math.max(rollError,1-n.reduce((v,x,i)=>v+x*head[i],0))
   }
   for(let j=3;j<10;j++)if(!parts.slice(0,3).some(q=>inside(q,end(parts[j],-1))))loose++
   for(let j=10;j<18;j++)if(!inside(parts[18],end(parts[j],-1)))loose++
 }
 console.log(seed,count,tilt.size,'inclinations',leaves.length,'leaves',petals.length,'petals',loose,'loose',protrude,'protrusions',rollError,'angular error (1-cos)')
 result.push(tilt.size>20&&leaves.length===7*count&&petals.length===8*count&&!loose&&!protrude&&rollError<.07&&count>50)
}
assert(result.every(Boolean))
