// A delayed mesh uses the same stem nodes and leaf attachment positions
// as the incoming bed. Test the public actor builder in two wind states.
import assert from 'node:assert/strict'
import {waterfrontView} from './seattle.mjs'
import {pollinatorStudy} from '../dist/seasons.js'
import {subjectBase,buildSubject} from '../dist/subjects.js'
import {toDistrict} from '../dist/spatial.js'
let stem=0,root=0,tip=0,seen=0
const counts=[]
for(const [seed,time] of [[8322,.38],[6873,3.21]]){
 const {g,study,frame}=waterfrontView({seed,time})
 const mesh=buildSubject(study),base=subjectBase(study)
 const leaves=[],stems=[]
 let X,Z,A
 function begin(x,z,a){X=x;Z=z;A=a}
 function part(x,y,z,w,h,l,type,theme,tilt){
   if(theme!==83)return
   const d=[Math.sin(A)*Math.cos(tilt),-Math.sin(tilt),Math.cos(A)*Math.cos(tilt)]
   const mid=[X,y,Z],at=t=>mid.map((v,j)=>v+t*d[j])
   if(w===h)stems.push(mid)
   else leaves.push([at(-l),at(l)])
 }
 pollinatorStudy(g,1000,410,begin,part,()=>{})
 counts.push([stems.length,leaves.length])
 const compare=(point,local)=>Math.hypot(...toDistrict(local,frame).map((v,j)=>v-point[j]))
 const vertex=j=>mesh.dynamic.subarray(j,j+3)
 for(const [i,f] of base.flowers.entries()){
   for(let j=0;j<5;j++){
     const k=i*18+j*3,p=study.blooms.points
     const mid=[0,1,2].map(u=>(p[k+u]+p[k+3+u])*.5)
     stem=Math.max(stem,Math.min(...stems.map(p=>compare(p,mid))))
   }
   for(const {start,end} of f.leaves){
     root=Math.max(root,Math.min(...leaves.map(([p])=>compare(p,vertex(start+16)))))
     tip=Math.max(tip,Math.min(...leaves.map(([,q])=>compare(q,vertex(end-24)))))
     seen++
   }
 }
}
console.log({counts,stem,root,tip,seen})
assert(stem<1e-6&&root<1e-6&&tip<1e-6)
assert(counts.every(([s,n])=>s===15&&n===18))
