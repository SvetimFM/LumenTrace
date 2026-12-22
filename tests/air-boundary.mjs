// Compare both resident representations at the same ray, on either
// side of the survey cutoff. No sky reflection when looking straight up.
import assert from 'node:assert/strict'
import {engine} from '../dist/world.js'
import {readFileSync} from 'node:fs'
import {coverage} from '../dist/coverage.js'
import {waterfrontView} from './seattle.mjs'
import {chartCanvas} from './node-room.mjs'
import {places,buildCity,detailView} from '../dist/streets.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {sceneFrame} from '../dist/scene-frame.js'
globalThis.document={}
chartCanvas()
const {g,city}=waterfrontView()
const width=96,height=54,gate={width,height}
const lens=engine(new WebAssembly.Module(readFileSync('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const solver=coverage(gate),film={side:1440,ground:{city,map:places.get(g.key)}}
const signal=AbortSignal.timeout(120000)
const n=8
function render(s,city,projection){
 const f=sceneFrame(s,{city,projection,aspect:16/9,bounces:5,side:1440})
 lens.upload(f.geometry,f.dynamic);lens.set(f.params)
 const rgb=lens.batch(width,height,0,height,0,n).map(q=>q/n)
 return {rgb,hit:lens.pick(48,27,width,height)}
}
const failures=[]
for(const pitch of [-90,-27,-1,24,90]){
 for(const altitude of [350,4000,18000]){
   const s={...g,...cameraPatch(g,{altitude,pitch,yaw:54.25},gate)}
   const lower={...s,target:s.target.map((v,i)=>i===1?v-1e-7:v)}
   const view=await solver(s,{},film,signal),other=await solver(lower,{},film,signal)
   const a=render(view.scene,view.city,view.projection)
   // Give the ground visit its independently built final hierarchy.
   const ground=altitude===350?buildCity(lower,detailView(lower,film.side),film.ground.map):other.city
   const b=render(other.scene,ground,other.projection)
   const err=a.rgb.reduce((q,v,i)=>q+Math.abs(v-b.rgb[i]),0)/a.rgb.length
   const bias=a.rgb.reduce((q,v,i)=>q+v-b.rgb[i],0)/a.rgb.length
   const report=[pitch,altitude,a.hit[0],b.hit[0],err.toFixed(7),bias.toFixed(7)]
   console.log(...report)
   if(err>2e-5||a.hit[0]!==b.hit[0]||pitch>0&&a.hit[0]!==-2)failures.push(report)
 }
}
assert.deepEqual(failures,[])
