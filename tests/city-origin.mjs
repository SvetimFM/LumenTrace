// An original city link and a descent through the survey must agree
// on public street identities. Preserve the six v26 starting seeds.
import {strict as assert} from 'node:assert'
import {readFileSync as read} from 'node:fs'
import {spots} from '../dist/mapdata.js'
import {street,attach,buildCity,geometryID,detailView} from '../dist/streets.js'
import {locationFrame} from '../dist/roam.js'
import {here,bindWorld,universe,descend,sameLocation,decodeWorld,encodeWorld,parentFrame,cell} from '../dist/continuum.js'
import {baseScene} from '../dist/orbit-site.js'
import {sceneFrame} from '../dist/scene-frame.js'
const old={tokyo:447992,seattle:57892,nyc:15748,paris:212198,london:218210,venice:218949}
const failures=[]
for(const [name,key,lat,lon,hour] of spots){
 const map=attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const direct=street(key,name,'2026-06-17',hour)
 assert.equal(direct.seed,old[key])
 for(const root of [direct.seed,8322]){
   const ground=structuredClone(direct)
   const address=locationFrame(universe(root,direct),key,lat,lon)
   if(root!==direct.seed)bindWorld(ground,address)
   const orbit=baseScene({key,map,world:address},[],true)
   assert.deepEqual(decodeWorld(encodeWorld(address)),address)
   assert.deepEqual(parentFrame(descend(address,'slide',6,cell([.13,1.2,-5]))),address)
   Object.assign(orbit,{target:ground.target,yaw:ground.yaw,pitch:ground.pitch,lens:ground.lens,stop:ground.stop,focus:ground.focus})
   const mismatch=(condition,kind)=>{if(!condition)failures.push([key,root,kind])}
   mismatch(sameLocation(here(ground),here(orbit)),'path')
   mismatch(geometryID(ground)===geometryID(orbit),'geometry')
   mismatch(ground.seed===orbit.seed,'seed')
   const view=detailView(ground,960)
   const packet=s=>{
     const city=buildCity(s,view)
     const {geometry,dynamic}=sceneFrame(s,{aspect:16/9,city,side:960,instant:true})
     return {inst:city.instances,geometry:geometry.source??geometry,atlas:geometry.planet?.atlas,dynamic}
   }
   const a=packet(ground),b=packet(orbit),legacy=packet({...ground,continuum:null})
   for(const k of ['inst','geometry','dynamic','atlas']){
     const bytes=v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength)
     mismatch(bytes(a[k]).equals(bytes(b[k])),k)
     mismatch(bytes(a[k]).equals(bytes(legacy[k])),'legacy '+k)
   }
   console.log(key,root,ground.seed,orbit.seed,a.inst.length,b.inst.length)
 }
}
assert.deepEqual(failures,[])
