import {readFileSync} from 'node:fs'
import {composeWaterfront} from './waterfront-fixture.mjs'
import {wingHit} from '../dist/continuum.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
export function waterfrontView(options){
 return composeWaterfront(JSON.parse(readFileSync('dist/locations/seattle.json')),options)
}
export async function sitePick(s,city,w,h,x,y){
 const frame=sceneFrame(s,{city,side:w,aspect:w/h})
 const e=engine(await WebAssembly.compile(readFileSync('dist/lens.wasm')))
 e.upload(frame.geometry,frame.dynamic);e.set(frame.params)
 function hitAt(x,y){
   const hit=e.pick(x,y,w,h)
   hit.patch=frame.geometry?.patches?.[e.pixels[12]]
   if(wingHit(hit[10],hit[11]))return hit
 }
 if(x!=null)return hitAt(x,y)
 for(let y=10;y<h;y+=4)for(let x=10;x<w*.4;x+=4){
   const hit=hitAt(x,y)
   if(hit)return {hit,x,y,w,h}
 }
}
