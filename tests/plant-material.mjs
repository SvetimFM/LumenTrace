// Perturb the material of one anatomical part while keeping the
// addressed world, time, pose, geometry and film noise identical.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {waterfrontView} from './seattle.mjs'
import {plantSample,samples} from './plant-fixture.mjs'
const atlas=read('dist/type.bin')
const world=waterfrontView({focus:.37,lens:100})
const w=48,h=27,n=2,errors=[]
const diff=(a,b)=>a.reduce((v,x,i)=>v+Math.abs(x-b[i]),0)/(a.length*n)
for(const file of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(read('dist/'+file+'.wasm')))
 for(const name of Object.keys(samples))for(const time of [0,.13]){
   const {scene,city}=plantSample(lens,atlas,world,name,time)
   const {params,geometry,dynamic}=sceneFrame(scene,{city,aspect:w/h,instant:true,bounces:4})
   const site=scene.inspect.site
   const mesh=geometry.detail.slice()
   const render=()=>{
     lens.upload({...geometry,detail:mesh},dynamic,atlas)
     lens.set(params)
     return lens.batch(w,h,0,h,0,n).slice()
   }
   const a=render()
   params.fill(0,1280,1324)
   const free=render()
   const [, ,group,part]=samples[name]
   const first=mesh[2] // Address table follows all acceleration data.
   const k=first+mesh[first+group+2]+4*(part-1)
   const found=mesh[1]>first&&mesh[k]===site.seed
   if(found)mesh[k]+=1097
   const changed=render()
   const drift=diff(a,free),effect=diff(free,changed)
   console.log(file,name,time,{found,drift,effect})
   if(!(found&&effect>1.e-7&&drift<.0025))errors.push({name,time,drift,effect})
 }
}
assert.deepEqual(errors,[])
