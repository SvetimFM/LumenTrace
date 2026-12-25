// Sweep the same complete film through three representations of the
// atmosphere, including the limb. A metre of travel across a boundary
// may not add a 1.2% linear luminance step. Frozen return visits must be
// exactly repeatable after reloading the nearest detail.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {engine,develop} from '../dist/world.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {places} from '../dist/streets.js'
import {resolveDistrict} from '../dist/stream.js'
import {pins} from '../dist/earth-navigation.js'
import {coverage} from '../dist/coverage.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {chartCanvas} from './node-room.mjs'

globalThis.document={}
chartCanvas()
const folder=process.env.SKY
if(folder)mkdirSync(folder,{recursive:true})
const w=folder?320:80,h=9*w/16,gate={width:w,height:h},aspect=w/h
const {g,city}=waterfrontView()
const {lat,lon}=pins.find(p=>p.city==='seattle')
const signal=AbortSignal.timeout(300000)
const film={side:1440,ground:{city,map:places.get(g.key)}}
const camera=engine(new WebAssembly.Module(readFileSync('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const resolver=coverage(gate)
const failures=[],n=folder?4:2
let index=0
async function expose(altitude,pitch){
 const scene={...g,...cameraPatch(g,{lat,lon,altitude,pitch,yaw:27,lens:24},gate),shutter:1/250}
 const view=await resolver(scene,{},film,signal)
 // As in every exposure: the city is the one for this height. What a camera in
 // the street cannot see is not in the city that was built for it.
 const city=await resolveDistrict(view.scene,view.city,signal,film.ground)
 const f=sceneFrame(view.scene,{city,projection:view.projection,aspect,bounces:3,side:film.side,instant:true})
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
if(folder){
 for(const pitch of [-90,-18,20]){
   for(const altitude of [350,580,680,700,980,1200,1800,2499,3000,3299,3301,3600,
    4000,4700,5500,7500,9600,15000,24500,54000]){
    const {luminance}=await expose(altitude,pitch)
    console.log(pitch,altitude,luminance.toFixed(5))
   }
 }
}else{
 for(const pitch of [-90,-27,-1,20,90]){
   for(const h of [350,680,1200,3300,4000,7500]){
     const a=await expose(h-.5,pitch),b=await expose(h+.5,pitch)
     const step=Math.abs(a.luminance-b.luminance)
     console.log(pitch,h,step)
     if(!(step<.012))failures.push([pitch,h,step])
   }
   const before=await expose(4700,pitch)
   await expose(350,pitch)
   const after=await expose(4700,pitch)
   assert.deepEqual(after.rgb,before.rgb,'A revisited atmospheric path changed')
 }
 assert.deepEqual(failures,[])
}
