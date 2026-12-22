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
let total=0,hits=0,rays=0
for(const key of ['seattle','nyc','tokyo','paris']){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const s=street(key,key),city=buildCity(s)
 let nodes=0
 for(const [t,lens] of [[0,24],[.375,85],[1.5,20],[3.25,130]]){
   s.lens=lens;s.time=t;s.shutter=.0125
   const packet=moving(s,city,false,3840)
   const from=s.target.slice()
   for(let k=-4;k<=4;k++)for(let i=0;i<256;i++){
     const [steps,seen]=visits(packet,from,(i+.13)*PI/128,(k+.17)*.024)
     hits+=seen;nodes+=steps;rays++
   }
 }
 total+=nodes
 console.log(key,nodes)
}
console.log({total,hits,rays})
// v184 visited 1,286,684 boxes for these 36,864 rays. Require the
// same visible leaf candidates and at least 10% fewer box tests.
assert.equal(hits,15397,'different moving geometry')
assert(total<=1158015,'excessive work finding moving surfaces')
