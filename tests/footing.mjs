// What stands on what. A storey that begins above the street stands on the part
// below it or hangs between its neighbours, as a bridge does. A map that leaves
// a part out, or a reader that loses one, shows as a house in the air.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach} from '../dist/streets.js'
import {survey} from '../dist/fabric.js'
import {inside} from '../dist/mapdata.js'
const {abs,min,max,hypot,ceil}=Math
const box=(x,z,w,l=w)=>[x-w,z-l,x+w,z-l,x+w,z+l,x-w,z+l]
const beside=(x,z,e)=>{const t=max(0,min(e.l,(x-e.x)*e.dx+(z-e.z)*e.dz));return hypot(e.x+t*e.dx-x,e.z+t*e.dz-z)}

// The capsules of the wheel hang in its rim, which is drawn by hand. The roof of
// the tower hangs between its walls on the map too, where nobody sees it.
const aloft=new Set(['London Eye','Victoria Tower'])
let raised=0,between=0,standing=0
for(const key of ['london','nyc','paris','seattle','tokyo','venice']){
 const {lots}=survey(attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json'))))
 const beneath=q=>lots.filter(o=>o!==q&&o.base<q.base&&hypot(o.X-q.X,o.Z-q.Z)<=o.reach+q.reach+3)
 const stands=(q,near=beneath(q))=>{
   const p=q.p,spots=[[q.X,q.Z]]
   for(let i=0;i<p.length;i+=2)spots.push([.9*p[i]+.1*q.X,.9*p[i+1]+.1*q.Z])
   return near.some(o=>o.h>q.base-1.6&&spots.some(([x,z])=>inside(x,z,p)&&inside(x,z,o.p)))
 }
 for(const q of lots)if(q.base>2.2&&q.h-q.base>2.2&&4*q.plan.w*q.plan.l>60&&!aloft.has(q.f.name)){
   raised++
   // What a laser saw in steps is one body. It stands where one of its parts does.
   const body=q.f.flown?lots.filter(o=>o.f.of===q.f.of&&o.base===q.base):[q],near=beneath(q)
   if(body.some(o=>stands(o,o===q?near:beneath(o))))continue
   // A deck that nobody holds stands on columns of its own.
   if(body.reduce((n,o)=>n+(o.columns?.length??0),0)>3){standing++;continue}
   between++
   let held=0
   for(const o of body){
     const walls=(o===q?near:beneath(o)).filter(o=>o.h>q.base+.3)
     for(const e of o.edges){const n=max(1,ceil(e.l/1.5));for(let i=0;i<n;i++){const u=e.l*(i+.5)/n,x=e.x+e.dx*u,z=e.z+e.dz*u;if(walls.some(o=>inside(x,z,o.p)||o.edges.some(E=>beside(x,z,E)<3)))held+=e.l/n}}
   }
   assert(held>2,`${key}: ${q.f.name??q.kind} floats ${q.base.toFixed(1)} m over the street at ${q.X.toFixed(0)} ${q.Z.toFixed(0)}`)
 }
}
assert(raised>150,raised+' parts begin above the street')

// The foot of a tower is a count of floors, the top of its pedestal is measured.
// They meet. A foot that somebody has measured stays where it is.
const none={roads:[],water:[],green:[],paths:[],areas:[],edges:[],rails:[],decks:[],things:{},shops:[]}
const town=(...rows)=>survey(attach('town'+rows.length+rows[0][2],{version:2,lat:47.6,lon:-122.3,...structuredClone(none),wholes:[{name:'Tower'}],
 buildings:rows.map(([h,p,base,f])=>[h,p,base,null,null,{of:1,...f}])})).lots
const foot=rows=>town(...rows).find(q=>q.h>100).base
assert.equal(foot([[157,box(0,0,20),0,{floors:41,minFloor:11}],[37,box(0,0,10),0]]),37,'a tower on a pedestal about as high as its foot')
assert.equal(foot([[110,box(0,0,13),0,{floors:34,minFloor:4}],[8,box(0,0,18),0,{floors:4}]]),8,'a tower from the fourth floor on stands on a base of four')
assert(abs(foot([[157,box(0,0,20),0,{floors:41,minFloor:11}],[12,box(0,0,10),0,{floors:3}]])-157/41*11)<.1,'a low part below it is not its pedestal')
assert.equal(foot([[157,box(0,0,20),43,{floors:41}],[37,box(0,0,10),0,{floors:11}]]),43,'a measured foot')
console.log(`footing: ${raised} parts begin above the street, ${between} of them hang between their neighbours, ${standing} stands on columns, none in the air`)
