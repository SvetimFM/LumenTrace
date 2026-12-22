// Sort primary candidates for the moving eye. Keep the ordinary BVH for
// every secondary ray. Identical seed and projection should yield the same
// film as leaving all candidates in construction order.
import {readFileSync} from 'node:fs'
import {engine,formats} from '../../dist/world.js'
import {cameraTree} from '../../dist/streets.js'
import {sceneFrame} from '../../dist/scene-frame.js'
import {meadowSetup,meadowCases} from '../meadow-fixture.mjs'
import assert from 'node:assert/strict'
const w=128,h=72,aspect=w/h
const lens=engine(new WebAssembly.Module(readFileSync(process.argv[2]||'dist/lens.wasm')))
const atlas=readFileSync('dist/type.bin')
const map=JSON.parse(readFileSync('dist/locations/seattle.json'))
let failed=0
for(const key of meadowCases){
 const {scene:s,city}=meadowSetup(map,key)
 for(const t of [5,30,75]){
   const angle=2*Math.PI*t/120,target=s.target.slice()
   target[0]+=.058*Math.sin(angle)
   target[2]+=.044*Math.cos(angle)
   const scene={...s,target,time:s.time+t/30,yaw:s.yaw+.06*Math.cos(angle)}
   const {geometry,dynamic,params:p}=sceneFrame(scene,{city,aspect,side:1920,quick:true,instant:true,bounces:10})
   const world=cameraTree(geometry,scene,formats[0],true,true)
   const [a,b]=[geometry,world].map(g=>{
     lens.upload(g,dynamic,atlas);lens.set(p)
     lens.render(w,h,0,h,0,0)
     return lens.pixels.slice(0,w*h*3)
   })
   const diff=b.map((v,i)=>Math.abs(v-a[i])).sort()
   const mean=diff.reduce((x,y)=>x+y)/diff.length
   if(diff.at(-1)>0)failed++
   console.log(key,t,p[1084],geometry.ids?.length,mean,diff[Math.floor(.99*diff.length)],diff.at(-1))
 }
}
assert.equal(failed,0,'Camera acceleration changed the film')
