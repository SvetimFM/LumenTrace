import {earthMasks} from '../dist/earth-masks.js'
// Follow the edge of the available survey over Elliott Bay. The district's
// air must extend across the survey and its cached parent surface.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {universe,pier} from '../dist/continuum.js'
import {orbitView,sunlightVector,clouds} from '../dist/earth-render.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {locationFrame} from '../dist/roam.js'
import {geographic} from '../dist/geographic.js'
import {engine,develop} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {chartCanvas} from './node-room.mjs'
globalThis.document={}
chartCanvas()
const width=256,height=160,f=176,h=1.6
const source={...universe(8322,{hour:17.25,rain:.13,weather:.22}),...pier,progress:orbitProgress(h*1000)}
const view=orbitView(source,width,height)
view.camera=[width/2,height/2,f,h];view.centre=[0,0];view.yaw=0
const map=JSON.parse(readFileSync('dist/locations/seattle.json'))
const world=locationFrame(source,'seattle',map.lat,map.lon)
view.groundSeed=world.seed
const district={key:'seattle',map,world}
const atlas=earthMasks()
const assets={atlas,chart:{map,settings:{...world,lat:map.lat,lon:map.lon,rootSeed:8322}}}
const {scene,city,projection}=geographic(source,{}).resolve({view,district,chartState:2,
 assets,key:35,sun:sunlightVector(source),clouds:clouds(source)})
const {geometry,dynamic,params}=sceneFrame(scene,{city,projection,aspect:width/height,bounces:4})
const lens=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
lens.upload(geometry,dynamic);lens.set(params)
const n=3,rgb=lens.batch(width,height,0,height,0,n)
function strip(m){
 let y=0,count=0
 for(let row=height/2-18;row<height/2+18;row++)for(let i=-3;i<=3;i++){
   const x=Math.round(width/2-m*f/(1000*h))+i
   y+=rgb[3*(row*width+x)+1];count++
 }
 return y/(n*count)
}
const profile=[300,355,400,450,500,555,600,650].map(strip)
console.log('Bay green scene linear',profile.map(x=>x.toFixed(4)))
if(process.env.REGION){
 const display=new Uint8ClampedArray(width*height*4)
 develop(display,rgb,width,height,n,scene)
 writeFileSync(process.env.REGION,display)
}
const jump=Math.abs(strip(355)-strip(555))
assert(jump<.085,'An edge of the district is visible in open water '+jump)
