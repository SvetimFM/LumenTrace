// An authored landscape has its own survey. Its distance from the nearest
// real city must never cause the camera to replace it with that city's map.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {maple} from './grove.mjs'
import {closeRoom,chartCanvas} from './node-room.mjs'
import {coverage} from '../dist/coverage.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {observe} from '../dist/observation.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {places} from '../dist/streets.js'
import {fieldDestination,takeMesh} from '../dist/stream.js'
import {engine} from '../dist/world.js'
import {selection,startDetail,detailZoom} from '../dist/inspection.js'
import {here} from '../dist/continuum.js'

const gate={width:320,height:180}
const replay=JSON.parse(readFileSync('docs/evidence/maple.json'))
const room=await maple({...gate,pick:[.49375,2/3],position:replay[1].arguments,workers:1})
const signal=AbortSignal.timeout(90000)
try{
 chartCanvas()
 const lens=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
 for(const id of ['grove','canyon','estuary','quay']){
   const parent=id==='grove'?room.scene:await fieldDestination(id,10313,'2026-09-22',16)
   const city=id==='grove'?room.city:takeMesh(parent)
   const film={ground:{city,map:places.get(parent.key)},side:960}
   const resolve=coverage(gate)
   const logical=here(parent)
   const images=new Map()
   for(const altitude of [349.99999,350,3950,4000,13500000,350,349.99999]){
     const s=id==='grove'?{...parent,...cameraPatch(parent,{field:altitude*2,pitch:-90,lens:18,frameX:0,frameY:0},gate)}:
       {...parent,target:[parent.target[0],altitude,parent.target[2]],distance:0,pitch:Math.PI/2}
     const value=await resolve(s,{},film,signal)
     const {scene,projection}=value
     const address=observe(scene).frame
     assert.equal(scene.type,s.target[1]>=350?12:6,id+' never left the tangent plane')
     assert.deepEqual(address.address.path,logical.path,'replaced parent')
     if(s.target[1]>=350&&s.target[1]<4000){
       assert.equal(scene.seed,parent.seed)
       assert.equal(scene.orbitProjection.city,parent.key)
       assert.equal(scene.field,parent.field)
     }
     if(s.inspect){
       assert.equal(address.site.id,parent.inspect.site.id)
       assert(Math.abs(address.field/s.inspect.field-1)<1e-9)
     }
     const {geometry,dynamic,params}=sceneFrame(scene,{city:value.city,projection,aspect:16/9,side:960})
     lens.upload(geometry,dynamic);lens.set(params)
     const rgb=lens.batch(64,36,0,36,0,1)
     assert(rgb.every(v=>Number.isFinite(v)&&v>=0))
     if(images.has(altitude))assert.deepEqual(rgb,images.get(altitude))
     images.set(altitude,rgb.slice())
   }
   console.log(id,logical.seed,'same address, restored pixels')
 }
 // The old 550 m clip and z−160 clamp left observers stranded in the air.
 const pose={...room.scene,inspect:undefined,target:[705,350,30],distance:0,pitch:Math.PI/2}
 const hit=selection([-4,350,705,0,30,20,0,1,0,0])
 assert(hit,'arbitrary horizontal cutoff')
 assert(startDetail(pose,hit))
 detailZoom(pose,20)
 assert(pose.target[1]<1,'could not reach material')
}finally{await closeRoom()}
