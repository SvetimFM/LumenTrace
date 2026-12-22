// The ray through the cafe goes through three mesh tiers if residency
// depends on the internal trace size. It must find one botanical site.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {composeWaterfront} from './waterfront-fixture.mjs'
import {cafeView} from '../dist/cafe.js'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {addressHit} from '../dist/surface-site.js'
import {setBedBudget,bedBudget} from '../dist/instances.js'

const {g,city}=composeWaterfront(JSON.parse(read('dist/locations/seattle.json')))
const camera=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const ids=new Set(),depths=[],contacts=[]
try{
 Object.assign(g,cafeView(g,'window'))
 for(const [side,budget,quick] of [[320,5,true],[640,5,false],[1440,12,false],[2100,12,false],[3840,24,false],[4800,24,false],[320,5,true]]){
   setBedBudget(budget)
   const {params,geometry,dynamic}=sceneFrame(g,{city,aspect:16/9,side,quick})
   assert((geometry.bytes||0)<=bedBudget())
   camera.upload(geometry,dynamic);camera.set(params)
   const hit=camera.pick(320,180,640,360)
   hit.patch=geometry.patches?.[camera.pixels[12]]
   const site=addressHit(g,hit)
   console.log('window',side,budget,hit[1],site.id)
   ids.add(site.id);depths.push(hit[1]);contacts.push(site.botany)
 }
 assert.equal(ids.size,1,'Budget changed the surface identity')
 assert(contacts.every(Boolean),'A proxy has no deformable chart')
 assert(Math.max(...depths)-Math.min(...depths)<1e-6)
}finally{setBedBudget(12)}
