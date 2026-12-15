import assert from 'node:assert/strict'
import {universe,beeWing,decodeWorld,encodeWorld,here,descend,cell} from '../dist/continuum.js'
import {locationFrame,habitatFrame,macroSite,visiblePatch,carrySky} from '../dist/roam.js'
import {lotSeed} from '../dist/architecture.js'
import {nearbyHabitat} from '../dist/seasons.js'
import {syntheticTile} from '../dist/pin-terrain.js'
import {instant,pins} from '../dist/earth-navigation.js'
import {linkTo} from '../dist/share.js'
const w=universe(8322,{time:4.5,weather:.28,wind:.69}),roundTrip=t=>decodeWorld(encodeWorld(t))
for(const pin of pins){
 const {city,lat,lon}=pin
 const continent=locationFrame(w,city,lat,lon)
 for(const [parent,seed] of [[continent,continent.seed],[descend(w,'world',city),w.root]]){
   const p={id:lotSeed(seed,51,-121,927),anchor:[51/16,1,-121/16]}
   const bed=habitatFrame({type:6,continuum:parent,seed},p)
   const wing=roundTrip(beeWing(bed))
   const site=macroSite(wing)
   assert.equal(site.id,city)
   assert.deepEqual(site.base,parent)
   assert.equal(site.groundSeed,seed)
   assert.deepEqual([site.east,1,site.north],p.anchor)
   assert.deepEqual([wing.root,wing.time,wing.wind,wing.weather],[8322,4.5,.69,.28])
 }
 const from={...w,...pins[0],type:6},to={...w,...pin,type:6}
 assert(Math.abs(instant(from)-instant(carrySky(from,to)))<2)
}
for(const field of ['alpine','canyon','estuary','quay']){
 const s={type:6,field,seed:w.root,ox:-192,oz:192}
 const patch={anchor:[-193.25,1,192.5],id:lotSeed(s.seed,-3092,3080,927)}
 const site=macroSite(roundTrip(beeWing(habitatFrame(s,patch))))
 assert.deepEqual(site.base,here(s))
 assert.deepEqual([site.field,site.east,site.north,site.groundSeed],[field,-193.25,192.5,w.root])
}
const s={type:6,target:[0,1,0],yaw:0,pitch:0,lens:40}
const patches=[{anchor:[0,1,-1]},{anchor:[1.3,1,4]},{anchor:[0,1,5]}]
const near=(sensor,x,y)=>nearbyHabitat(s,{habitat:{patches}},9,p=>visiblePatch({...s,sensor},p,x,y))
assert.deepEqual(near(0,1280,720).anchor,patches[1].anchor)
assert.deepEqual(near(0,360,740).anchor,patches[2].anchor)
assert.deepEqual(near(2,1280,720).anchor,patches[2].anchor)
const home={lat:46.127,lon:-121.234,biome:'forest'}
const base=locationFrame(w,null,home.lat,home.lon)
assert.equal(linkTo({...s,privatePin:true},'https://example.test/'),null)
assert.equal(macroSite(roundTrip(beeWing(habitatFrame({continuum:base},patches[1])))).id,null)
const trees=ox=>syntheticTile({home,ox,seed:base.seed}).trees.filter(([x,z])=>Math.hypot(x+ox-96,z)<120).map(([x,z,h,v])=>[(x+ox).toFixed(6),z,h,v])
assert(trees(0).length>50)
assert.deepEqual(trees(0),trees(192))
const huge=descend(base,'flower',42,cell([1n<<237n,1n,0n],0))
assert.equal(macroSite(roundTrip(huge)).id,null)
console.log('Free navigation passed. Six city clocks, city and field ancestry, camera framing, private pins and tiled trees.')
