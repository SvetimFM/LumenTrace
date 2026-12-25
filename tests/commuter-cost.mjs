// Count contact hierarchy visits independently of adapter scheduling.
// Scan both sides of every district and a shallow elevation fan. Include
// indirect visibility outside the gate and the backs of the vehicles.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {street,attach,buildCity,moving} from '../dist/streets.js'
const {min,max,sin,cos,PI}=Math
function visits(buf,[x,y,z],a,b){
 const X=1/sin(a),Y=1/b,Z=1/cos(a)
 let n=0,leaves=0
 for(let j=4,end=4+8*buf[0];j<end;){
   const u=(buf[j]-x)*X,v=(buf[j+1]-y)*Y,w=(buf[j+2]-z)*Z
   const U=(buf[j+4]-x)*X,V=(buf[j+5]-y)*Y,W=(buf[j+6]-z)*Z
   n++
   if(max(.001,min(u,U),min(v,V),min(w,W))>min(54000,max(u,U),max(v,V),max(w,W))*1.000001)j=4+buf[j+3]*8
   else{if(buf[j+7])leaves++;j+=8}
 }
 return [n,leaves]
}
// The same ray against every leaf, without the hierarchy.
function every(leaves,[x,y,z],a,b){
 const X=1/sin(a),Y=1/b,Z=1/cos(a)
 let n=0
 for(let j=0;j<leaves.length;j+=6){
   const u=(leaves[j]-x)*X,v=(leaves[j+1]-y)*Y,w=(leaves[j+2]-z)*Z
   const U=(leaves[j+3]-x)*X,V=(leaves[j+4]-y)*Y,W=(leaves[j+5]-z)*Z
   if(max(.001,min(u,U),min(v,V),min(w,W))<=min(54000,max(u,U),max(v,V),max(w,W))*1.000001)n++
 }
 return n
}
let total=0,hits=0,rays=0,checked=0
for(const key of ['seattle','nyc','tokyo','paris']){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const s=street(key,key),city=buildCity(s)
 let nodes=0
 for(const [t,lens] of [[0,24],[.375,85],[1.5,20],[3.25,130]]){
   s.lens=lens;s.time=t;s.shutter=.0125
   const packet=moving(s,city,false,3840)
   const from=s.target.slice(),leaves=[]
   for(let j=4,end=4+8*packet[0];j<end;j+=8)if(packet[j+7])leaves.push(...packet.subarray(j,j+3),...packet.subarray(j+4,j+7))
   for(let k=-4;k<=4;k++)for(let i=0;i<256;i++){
     const [steps,seen]=visits(packet,from,(i+.13)*PI/128,(k+.17)*.024)
     hits+=seen;nodes+=steps;rays++
     if(i%8)continue
     assert.equal(seen,every(leaves,from,(i+.13)*PI/128,(k+.17)*.024),'the hierarchy hides moving geometry')
     checked++
   }
 }
 total+=nodes
 console.log(key,nodes)
}
console.log({total,hits,rays,checked})
// v184 visited 1,286,684 boxes for 15,397 visible leaf candidates on the
// streets of its time, 83.6 for each. Whatever drives today, require at
// least 10% fewer box tests for a candidate.
assert(hits>12000,'too little moves to measure')
assert(total<=.9*1286684/15397*hits,'excessive work finding moving surfaces')
