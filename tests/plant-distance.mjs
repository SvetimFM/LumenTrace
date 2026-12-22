// Group distant triangles for traversal only. The wide and narrow trees
// must agree exactly, including indirect rays and off-centre surface picks.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {plantedScene} from '../dist/light-field.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {plantInstance} from '../dist/subjects.js'
import {compactPlants} from '../dist/plant-packet.js'
import {engine} from '../dist/world.js'

const lens=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const atlas=read('dist/type.bin'),width=64,height=36
const {g,city,patch}=waterfrontView({time:.41})
const beds=[patch,...city.habitat.patches.filter(p=>p.id!==patch.id)
 .sort((a,b)=>b.anchor[2]-a.anchor[2]).slice(0,2)]
const parts=beds.map(p=>({mesh:plantInstance(plantedScene(g,p))}))
const dense=compactPlants(parts)
const sizes=[]
for(const distance of [80,.65,80]){
 const s={...g,focus:distance,lens:28,target:g.target.slice()}
 s.target[0]+=(g.focus-distance)*Math.sin(g.yaw)
 s.target[2]+=(g.focus-distance)*Math.cos(g.yaw)
 const {geometry,dynamic,params}=sceneFrame(s,{city,quick:true,instant:true,side:1920,
   available:beds,aspect:width/height,bounces:4})
 assert.equal(geometry.ids.length,3)
 assert.deepEqual(geometry.vertices.subarray(0),dense.vertices.subarray(0))
 if(distance>1)assert(geometry.detail.byteLength<.6*dense.detail.byteLength,'distant pose still uploads the macro hierarchy')
 else assert.deepEqual(geometry.detail,dense.detail)
 const render=(detail,offsets)=>{
   const u=params.slice()
   if(offsets)offsets.forEach((x,i)=>u[371+8*i]=x)
   lens.upload({...geometry,detail},dynamic,atlas)
   lens.set(u)
   const pixels=lens.batch(width,height,0,height,0,2).slice()
   const picks=[[13,10],[27,18],[35,21],[44,22]].map(([x,y])=>lens.pick(x,y,width,height))
   return {pixels,picks}
 }
 assert.deepEqual(render(geometry.detail),render(dense.detail,dense.offsets))
 sizes.push(geometry.detail.byteLength)
}
assert.equal(sizes[0],sizes[2])
console.log('Exact film and picks, far / close / returned bound bytes',sizes)
