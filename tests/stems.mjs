// Shared rings must stay closed and smoothly lit through solver motion.
// Check the live coordinates, not an approximate bounding cylinder.
import {waterfrontView} from './seattle.mjs'
import {generate} from '../dist/world.js'
import {subjectBase,buildSubject} from '../dist/subjects.js'
import {plants,stepGarden} from '../dist/garden.js'
import assert from 'node:assert/strict'
const {study}=waterfrontView()
const scores=[]
for(const s of [study,generate(7,7707)]){
 const base=subjectBase(s)
 const b=plants(s,base)
 let gap=0,least=1,span=0,count=0
 const update=()=>{
   const {dynamic:v}=buildSubject(s)
   assert(v.every(Number.isFinite))
   for(const [i,f] of base.flowers.entries()){
     const at=f.tube,h=7*8
     for(let ring=1;ring<5;ring++)for(let j=0;j<7;j++){
       const a=at+(2*ring-1)*h+8*j,c=a+h
       gap=Math.max(gap,Math.hypot(...[0,1,2].map(k=>v[a+k]-v[c+k])))
       least=Math.min(least,[4,5,6].reduce((d,k)=>d+v[a+k]*v[c+k],0))
       count++
     }
     for(let ring=0;ring<10;ring++){
       const j=(ring+1)>>1
       for(let v0=0;v0<7;v0++){
         const a=at+ring*h+8*v0
         span=Math.max(span,Math.hypot(...[0,1,2].map(k=>v[a+k]-b.points[18*i+3*j+k])))
       }
     }
   }
 }
 update()
 s.wind=2.35
 for(let i=0;i<28;i++){
   stepGarden(s,base,1/36)
   update()
 }
 console.log(s.seed,'corners',count,'peak gap',gap,'min joint normal dot',least,'radius',span)
 scores.push(gap<=1e-7&&least>=.999&&span<.006)
}
assert(scores.every(Boolean),'Open or discontinuously shaded stem')
