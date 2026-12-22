// A resident garden changes no samples of a distant clear ray. The
// spherical atlas and cloud volume must be present in the garden and
// window layouts even when the frame consists entirely of sky.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine,generate} from '../dist/world.js'
import {mountWindow} from '../dist/window-frame.js'
import {earthMasks} from '../dist/earth-masks.js'
const {g,city,patch}=waterfrontView()
const camera=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const width=112,height=64,aspect=width/height,n=8
const at={...g,yaw:-1.1,pitch:-1.21,lens:32,stop:32,shutter:1/500,target:[-125,212,-114]}
const pinned={...at,inspect:{ratio:1,site:{patch}}}
const pane=mountWindow({...generate(13,8322),time:0},at,city)
const views=[at,pinned,pane].map(s=>sceneFrame(s,{city,aspect,instant:true,bounces:5}))
assert(views[1].geometry.detail)
assert(!views[0].geometry.detail)
function render(frame){
 camera.upload(frame.geometry,frame.dynamic)
 camera.set(frame.params)
 return camera.batch(width,height,0,height,0,n)
}
const direct=render(views[0]),linked=render(views[1])
const error=direct.reduce((v,x,i)=>v+Math.abs(x-linked[i]),0)/direct.length/n
console.log('Sky through the district and garden',error,views.map(v=>!!v.geometry.planet))
assert(error<2e-5,'Local hierarchy changed the cloud column')
for(const f of views){
 assert.equal(f.geometry.planet?.atlas===earthMasks(),true,'Missing parent mask')
 assert(f.params.every(Number.isFinite))
}
