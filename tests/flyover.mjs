// Validate the navigation mesh against the actual bundled OSM footprints.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {flightLots,flightMesh} from '../dist/earth-buildings.js'
import {pins} from '../dist/earth-navigation.js'
import {universe} from '../dist/continuum.js'
import {locationFrame} from '../dist/roam.js'

const winding=p=>{
 let area=0
 for(let i=0;i<p.length;i+=2){
   const j=(i+2)%p.length
   area+=p[i]*p[j+1]-p[j]*p[i+1]
 }
 return area/2
}
const windingTest=[12,[-4,-4,4,-4,4,0,0,0,0,4,-4,4],3]
const roof=flightMesh(flightLots([windingTest],8322,'test'))
let area=0
for(let i=0;i<roof.length;i+=24){
 if(roof[i+3]||roof[i+4])continue
 area+=Math.abs(winding([roof[i],roof[i+1],roof[i+8],roof[i+9],roof[i+16],roof[i+17]]))
}
assert.equal(area,48)
assert(roof.every((n,i)=>i%8!==2||n===12||n===3))
let triangles=0,buildings=0
for(const pin of pins){
 const {city,lat,lon}=pin
 const seed=locationFrame(universe(8322),city,lat,lon).seed
 const source=JSON.parse(readFileSync(new URL('../dist/locations/'+city+'.json',import.meta.url)))
 const lots=flightLots(source.buildings,seed,city)
 const mesh=flightMesh(lots)
 assert.equal(mesh.length%24,0)
 assert(mesh.every(Number.isFinite))
 const heights=new Set(lots.flatMap(([h,,base])=>[Math.fround(h),Math.fround(base)]))
 let walls=0,tops=0
 for(let i=0;i<mesh.length;i+=24){
   const l=Math.hypot(mesh[i+3],mesh[i+4])
   assert(heights.has(mesh[i+2]))
   if(!l){tops++;continue}
   assert(Math.abs(l-1)<1e-5)
   walls++
 }
 assert(tops>=lots.length&&walls>=6*lots.length)
 assert(mesh.byteLength<4500000)
 buildings+=lots.length
 triangles+=mesh.length/24
}
console.log('Navigation mesh checked',buildings,'building parts,',triangles,'triangles, six districts.')
