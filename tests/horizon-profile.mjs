import {earthMasks} from '../dist/earth-masks.js'
// An artificial disc in the cloud shadow can be very obvious despite
// occupying few pixels. At nadir measure the mean colour on concentric
// strips. At the old 2450 m radius there is no geological feature, so
// the jump above the surrounding gradient must stay below .012 linear.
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
const width=256,height=256,f=132,h=3.2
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
const n=6,rgb=lens.batch(width,height,0,height,0,n)
function ring(start,end){
 const sum=[0,0,0]
 let count=0
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const r=Math.hypot(x+.5-width/2,y+.5-height/2)*h*1000/f
   if(r<start||r>=end)continue
   const j=(x+width*y)*3
   for(let k=0;k<3;k++)sum[k]+=rgb[j+k]/n
   count++
 }
 return sum.map(c=>c/count)
}
const report=[-3,-1,1,3].map(i=>ring(2450+i*45-30,2450+i*45+30))
const [a,b,c,d]=report
const error=b.map((v,i)=>Math.abs(v-c[i]-.5*((a[i]-v)+(c[i]-d[i]))))
console.log('Concentric bands',report,'residual',error)
assert(Math.max(...error)<.012,'Circular step at survey edge')
