import assert from 'node:assert/strict'
import {growTree,plantCanopy} from '../dist/canopy.js'
import {createHabitat} from '../dist/ecology.js'
import {urbanHabitat} from '../dist/habitat.js'
import {generateField} from '../dist/field.js'
import {seasonalLandscape} from '../dist/seasons.js'

const date='2026-06-14'
const box=(a,x,y,z,t,w,h,l,angle=0,k=0,theme=0,code=0)=>
 a.push([x,y,z,t,w,h,l,Math.cos(angle),Math.sin(angle),k,theme,code,0,0,0,1])
const view=(ox,pixels=1024)=>({x:-ox,z:0,pixels,altitude:0})
const absolute=(a,ox)=>a.map(q=>q.map((v,i)=>Math.round(1e6*(v+(i?0:ox)))))
const scrub={x:0,z:0,h:1.2,key:401,species:4}
const parts=growTree(scrub,date,40,3)
assert.equal(parts.filter(q=>q[10]===124).length,28)
assert.equal(parts.filter(q=>q[10]===126&&q[1]<q[5]).length,7)
assert(parts.filter(q=>q[10]===126).every(q=>q[4]<.045))
assert.deepEqual(parts,growTree(scrub,date,40,4))

// Move the district origin while keeping the photographed roots fixed.
// This compares every blade section, flower disc, seed head and nectar site.
function patch(field,ox,pixels,limit=2400){
 const seed=field==='alpine'?8322:7396
 const s={seed,date,field,key:field,ox,oz:0}
 const g=seasonalLandscape(generateField(field,seed,ox),s)
 const a=[],stats={}
 const habitat=createHabitat(a,box,g,s,view(ox,pixels),limit,stats)
 assert(stats.plants===a.length&&a.length<=limit)
 for(const q of a){
   assert(q.length===16&&q.every(Number.isFinite))
   assert(q[4]>0&&q[5]>0&&q[6]>0)
   assert(Math.abs(Math.hypot(q[14],q[15])-1)<1e-6)
 }
 return {geometry:absolute(a,ox),sites:absolute(habitat.nectar,ox),stats}
}
for(const field of ['alpine','canyon']){
 for(const pixels of [512,1024,4096]){
   const a=patch(field,0,pixels)
   assert.deepEqual(a,patch(field,192,pixels))
   assert(a.sites.length>0)
   if(field==='alpine')assert(a.stats.reeds>0)
   patch(field,0,pixels,519)
 }
}

// The street crosses two different clipping boundaries. Street planting
// follows world stations, and a low door mat excludes a potential trunk.
function street(ox,mat=false){
 const a=[],s={seed:671,date},g={field:'quay',buildings:[],green:[],water:[],ox,oz:0}
 const x=-502-ox+(ox?51:0),l=1024
 box(a,x+l*.5,.024,0,3,5.6,.012,l*.5,Math.PI/2)
 const pots=[]
 urbanHabitat(a,g,s,view(ox),(x,z)=>pots.push([Math.round(x),Math.round(z)]),[])
 if(mat)box(a,-ox,.034,6.36,7,78,.004,.3,0,0,0,968)
 const stats={}
 plantCanopy(a,g,s,view(ox),[{tx:[{x,z:0,a:Math.PI/2,l}],w:10}],7300,stats)
 const stems=a.filter(q=>q[10]>=126&&q[4]>.045&&q[1]<q[5]&&q[15]>.93&&Math.abs(q[0]+ox)<77)
 return {pots,stems:absolute(stems,ox)}
}
const open=street(0)
assert(open.pots.length>0&&open.stems.some(q=>q[2]>0))
assert.deepEqual(open,street(192))
assert(street(0,true).stems.every(q=>q[2]<0))
console.log('Scrub morphology, shoreline/flower continuity, clipping, street clearance and patch budgets passed.')
