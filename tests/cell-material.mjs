// A picked texture must already be there, even on a subpart of a
// bending chain. Compare the tracked packet with the free camera, then
// change just the corresponding moving material in the sorted tree.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {cellSample,samples} from './cell-fixture.mjs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {worldState,stateAt} from '../dist/observation.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {addressHit} from '../dist/surface-site.js'
import {checkActors} from './actor-fixture.mjs'
import {idealLens} from './ideal-fixture.mjs'
const lens=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const atlas=read('dist/type.bin')
const errors=[],w=80,h=45,n=2
const mae=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/(n*a.length)
for(const label of Object.keys(samples)){
 const {scene,home,city,hit}=cellSample(lens,atlas,label)
 const site=scene.inspect.site
 if(!hit.cell||!site.cell)errors.push(label+' has no moving primitive address')
 const fast=cellSample(lens,atlas,label,.00052,true)
 if(fast.scene.inspect.site.id!==site.id)errors.push(label+' changed on refit')
 // The authoritative local intersection should survive even if a large
 // coarse translation rounded the global hit to several millimetres.
 const moved=Object.assign([...hit],{actorRest:hit.actorRest,cell:hit.cell})
 moved[2]+=.04;moved[3]-=.12
 if(addressHit(home,moved).id!==site.id)errors.push(label+' identified by nearest geometry')
 const reopened=restoreLink(home,new URL(linkTo(scene,'https://example.org/')).hash)
 if(reopened.inspect?.site.id!==site.id)errors.push(label+' link')
 const world=worldState(scene)
 for(const t of [0,.57]){
   const s=stateAt(world,t)
   const {geometry,dynamic,params}=sceneFrame(s,{city,aspect:w/h,bounces:5,instant:true})
   checkActors(dynamic)
   idealLens(params)
   const material=dynamic.slice()
   const frame=()=>{
     lens.upload(geometry,material,atlas)
     lens.set(params)
     return lens.batch(w,h,0,h,0,n).slice()
   }
   const locked=frame()
   params.fill(0,1280,1324)
   const free=frame()
   let touched=0
   for(let i=4+8*material[0];i<material[1];i+=4){
     if(Math.abs(material[i+3])===site.seed){
       material[i+3]+=Math.sign(material[i+3])*319
       touched++
     }
   }
   const changed=frame(),drift=mae(locked,free),effect=mae(free,changed)
   console.log(label,t,site.cell?.part,{touched,drift,effect})
   if(!(touched===1&&effect>1e-7&&drift<.002))errors.push([label,t,drift,effect])
 }
}
assert.deepEqual(errors,[])
