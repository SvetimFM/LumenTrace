// Which way famous buildings look, held against somebody else's measure: the outline that
// the map has of the same building. The sides of an outline say its direction up to a
// quarter turn. Round buildings and those without an outline of their own say nothing.
//   node tests/landmark-heading.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach} from '../dist/streets.js'
import {famousIn,covers} from '../dist/famous.js'
import {survey} from '../dist/fabric.js'
const {hypot,atan2,cos,sin,PI,abs}=Math,wrong=[],said=[]
for(const city of ['tokyo','seattle','nyc','paris','london','venice']){
 const g=attach(city,JSON.parse(readFileSync(new URL('../dist/locations/'+city+'.json',import.meta.url)))),map=survey(g)
 for(const q of famousIn(g)){
   if(q.foot.r)continue
   const lots=map.lots.filter(l=>covers(g,l)===q)
   let re=0,im=0,all=0
   for(const {p} of lots)for(let i=0;i<p.length;i+=2){
     const j=(i+2)%p.length,dx=p[j]-p[i],dz=p[j+1]-p[i+1],l=hypot(dx,dz),a=4*atan2(dx,dz)
     // Long sides count more: a short one is known less well.
     re+=l*l*cos(a);im+=l*l*sin(a);all+=l*l
   }
   // An outline of many directions has none.
   const sure=all?hypot(re,im)/all:0
   if(sure<.7){said.push(`${q.id}: ${lots.length?'no clear direction':'no outline'}`);continue}
   const own=atan2(im,re)/4*180/PI,off=((q.to-own)%90+135)%90-45
   said.push(`${q.id}: ${off.toFixed(1)} degrees off the map`)
   if(abs(off)>2)wrong.push(said.at(-1))
 }
}
console.log(said.join('\n'))
assert(said.filter(s=>s.includes('off the map')).length>=6,'too few buildings can be compared')
assert.deepEqual(wrong,[])
console.log('landmark-heading: all within 2 degrees of the map')
