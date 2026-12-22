// A narrow field at high altitude still resolves the same pole light.
// The selected object must not disappear at the old residency boundary.
// Compare the centre ray with the closed-form projection of a sphere.
// A ray already under the high cloud deck must not contain a fractional
// contribution from the atlas underneath an opaque emitter.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {object,filmScale,engine} from '../dist/world.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {places} from '../dist/streets.js'
import {pins} from '../dist/earth-navigation.js'
import {coverage} from '../dist/coverage.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {chartCanvas} from './node-room.mjs'

globalThis.document={}
chartCanvas()
const w=96,h=54,gate={width:w,height:h},aspect=w/h
const {g,city}=waterfrontView()
const {lat,lon}=pins.find(p=>p.city==='seattle')
const pose=altitude=>({...g,...cameraPatch(g,{lat,lon,altitude,pitch:-90,yaw:0,lens:2400},gate),
 weather:0,wind:0,rain:0,shutter:1/250})
const signal=AbortSignal.timeout(240000)
const film={side:1440,ground:{city,map:places.get(g.key)}}
const lens=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const [x,,z]=pose(350).target
const roof=180,radius=9,dx=8,dz=-2
const lamp={...object(x+dx,roof,z+dz,radius,0,'Chrome'),material:'Light',energy:8,gel:5,entity:109}
const resolver=[coverage(gate),coverage(gate)]
const failures=[]
let previous
for(const altitude of [2200,3299,3300,3301,3599,3600,3780,3970,3999,4000,4001,4600,7500,16000,54001]){
 const levels=[]
 for(let lit=0;lit<=1;lit++){
   const scene=pose(altitude)
   scene.objects=[{...lamp,energy:lit?lamp.energy:0}]
   const view=await resolver[lit](scene,{},film,signal)
   const f=sceneFrame(view.scene,{city:view.city,projection:view.projection,aspect,bounces:3,side:film.side,instant:true})
   const focus=filmScale(scene,w,h)/(altitude-roof),u=w/2+dx*focus,v=h/2-dz*focus
   lens.upload(f.geometry,f.dynamic)
   lens.set(f.params)
   const pick=lens.pick(u,v,w,h,true)
   const expected=(altitude-roof)*(1-radius/Math.hypot(altitude-roof,dx,dz))
   if(pick[0]!==0||Math.abs(pick[1]-expected)>.00002*expected+.02)
     failures.push([altitude,'hit',pick[0],pick[1],expected])
   const j=Math.floor(v),n=8
   const rgb=lens.batch(w,h,j,1,0,n)
   levels.push(rgb[3*Math.floor(u)]/n)
 }
 const value=levels[1]-levels[0]
 console.log(altitude,levels.map(x=>x.toFixed(5)),value)
 if(!(value>1e-5))failures.push([altitude,'lost emitter',value])
 if(previous&&altitude-previous.altitude<=1&&Math.abs(value-previous.value)>.002+.04*previous.value)
   failures.push([altitude,'exposure',previous.value,value])
 previous={altitude,value}
}
assert.deepEqual(failures,[])
