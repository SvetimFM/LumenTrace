import {legacySlide} from './slide-fixture.mjs'
// Cross-frame regression tests for the camera that actually renders a
// district during descent, the resulting street rays and microscope picks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {districtEye,lensCentre,macroPose,toDistrict,toGarden,changeBed,bloomCentre,worldPoint,localPoint} from '../dist/spatial.js'
import {orbitView,pins,sunlightVector,chartOffset} from '../dist/earth-navigation.js'
import {flightPose,transition,ceiling} from '../dist/earth-flight.js'
import {planetCamera} from '../dist/earth-film.js'
import {siteScene} from '../dist/orbit-site.js'
import {universe,surfaceAddress,bindWorld,wingHit,wingId} from '../dist/continuum.js'
import {locationFrame,groundPoint,habitatFrame,macroSite} from '../dist/roam.js'
import {shifted} from '../dist/relief.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {filmScale,generate} from '../dist/world.js'
import {pointRay} from '../dist/stage.js'
import {wingProjection} from '../dist/wing.js'
const near=(x,y,tol=1e-8)=>assert(Math.abs(x-y)<tol,x+' disagrees with '+y)
const match=(a,b,e)=>a.forEach((x,i)=>near(x,b[i],e))

// Include international date-line wraps, both poles of the map and a
// disjoint pair of 192 m rebases. Do not lose a sub-mm offset.
for(const lat of [-84,-45,0,47.6097,84])for(const lon of [-179.9999,179.9999,-122.3406]){
 const x=192.123456,z=-384.234567
 match(chartOffset(lat,lon,...shifted(lat,lon,x,z)).map(q=>q*1000),[x,z],4e-8)
}
let poses=0
for(const pin of pins){
 const map=JSON.parse(readFileSync(new URL('../dist/locations/'+pin.city+'.json',import.meta.url)))
 const world=locationFrame(universe(),pin.city)
 const site={key:pin.city,map,world}
 for(const yaw of [-2.14,0,.26,Math.PI/2])for(const [w,h] of [[1140,780],[390,844]]){
   const view=orbitView({...pin,progress:transition,yaw},w,h)
   const packet=planetCamera(view,sunlightVector({...world,...pin}),{phase:0,amount:.3},12,world.root,2,w,h)
   const orbital=siteScene(site,packet,w,h)
   const eye=districtEye(view.centre,view.camera[3])
   const ground={...orbital,lens:28,pitch:.05,focus:12,optic:0}
   flightPose(ground,ceiling,view.yaw,view.camera[2]/filmScale({lens:1},w,h),{...ground})
   match(orbital.target,eye)
   match(ground.target,eye)
   near(orbital.yaw,view.yaw)
   const copy=restoreLink({...ground,pitch:0,lens:23},new URL(linkTo(ground,'https://example.net/')).hash)
   near(copy.pitch,ground.pitch,1e-6)
   near(copy.lens,ground.lens,1e-6)
   for(const [x,y] of [[w/2,h/2],[w*.2,h*.74],[w*.83,h*.33]]){
     const [u,v]=[(x-w/2)/view.camera[2],(h/2-y)/view.camera[2]]
     const east=u*Math.cos(yaw)+v*Math.sin(yaw),north=v*Math.cos(yaw)-u*Math.sin(yaw)
     for(const lens of [orbital,ground])match(pointRay(lens,w,h,x,y),[east,-1,north])
   }
   poses++
 }
 const patch={id:17,anchor:[-160.125,1,-214.875],heading:.25}
 const s={key:pin.city,continuum:world,lat:map.lat,lon:map.lon,target:patch.anchor}
 const shiftedTile={...s,originCity:s.key,key:'pin-test',ox:-192,oz:-192}
 shiftedTile.target=localPoint(shiftedTile,s.target)
 assert.deepEqual(groundPoint(s),groundPoint(shiftedTile))
 assert.deepEqual(groundPoint(s),groundPoint(shiftedTile,patch))
 const siteAt=macroSite(habitatFrame(s,patch))
 assert.deepEqual(groundPoint(s),{lat:siteAt.lat,lon:siteAt.lon})
 assert.deepEqual(worldPoint(shiftedTile,shiftedTile.target),patch.anchor)
}

// Sampling a neighbouring bloom must address the same material from both
// lenses. UV coordinates are intrinsic to the mesh and survive a rebase.
const ground={continuum:locationFrame(universe(),'seattle')}
const from={id:1,anchor:[-160,1,-214],heading:-.8}
const to={id:2,anchor:[-159.375,1,-213.5],heading:-.8}
const w=habitatFrame(ground,to),scene=bindWorld(generate(7,w.seed),w)
scene.surround={ground,patch:to}
for(const [ox,oz] of [[0,0],[-192,-192]]){
 for(const d of [.35,.57,5.75])for(const yaw of [-3,.3,1,2.6]){
   const s={ox,oz,yaw,distance:0,pitch:.3}
   const toward=[Math.sin(yaw)*Math.cos(s.pitch),-Math.sin(s.pitch),Math.cos(yaw)*Math.cos(s.pitch)]
   s.target=localPoint(s,to.anchor.map((v,i)=>v-d*toward[i]))
   const pose=macroPose(s,to)
   near(pose.distance,Math.min(d,.57))
   const eye=toDistrict(lensCentre(pose),to)
   match(eye,to.anchor.map((v,i)=>v-pose.distance*toward[i]))
 }
}
const sample=[.01328,.0129,-.0057]
match(toDistrict(bloomCentre,from),from.anchor)
const neighbour=toGarden(toDistrict(sample,to),from)
const hit=new Float32Array([-4,1,...neighbour,32,0,1,0,0,0,0])
const lifted=changeBed(hit,from,to)
match(lifted.slice(2,5),sample,1e-7)
const direct=hit.slice();direct.set(sample,2)
assert.deepEqual(surfaceAddress(scene,lifted,7),surfaceAddress(scene,direct,7))
for(const strip of [2,3,4,5]){
 hit[5]=38;hit[10]=.642;hit[11]=.174-strip
 const cross=changeBed(hit,from,to),uv=wingHit(hit[10],hit[11])
 const wing=legacySlide(scene,cross)
 wing.continuum=surfaceAddress(scene,cross,wing.mode)
 assert.equal(wingId(wing.continuum),uv.id)
 for(const [width,height] of [[390,844],[1140,780]]){
   const [,,,x,y]=wingProjection(wing,width,height)
   match([x,y],[uv.x*1000,uv.y*1000])
 }
}
console.log(poses,'matched orbital and district poses, Mercator round trips, tile origins, neighbouring petals and four wing charts passed.')
