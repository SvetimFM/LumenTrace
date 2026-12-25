// Compare chart buildings with the actual district BVH, including coarse
// boxes and triangulated roofs, for every bundled map. A mapped building shows
// its height and the colour of its roof from orbit and from the street. A house
// that a laser saw in steps may be one block from afar, as high as its parts are
// on average, where these are few pixels high.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {flightLots} from '../dist/earth-buildings.js'
import {pins} from '../dist/earth-navigation.js'
import {universe} from '../dist/continuum.js'
import {locationFrame} from '../dist/roam.js'
import {attach,buildCity,street} from '../dist/streets.js'
import {complete} from '../dist/facts.js'
import {survey,lotKey,landmarksOf,thingsOn} from '../dist/fabric.js'
import {substances} from '../dist/substance.js'

// A finish back to the numbers of a screen, as the chart paints them.
const srgb=v=>255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)
const p=[-4,-4,4,-4,4,0,0,0,0,4,-4,4]
assert.deepEqual(flightLots([[12,p,3,.3]],8322,'seattle')[0].slice(0,4),[12,p,3,.3])
assert.equal(flightLots([[0,p,21]],8322,'paris')[0][0],23)
let count=0
for(const {city,lat,lon} of pins){
 const seed=locationFrame(universe(8322),city,lat,lon).seed
 const map=JSON.parse(readFileSync(new URL('../dist/locations/'+city+'.json',import.meta.url)))
 const lots=flightLots(complete(map).buildings,seed,city)
 attach(city,map)
 const camera=street(city,city)
 camera.seed=seed;camera.target=[0,420,0]
 const district=buildCity(camera),tree=district.static
 if(map.version>=2){
   count+=mapped(city,seed,map,lots,district)
   continue
 }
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
function mapped(city,seed,map,lots,{static:tree,instances}){
 const solids=new Map(),chart=new Map(),plan=survey(map),near=(a,b)=>Math.abs(a-b)<.02
 // A tower that hangs over a low part of its house has the same outline.
 for(const q of lots)(chart.get(q[1])??chart.set(q[1],[]).get(q[1])).push(q)
 for(let i=tree[1],n=0;i<tree.length;i+=16,n++){
   const list=solids.get(instances[n])
   if(list)list.push(i);else solids.set(instances[n],[i])
 }
 let matched=0,painted=0,blocks=0,wrong=0,ground=0,off=0
 // From the air a wheel is the steps of the map, nearby a row draws it round.
 const marks=landmarksOf(map,seed,plan).filter(m=>m.redrawn.length),round=new Set(marks.flatMap(m=>m.redrawn))
 for(const m of marks)assert(solids.has(m.seed),city+' has lost '+m.name)
 for(const lot of plan.lots){
   if(round.has(lot)){assert(chart.has(lot.p));matched++;painted++;continue}
   const [height,,base,,,ink]=chart.get(lot.p).reduce((a,b)=>Math.abs(b[0]-lot.h)<Math.abs(a[0]-lot.h)?b:a)
   assert(Number.isFinite(height)&&height>=base)
   const house=lot.house??lot,own=solids.get(lotKey(seed,lot))??solids.get(lotKey(seed,house))??[],things=thingsOn(plan,lot),{area}=lot.plan
   // What a laser saw on a roof is no part of the height of the house.
   const high=i=>tree[i+3]===21?Math.max(tree[i+1],tree[i+5],tree[i+12]):tree[i+1]+(tree[i+3]===1?tree[i+5]:tree[i+5]*tree[i+15]+Math.abs(tree[i+14])*tree[i+6])
   const tops=own.filter(i=>!(tree[i+3]===7&&things.some(q=>near(q[0],tree[i])&&near(q[1],tree[i+2])))).map(high),apart=list=>Math.min(...list.map(y=>Math.abs(y-height)))
   if(apart(lot.house?tops:[Math.max(...tops)])<.3)matched++
   else if(lot.house){
     // From afar some parts of a house stand together as one box, about as high.
     // It lies over their middle and has the number of the house. A shed in a
     // light shaft may vanish in it, but no wing and no tower.
     const over=own.filter(i=>{const x=lot.X-tree[i],z=lot.Z-tree[i+2],c=tree[i+7],s=tree[i+8];return tree[i+3]===7&&Math.abs(x*c-z*s)<tree[i+4]+1&&Math.abs(x*s+z*c)<tree[i+6]+1})
     if(over.length){
       const by=apart(over.map(high));blocks++;wrong+=by>5;ground+=area;off+=by*area
       assert(by*Math.sqrt(area)<120,`${city}: ${lot.i}, ${height} m high on ${area.toFixed()} m2, stands in a box that is ${by.toFixed(1)} m higher or lower`)
     }
   }
   // The roof of the district has the colour that the chart paints.
   const cover=own.find(i=>tree[i+10]===200+lot.f.roofMaterial&&(tree[i+9]>=1)===(lot.f.roofColour!=null))
   if(cover===undefined)continue
   const k=tree[cover+9]-1,rgb=k>=0?[k>>16,k>>8&255,k&255].map(v=>(v/255)**2):substances[lot.f.roofMaterial].rgb
   assert(rgb.every((v,j)=>Math.abs(srgb(Math.min(1,v))-(ink>>(16-8*j)&255))<4||k>=0&&v<.003),city+' roof '+ink?.toString(16)+' is '+rgb.map(srgb))
   painted++
 }
 console.log(city,'chart and district matched',matched,'heights and',painted,'roofs of',lots.length+(blocks?', and '+blocks+' parts stand in one box with others, '+wrong+' of them off by more than 5 m, by '+(off/ground).toFixed(1)+' m on average':''))
 assert(matched+blocks>=.995*lots.length&&wrong<=.01*lots.length&&off<=2*ground,city+' chart and district diverged')
 assert(painted>=.97*lots.length,city+' has roofs of another colour from above')
 return matched
}
console.log('Verified',count,'roof heights and material addresses against district geometry.')
