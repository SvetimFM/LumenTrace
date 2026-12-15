// Compare chart buildings with the actual district BVH, including coarse
// boxes and triangulated roofs, for every bundled map.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {flightLots} from '../dist/earth-buildings.js'
import {pins} from '../dist/earth-navigation.js'
import {universe} from '../dist/continuum.js'
import {locationFrame} from '../dist/roam.js'
import {attach,buildCity,street} from '../dist/streets.js'

const p=[-4,-4,4,-4,4,0,0,0,0,4,-4,4]
assert.deepEqual(flightLots([[12,p,3,.3]],8322,'seattle')[0].slice(0,4),[12,p,3,.3])
assert.equal(flightLots([[0,p,21]],8322,'paris')[0][0],23)
let count=0
for(const {city,lat,lon} of pins){
 const seed=locationFrame(universe(8322),city,lat,lon).seed
 const map=JSON.parse(readFileSync(new URL('../dist/locations/'+city+'.json',import.meta.url)))
 const lots=flightLots(map.buildings,seed,city)
 attach(city,map)
 const camera=street(city,city)
 camera.seed=seed;camera.target=[0,420,0]
 const tree=buildCity(camera).static
 const roofs=new Map()
 for(let i=tree[1];i<tree.length;i+=16){
   const type=tree[i+3],paint=tree[i+9]
   if(type!==1&&type!==2)continue
   if(!roofs.has(paint))roofs.set(paint,[])
   roofs.get(paint).push(tree[i+1]+(type===1?tree[i+5]:0))
 }
 let matched=0
 for(const [height,,base,tone] of lots){
   assert(Number.isFinite(height)&&height>=base+2)
   if(roofs.get(Math.fround(tone))?.some(y=>Math.abs(y-height)<.0001))matched++
 }
 console.log(city,'chart and district matched',matched,'of',lots.length)
 assert.equal(matched,lots.length,city+' chart and district diverged')
 count+=matched
}
console.log('Verified',count,'roof heights and material addresses against district geometry.')
