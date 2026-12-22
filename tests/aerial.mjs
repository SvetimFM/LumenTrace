import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,buildCity,detailView,street,tree} from '../dist/streets.js'
import {bindWorld,universe,seattle,descend} from '../dist/continuum.js'
import {engine,pack} from '../dist/world.js'
import {sunlight} from '../dist/mapdata.js'
import {roofPlan} from '../dist/architecture.js'

// Both parcels are far enough from the camera cell for the coarse tier.
// The U's missing rectangle subtends thousands of pixels at this height.
const U=[156,-22,204,-22,204,22,194,22,194,-12,166,-12,166,22,156,22]
const R=[140,-70,182,-70,182,-50,140,-50]
assert.equal(roofPlan(U).error,28*34)
assert.equal(roofPlan(R).error,0)
const fixture=attach('venice',{lat:45,lon:12,buildings:[[19,U,0,.2],[17,R,0,.2]],water:[],green:[],roads:[]})
const scene=Object.assign(street('venice','venice'),{target:[0,350,0],yaw:0,pitch:Math.PI/2,lens:22,focus:350,optic:0})
sunlight(scene)
const mesh=buildCity(scene,detailView(scene),fixture)
assert.equal(mesh.stats.footprints,1)
assert.equal(mesh.stats.distant,1)
const E=engine(new WebAssembly.Module(read('dist/lens.wasm')))
E.upload(mesh.static,tree([]))
function hit(x,z){
 E.set(pack({...scene,target:[x,350,z]}))
 return E.pick(48,32,96,64)
}
for(let z=-11;z<22;z+=2)for(let x=167;x<194;x+=2){
 assert(Math.abs(hit(x,z)[3])<.01,'open courtyard')
}
assert.equal(hit(161,10)[3],19)
const north=hit(164,-64),south=hit(164,-56),ridge=hit(164,-60)
assert(north[8]<-.25&&south[8]>.25&&Math.abs(north[3]-south[3])<.001,'two inclined roof normals')
assert(ridge[3]>south[3]&&south[3]>17,'raised gable')
// A glancing ray into a gable end must hit solid roof between ridge and deck.
E.set(pack({...scene,target:[130,18,-60],pitch:0,yaw:Math.PI/2}))
const end=E.pick(48,32,96,64)
assert(end[2]>140&&end[2]<141&&end[6]<-.99,'closed gable')

for(const key of ['seattle','paris','tokyo','venice']){
 const g=attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const w=key==='seattle'?seattle(universe(8322)):descend(universe(8322),'street',key)
 function district(height,lens=22){
   const s=bindWorld(street(key,key,'2026-06-14',17.25),w)
   Object.assign(s,{target:key==='seattle'?[-160,height,-214]:[0,height,0],pitch:height===120?.74:1.52,
     yaw:key==='seattle'?.36:.227,lens,focus:height,seed:w.seed,auto:true})
   sunlight(s)
   const {stats,static:a}=buildCity(s,detailView(s),g)
   assert.equal(stats.footprints+stats.detailed+stats.distant,g.buildings.length,key+' kept one shell per parcel')
   assert(a.every(Number.isFinite)&&a[0]<60000&&a.length<=960004,key+' stayed within the static BVH budget')
   return {...stats,total:(a.length-a[1])/16}
 }
 const high=district(4000),near=district(350),oblique=district(120,108)
 assert(near.roofs>1200&&near.roofs>high.roofs)
 assert(near.footprints>g.buildings.length*.35&&near.footprints>high.footprints)
 assert(near.clusters>high.clusters)
 assert(oblique.roofs>0)
 console.log(key,'primitives at 4000 m, 350 m and 120 m telephoto',high.total,near.total,oblique.total,
   '350 m polygon footprints, roof parts and crown clusters',near.footprints,near.roofs,near.clusters)
}
