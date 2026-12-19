import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {earthOpening,canOpenEarth,groundZoom} from '../dist/earth-zoom.js'
import {ceiling,flightHeight,flightPose} from '../dist/earth-flight.js'
import {pins,chartOffset} from '../dist/earth-navigation.js'
import {filmScale,generate} from '../dist/world.js'
import {attach,street} from '../dist/streets.js'
import {lensCentre,nadir,localPoint,toDistrict} from '../dist/spatial.js'
import {bindWorld,garden,seattle,universe,pier} from '../dist/continuum.js'
const near=(x,y,tol=1e-6)=>assert(Math.abs(x-y)<tol,x+' disagrees with '+y)
const same=(a,b)=>a.forEach((v,i)=>near(v,b[i]))
const ground=seattle(universe(421))
const map=JSON.parse(readFileSync(new URL('../dist/locations/seattle.json',import.meta.url)))
attach('seattle',map)
const city=bindWorld(street('seattle','Seattle'),ground)
city.target=[-160,1.62,-214]
city.seed=ground.seed
const bed=garden(ground)
const flower=bindWorld(generate(7,bed.seed),bed)
flower.surround={ground:city,patch:pier}
const [lat,lon]=pins.find(p=>p.city==='seattle').origin
for(const s of [city,flower])for(const [width,height] of [[1140,780],[390,844],[1920,816]]){
 const initial=structuredClone(s)
 const track=earthOpening(s,{width,height,map})
 near(track.view(0).camera[3],13500)
 const view=track.view(1),first=track.pose(0)
 near(view.camera[3]*1000,ceiling)
 near(filmScale(first,width,height),view.camera[2])
 near(first.pitch,nadir)
 const frame={anchor:localPoint(city,pier.anchor),heading:pier.heading}
 const point=pose=>s.type===6?lensCentre(pose):toDistrict(lensCentre(pose),frame)
 const axis=chartOffset(lat,lon,view.eye.lat,view.eye.lon)
 same(point(first),[axis[0]*1000,ceiling,axis[1]*1000])
 near(Math.cos(view.yaw),Math.cos(first.yaw+(s.type===7?pier.heading:0)))
 for(const t of [0,.05,.25,.5,.75,.92,1]){
   const a=track.pose(t),b=track.pose(t)
   assert.deepEqual(a,b)
   assert(point(a).every(Number.isFinite))
   assert(a.lens>0&&a.focus>0)
 }
 same(point(track.pose(.999999999)),point(s))
 assert.deepEqual(track.pose(1),s)
 assert.deepEqual(s,initial)
 track.dispose()
 await assert.rejects(track.render(0),{name:'AbortError'})
}
for(const other of [generate(7),generate(2),{...city,field:'orbit'},{...city,field:'alpine'},
 {...flower,surround:{ground:{...city,field:'canyon'},patch:pier}}]){
 assert(!canOpenEarth(other))
 assert.equal(earthOpening(other),null)
}
// The same natural-log increment can come from a pinch or a wheel. Start
// the flight below 8 m and return the lens and focus exactly at touchdown.
const s=structuredClone(city)
const walk={altitude(y){
 flightHeight(s,Math.min(y,ceiling))
 return y>ceiling
}}
const zoom=k=>groundZoom(s,k,walk,1140,780)
assert.equal(zoom(-.32),false)
s.lens=6
assert.equal(zoom(.32),false)
const before=structuredClone(s)
assert.equal(zoom(-.32),'takeoff')
assert(s.landing?.flight)
for(let i=0;i<8;i++)assert.equal(zoom(-.32),'fly')
for(let i=0;i<10&&s.landing;i++)zoom(.32)
assert(!s.landing)
same(s.target,before.target)
for(const k of ['lens','pitch','yaw','focus'])near(s[k],before[k])
for(let i=0;i<24;i++)if(zoom(-.32)==='orbit')break
assert(s.landing?.flight)
near(s.target[1],ceiling)
// Roof collisions and very low tripods must not strand an altitude
// gesture in the flight state, where subsequent macro picks are disabled.
for(const height of [.4,1.62,11.9,48]){
 const roof={...city,target:[0,height,0],lens:6}
 const pilot={altitude:y=>{flightHeight(roof,y);return false}}
 assert.equal(groundZoom(roof,-.2,pilot,1140,780),'takeoff')
 assert(roof.landing?.flight)
 assert.equal(groundZoom(roof,.25,pilot,1140,780),'fly')
 near(roof.target[1],height)
 assert(!roof.landing)
}
const placed={...city,target:[0,1.62,0]}
flightPose(placed,ceiling,.45,23,{...city,target:[4,28.8,6]})
assert(flightHeight(placed,27.45))
same(placed.target,[4,28.8,6])
assert(!placed.landing)
flightPose(placed,ceiling,.45,23,{...city,target:[4,1.62,6]})
placed.target[0]+=12
const blocked={altitude:y=>{flightHeight(placed,Math.max(y,15.3));return false}}
for(let i=0;i<12&&placed.landing;i++)groundZoom(placed,.4,blocked,1140,780)
near(placed.target[1],15.3)
assert(!placed.landing,'flight must release the lens when an unexpected roof blocks the descent')
console.log('City and linked garden film registration, camera endpoints, reverse, cancellation and altitude continuity passed.')
