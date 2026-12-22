// The shared packet must reproduce every posed vertex and ellipsoid
// from the full refit, including a stem moved within a single tick.
// Neither changing the byte ceiling nor moving time may mutate an old job.
import assert from 'node:assert/strict'
import {waterfrontView} from './seattle.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {setBedBudget,bedBudget,cachedPlantBytes} from '../dist/instances.js'
import {plantedScene} from '../dist/light-field.js'
import {buildSubject} from '../dist/subjects.js'
import {compactPlants} from '../dist/plant-packet.js'

const {g,city,patch}=waterfrontView()
const [x,y,z]=patch.anchor,a=patch.heading
const d=24
const scene={...g,lens:28,focus:d,alt:.52,rain:0,weather:0,wind:1.74,people:0,traffic:0,wildlife:1,
   target:[x-d*Math.sin(a),y,z-d*Math.cos(a)],yaw:a,pitch:0}
const render=s=>sceneFrame(s,{city,aspect:16/9,side:768,quick:true,instant:true})
const median=t=>t.slice().sort((a,b)=>a-b)[t.length>>1]
let words=0,stored,previous,first
const failures=[]
try{
 for(const mb of [5,24,12]){
   setBedBudget(mb)
   for(const time of [0,.041,2.684,.041]){
     const s={...scene,time},frame=render(s),p=frame.geometry
     assert(p.ids.length>=2)
     assert.equal(p.primitives,p.ids.length*(18302+3*6*40))
     assert(p.bytes<=bedBudget())
     if(!first)first=p.patches[1]
     const edit=plantedScene(s,first)
     edit.blooms.points[0]+=.011
     edit.blooms.points[1]-=.002
     const changed={...s,plantings:{[edit.seed]:edit}}
     const revised=render(changed).geometry
     for(const [input,actual] of [[s,p],[changed,revised]]){
       const meshes=actual.patches.map(bed=>({mesh:buildSubject(plantedScene(input,bed))}))
       const packed=compactPlants(meshes,actual.distant)
       for(const k of ['vertices','detail']){
         const got=actual[k],want=packed[k]
         if(got.length!==want.length)failures.push([k,mb,time,got.length,want.length])
         else if(!got.every((v,i)=>v===want[i]))failures.push([k,mb,time,got.findIndex((v,i)=>v!==want[i])])
         words+=want.length
       }
     }
     assert(!revised.vertices.every((v,i)=>v===p.vertices[i]))
     if(!stored){
       previous=p
       stored=[p.detail.slice(),p.vertices.slice()]
     }
     assert(stored[0].every((v,i)=>v===previous.detail[i]))
     assert(stored[1].every((v,i)=>v===previous.vertices[i]))
     assert(cachedPlantBytes()<=bedBudget())
   }
 }
 console.log({words,mismatches:failures.length,first:failures.slice(0,3)})
 assert(!failures.length,'Packet changed with resolution or budget')
}finally{setBedBudget(12)}
if(process.env.PLANT_TIMING){
 for(const value of ['moving','frozen']){
   const elapsed=[]
   for(let i=0;i<83;i++){
     const t=performance.now()
     const p=render({...scene,time:value==='moving'?i/60:0}).geometry
     if(i>2)elapsed.push(performance.now()-t)
     if(i===0)console.log('Plantings',p.ids.length,p.bytes,'bytes')
   }
   elapsed.sort((a,b)=>a-b)
   console.log(value,'median / p95 / p99 ms',...[median(elapsed),elapsed[75],elapsed[79]].map(x=>+x.toFixed(3)))
 }
}
