// A 60+ km horizontal ray stays in atmosphere. Its adjacent
// film rows should not differ by >.10 linear due to a catchment edge.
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
const failures=[],n=4
let index=0
async function expose(altitude,pitch){
 const scene={...g,...cameraPatch(g,{lat,lon,altitude,pitch,yaw:27,lens:24},gate),shutter:1/250}
 const view=await resolver(scene,{},film,signal)
 const f=sceneFrame(view.scene,{city:view.city,projection:view.projection,aspect,bounces:3,side:film.side,instant:true})
 camera.upload(f.geometry,f.dynamic)
 camera.set(f.params)
 const rgb=camera.batch(w,h,0,h,0,n)
 const luminance=rgb.reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i%3],0)/(w*h*n)
 if(folder){
   const dst=new Uint8ClampedArray(4*w*h)
   develop(dst,rgb,w,h,n,scene)
   writeFileSync(folder+'/'+String(index++).padStart(3,'0')+'.rgba',dst)
 }
 return {rgb,luminance}
}
for(const altitude of [350,580,1200,3000,3299,3301,3600]){
 const {rgb}=await expose(altitude,-18)
 const levels=[]
 for(let i=16;i<39;i++){
   let sum=0
   for(let j=0;j<w;j++){
     const base=(i*w+j)*3
     sum+=.2126*rgb[base]+.7152*rgb[base+1]+.0722*rgb[base+2]
   }
   levels.push(sum/(w*n))
 }
 const slope=Math.max(...levels.slice(1).map((v,i)=>Math.abs(v-levels[i])))
 console.log(altitude,slope.toFixed(5),levels.map(x=>Math.round(x*100)).join(' '))
 if(!(slope<.10))failures.push([altitude,slope])
}
assert.deepEqual(failures,[])
