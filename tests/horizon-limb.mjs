// A 60+ km horizontal ray stays in atmosphere. Around the horizon the picture
// changes evenly from row to row: no edge where a catchment, the district or the
// layer of clouds ends, with the procedural sky and with the measured one. From
// 3 km the air has the same light above the horizon as below it.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {engine,develop} from '../dist/world.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {places} from '../dist/streets.js'
import {pins} from '../dist/earth-navigation.js'
import {coverage} from '../dist/coverage.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {chartCanvas} from './node-room.mjs'
import {mountSurvey} from './survey-fixture.mjs'

globalThis.document={}
chartCanvas()
const folder=process.env.SKY
if(folder)mkdirSync(folder,{recursive:true})
const w=320,h=9*w/16,gate={width:w,height:h},aspect=w/h
const {g,city}=waterfrontView()
const {lat,lon}=pins.find(p=>p.city==='seattle')
const signal=AbortSignal.timeout(300000)
const film={side:1440,ground:{city,map:places.get(g.key)}}
const camera=engine(new WebAssembly.Module(readFileSync('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const resolver=coverage(gate)
// The horizon and four degrees around it.
const failures=[],n=4,first=16,rows=23
let index=0
async function expose(altitude,pitch){
 const scene={...g,...cameraPatch(g,{lat,lon,altitude,pitch,yaw:27,lens:24},gate),shutter:1/250}
 const view=await resolver(scene,{},film,signal)
 const f=sceneFrame(view.scene,{city:view.city,projection:view.projection,aspect,bounces:3,side:film.side,instant:true})
 camera.upload(f.geometry,f.dynamic)
 camera.set(f.params)
 const rgb=folder?camera.batch(w,h,0,h,0,n).subarray(3*w*first):camera.batch(w,h,first,rows,0,n)
 if(folder){
   const dst=new Uint8ClampedArray(4*w*h)
   develop(dst,new Float32Array(rgb.buffer,rgb.byteOffset-12*w*first,3*w*h),w,h,n,scene)
   writeFileSync(folder+'/'+String(index++).padStart(3,'0')+'.rgba',dst)
 }
 return rgb
}
for(const sky of ['procedural','measured']){
 if(sky==='measured')await mountSurvey()
 for(const altitude of [350,580,1200,3000,3299,3301,3600]){
   const rgb=await expose(altitude,-18)
   const levels=Array.from({length:rows},(_,i)=>{
     let sum=0
     for(let j=0;j<w;j++){
       const base=(i*w+j)*3
       sum+=.2126*rgb[base]+.7152*rgb[base+1]+.0722*rgb[base+2]
     }
     return sum/(w*n)
   })
   // Rows are a quarter of a degree apart.
   const step=Math.max(...levels.slice(1).map((v,i)=>Math.abs(Math.log(v/levels[i]))))
   console.log(sky,altitude,step.toFixed(3),levels.map(x=>Math.round(x*100)).join(' '))
   if(!(step<.32))failures.push([sky,altitude,step])
 }
}
assert.deepEqual(failures,[])
