import {planetLens,loadDistrict} from './orbit-fixture.mjs'
// Deterministic low-altitude custom-pin lifecycle without external tiles.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setImmediate as next} from 'node:timers/promises'
import {universe} from '../dist/continuum.js'
import {orbitView,earthScene} from '../dist/earth-render.js'
import {pins,landing,chartOffset} from '../dist/earth-navigation.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {locationFrame} from '../dist/roam.js'
import {prepareLand} from '../dist/earth-ground.js'
import {flightLots} from '../dist/earth-buildings.js'
import {invented,shifted} from '../dist/relief.js'
import {planetCamera} from '../dist/earth-film.js'
import {siteScene} from '../dist/orbit-site.js'

globalThis.fetch=async url=>{
 assert.equal(url.protocol,'file:')
 return new Response(readFileSync(url))
}
const source={...universe(42737),...pins[0]}
const a={lat:46.127,lon:-121.234},b={lat:35.119,lon:132.121}
const offset=(p,x,z)=>{
 const [lat,lon]=shifted(p.lat,p.lon,x,z)
 return {lat,lon}
}
const w=128,h=96
const view=(pin,alt=420,eye=null)=>orbitView({...pin,progress:orbitProgress(alt),eye},w,h)
const close=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' != '+b)
async function ready(engine){
 for(let i=0;i<300&&engine.loadingChart;i++)await new Promise(r=>setTimeout(r,3))
 assert(!engine.loadingChart,'local preview must not wait for external coverage')
}
const calls=[]
function provider(lat,lon){
 const job=Promise.withResolvers()
 calls.push({lat,lon,...job})
 return job.promise
}
const controller=new AbortController()
let draws=0
const engine=await earthScene(source,controller.signal,()=>draws++,provider)
for(const alt of [13500000,2250])engine.prepare(view(a,alt),true)
engine.prepare(view(pins[0],420,a),true) // Panning to a point does not select it.
engine.prepare(view(a)) // A gallery replay is private.
await ready(engine)
assert.equal(calls.length,0)
assert.equal(engine.localCoverage,'Simulated')
engine.prepare(view(a),true)
await ready(engine)
const draft=engine.film()
assert.equal(draft.district.home.biome,'forest')
assert.equal(draft.district.map.synthetic,true)
assert.equal(draft.district.key,'terrain')
assert.equal(draft.view.chart,'terrain')
const target=landing(source,a)
const world=locationFrame(universe(source.seed,target),null,a.lat,a.lon)
assert.deepEqual(draft.district.world,world)
const eye=offset(a,34,-21)
for(let i=0;i<12;i++)engine.prepare(view(a,420,eye),true)
assert.equal(calls.length,1)
assert.equal(calls[0].lat,a.lat)
assert.equal(calls[0].lon,a.lon)
const [cx,cz]=engine.landingOffset
close(cx,.034);close(cz,-.021)
const map=prepareLand({...a,biome:'forest',relief:invented('alpine',world.seed),
 roads:[[5,[240,0,240,380]]],water:[],green:[],buildings:[[0,[80,80,80,100,100,100,100,80]]],ox:0,oz:0})
const copy=structuredClone(map)
calls[0].resolve(map)
await next()
const frame=engine.film(),site=frame.district
assert.equal(engine.localCoverage,'Local map')
assert.equal(site.map,map)
assert.equal(frame.assets.chart.map,map)
assert.equal(frame.assets.chart.settings.seed,world.seed)
assert.equal(site.home,null)
assert.deepEqual(site.world,world)
assert.equal(frame.view.groundSeed,world.seed)
assert.equal(draft.assets.chart.map,draft.district.map,'in-flight assets must retain the old map')
assert.notEqual(frame.assets.chart,draft.assets.chart)
const pose=planetCamera(frame.view,frame.sun,frame.clouds,frame.key,source.seed,frame.chartState,w,h)
const scene=siteScene(site,pose,w,h)
assert(scene.privatePin&&scene.relief&&!scene.home)
assert.equal(scene.seed,world.seed)
close(scene.target[0],34);close(scene.target[2],-21)
const api=planetLens(new WebAssembly.Module(readFileSync(process.env.LENS||'dist/lens.wasm')))
const first=loadDistrict(api,site,pose,w,h)
assert.equal(loadDistrict(api,site,pose,w,h,first,true).city,first.city)
assert.deepEqual(map,copy)
engine.prepare(view(a,420,offset(a,180,15)),true)
assert.equal(engine.landingOffset,null,'a far pan must use the actual eye')
for(const pin of pins){
 engine.prepare(view(pin),true)
 await ready(engine)
 const f=engine.film()
 assert.equal(f.district.key,pin.city)
 assert.equal(f.chartState,2)
 assert.equal(f.assets.chart.settings.seed,f.district.world.seed)
}
assert.equal(calls.length,1,'all bundled maps must stay local')
engine.prepare(view(b),true)
await ready(engine)
engine.prepare(view(a),true)
await ready(engine)
calls[1].resolve({...map,...b})
await next()
assert.equal(engine.film().district.home.lat,a.lat,'a late result must not replace a newer preview')
calls[2].reject(Error('offline'))
await next()
engine.prepare(view(a),true)
assert.equal(engine.localCoverage,'Simulated')
assert(!engine.loadingChart)
assert.equal(calls.length,3)
engine.prepare(view(b),true)
await ready(engine)
engine.prepare(view(b,3200),true)
engine.prepare(view(b),true)
await ready(engine)
calls[4].resolve({...map,...b,noMap:true})
await next()
assert.equal(engine.localCoverage,'Elevation','leaving a preview must not strand it on return')
engine.prepare(view(a),true)
await ready(engine)
controller.abort()
const before=draws
calls[5].resolve(map)
await next()
assert.equal(draws,before)

// A rebased ground scene can lift off without resolving its current eye
// as a new address. Building styles also follow the original global grid.
const rebased={...map,ox:192,oz:-192},seed=75312
const lift=await earthScene({...source,...eye,localSite:{map:rebased,seed}},new AbortController().signal,undefined,provider)
lift.prepare(view(eye))
await ready(lift)
const ascent=lift.film()
assert.equal(ascent.district.map,rebased)
assert.deepEqual(ascent.view.centre,chartOffset(a.lat,a.lon,eye.lat,eye.lon))
assert.equal(ascent.view.groundSeed,seed)
assert.equal(ascent.district.world.seed,seed)
const rising=siteScene(ascent.district,pose,w,h)
assert.equal(rising.ox,192);assert.equal(rising.oz,-192)
assert.equal(calls.length,6)
const lot=(p,x,z)=>flightLots([[0,p]],seed,'terrain',b.lon,x,z)[0].filter((_,i)=>i!==1)
const p=map.buildings[0][1]
assert.deepEqual(lot(p,0,0),lot(p.map((v,i)=>v+(i%2?192:-192)),192,-192))
console.log('Pin privacy, preview, local coverage, optical axis, district reuse, stale results, offline fallback and rebased ascent passed.')
