import assert from 'node:assert/strict'
import {lotSeed,bridgeKit} from '../dist/architecture.js'
import {generateField,frameField} from '../dist/field.js'
import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {earcut} from '../dist/geo.js'
import {solidLimit} from '../dist/budget.js'

// Signed coordinate symmetry used to clone 854 lots in this neighbourhood.
const streams=new Set()
for(let i=-35;i<=35;i++)for(let j=-35;j<=35;j++)streams.add(lotSeed(9413,i,j,33))
assert.equal(streams.size,71*71)
const kits=new Set()
for(let k=2;k<=7;k++){
 const kit=[]
 bridgeKit(kit,(A,...args)=>A.push(args),0,0,72,Math.PI/2,11,k,10,500,182)
 assert(kit.length>80&&kit.length<400)
 for(const [,y,z,t,w,h] of kit){
   // Road along X, hence Z is lateral position. Any cross-piece needs
   // the full vertical clearance. Other members stay beyond the carriageway.
   if(Math.abs(z)-w<4.35)assert(y-h>4.55,'overhead clearance '+k)
   assert([7,13,16].includes(t))
 }
 kits.add(JSON.stringify(kit))
}
assert.equal(kits.size,6)
const snap=x=>Math.round(1e5*x)/1e5
function local(g){
 const lots=[]
 for(const [h,p,b,k,meta] of g.buildings){
   const v=p.map((x,i)=>snap(x+(i%2?g.oz:g.ox)))
   if(v.some(x=>Math.abs(x)>180))continue
   assert(h>b&&b>=0)
   const mesh=earcut(p)
   assert(mesh.length===3*(p.length/2-2),'valid footprint')
   lots.push([h,v,b,k,meta])
 }
 const stations=[...(g.hoops||[]),...(g.installations||[])]
   .map(([x,z,...args])=>[snap(x+g.ox),snap(z+g.oz),...args])
   .filter(([x,z])=>Math.max(Math.abs(x),Math.abs(z))<180)
 return {lots,stations}
}
for(const id of ['estuary','quay','orbit']){
 const g=generateField(id)
 const a=local(g),b=local(generateField(id,g.seed,192,-192))
 assert.deepEqual(a,b,id+' addresses survive floating origin change')
 assert.notDeepEqual(a,local(generateField(id,g.seed+911)))
 if(id==='orbit')assert.equal(new Set(g.installations.map(o=>o[2])).size,3)
 if(id==='estuary')assert.equal(new Set(g.roads.filter(p=>p[3]).map(p=>p[3])).size,6)
 attach(id,g)
 const scene=frameField(street(id,id),id)
 scene.seed=g.seed
 const geometries=[]
 for(const lens of [8,30,1200]){
   const s={...scene,lens}
   const c=buildCity(s,detailView(s))
   const n=(c.static.length-c.static[1])/16
   geometries.push(n)
   assert(n<=solidLimit&&c.static.every(Number.isFinite))
   if(id==='orbit')assert(c.stats.instruments>1600)
   if(id==='estuary')assert(c.stats.bridges>2)
 }
 assert(geometries.at(-1)>geometries[0])
 console.log(id,geometries,'primitives at 8, 30 and 1200 mm')
}
console.log('Independent signed address streams, span clearances, stable parcels, mesh budgets passed')
