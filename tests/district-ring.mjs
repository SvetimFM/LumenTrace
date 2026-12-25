// Check the footprint immediately inland and beyond the extent of the
// bundled waterfront. The coastline must continue into the parent chart.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {engine,develop} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {coverage} from '../dist/coverage.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {waterfrontView} from './seattle.mjs'
import {places} from '../dist/streets.js'
import {chartCanvas} from './node-room.mjs'
globalThis.document={}
chartCanvas()
const {g,city}=waterfrontView(),output=process.env.RING
const signal=AbortSignal.timeout(120000),gate={width:384,height:216}
const film={side:1440,ground:{city,map:places.get('seattle')}}
const solver=coverage(gate)
const lens=engine(new WebAssembly.Module(readFileSync('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const n=4,{width:w,height:h}=gate
const reports=[]
for(const altitude of [3180,2050,1630,1320,960,670,380]){
 const pose={hour:17.25,haze:.22,wetness:.13,position:[0,altitude,0],yaw:0,pitch:-90,lens:18,focus:altitude}
 const s={...g,...cameraPatch(g,pose,gate)}
 const {scene,city,projection}=await solver(s,{},film,signal)
 const f=sceneFrame(scene,{city,projection,side:1440,samples:n,aspect:w/h,bounces:5})
 // No low clouds: one over half of the picture would be a jump of its own.
 f.params[1852]=-9
 lens.upload(f.geometry,f.dynamic);lens.set(f.params)
 const v=new Float32Array(w*h*3)
 for(let y=0;y<h;y+=h/2)v.set(lens.batch(w,h,y,h/2,0,n).map(x=>x/n),y*w*3)
 const scale=w/2/altitude
 function patch(start,end){
   const values=[]
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const east=(x-w/2)/scale,north=(h/2-y)/scale
     if(Math.abs(north)<150&&start<=east&&east<end)values.push(v[3*(x+y*w)+1])
   }
   if(!values.length)return null
   const count=values.length,mean=values.reduce((a,b)=>a+b,0)/count
   const rms=Math.sqrt(values.reduce((a,b)=>a+(b-mean)**2,0)/count)
   return [mean,rms].map(q=>+q.toFixed(5))
 }
 const outer=patch(510,810),inner=patch(150,370),water=patch(-810,-510)
 console.log(altitude,inner,outer,water)
 reports.push({altitude,inner,outer,water})
 if(output){
   const bytes=new Uint8ClampedArray(w*h*4)
   develop(bytes,v,w,h,1,scene)
   writeFileSync(output+'/'+altitude+'.rgba',bytes)
 }
}
for(const {altitude,inner,outer,water} of reports){
 if(altitude<900||altitude>2100)continue
 // Over Puget Sound the adjacent blocks continue east. Avoid an annulus
 // of empty, featureless sediment on land, with a visible jump in albedo.
 assert(outer[1]>.20*inner[1],altitude+' missing inland detail')
 assert(Math.abs(outer[0]-inner[0])<.09,altitude+' brightness jump')
 assert(Math.abs(water[0]-outer[0])>.012,altitude+' missing coastline')
}
