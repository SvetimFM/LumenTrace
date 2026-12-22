// Same world, same aperture, same instant, two choices of resident data.
// Loading the parent map may not change the local camera or its samples.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {engine,develop} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {coverage} from '../dist/coverage.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {waterfrontView} from './seattle.mjs'
import {places} from '../dist/streets.js'
import {chartCanvas} from './node-room.mjs'
import {pins} from '../dist/earth-navigation.js'

globalThis.document={}
chartCanvas()
const {g,city}=waterfrontView(),output=process.env.COLUMN
const signal=AbortSignal.timeout(90000),gate={width:192,height:108}
const {lat,lon}=pins.find(p=>p.city==='seattle')
const film={side:1440,ground:{city,map:places.get('seattle')}}
const solver=coverage(gate)
const lens=engine(new WebAssembly.Module(readFileSync('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const n=4,{width:w,height:h}=gate
function render(input,city,projection,label){
 const f=sceneFrame(input,{city,projection,side:film.side,samples:n,aspect:w/h,bounces:5})
 lens.upload(f.geometry,f.dynamic)
 lens.set(f.params)
 const v=lens.batch(w,h,0,h,0,n).map(x=>x/n)
 if(output){
   const bytes=new Uint8ClampedArray(w*h*4)
   develop(bytes,v,w,h,1,input)
   writeFileSync(output+'/'+label+'.rgba',bytes)
 }
 return {v,p:f.params}
}
let errors=[]
for(const [heading,pitch] of [[-60,-90],[0,-90],[145,-90],[-144,-22],[23,5]]){
 const local={...g,...cameraPatch(g,{lat,lon,altitude:350,yaw:heading,pitch},gate)}
 const view=await solver(local,{},film,signal)
 const label=heading+'_'+pitch
 const a=render(view.scene,view.city,view.projection,'parent'+label)
 const b=render(local,view.city,null,'district'+label)
 const rgb=a.v.map((x,i)=>Math.abs(x-b.v[i]))
 const error=rgb.reduce((q,x)=>q+x,0)/rgb.length
 const bias=a.v.reduce((q,x,i)=>q+x-b.v[i],0)/rgb.length
 if(process.env.DIFF)console.log('Packet changes',Array.from(a.p.slice(0,64)).flatMap((x,i)=>x!==b.p[i]?[[i,x,b.p[i]]]:[]))
 console.log(label,'scene-linear MAE',error,'bias',bias)
 if(error>2e-5)errors.push([label,error])
}
assert.deepEqual(errors,[],'geographic coverage changed local transport')
