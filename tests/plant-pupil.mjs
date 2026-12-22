// A secondary bed still has its own entrance pupil. Inserting an
// unrelated instance ahead of it must not move a wing UV or rest site.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {addressHit,resolveSupport} from '../dist/surface-site.js'
import {engine} from '../dist/world.js'
const {g,city,patch}=waterfrontView()
const w=640,h=360
const others=city.habitat.patches.filter(p=>p.id!==patch.id).slice(0,3)
const gates=[[254,174],[248,188],[204,174],[304,218],[200,120],[368,216]]
let total=0,wings=0,drift=0,peak=0,example
const at=(lens,available)=>{
  const f=sceneFrame(g,{city,quick:true,aspect:w/h,available})
  lens.upload(f.geometry,f.dynamic)
  lens.set(f.params)
  return gates.map(([x,y])=>{
    const hit=lens.pick(x,y,w,h,true)
    if(!hit.patch||hit.patch.id!==patch.id)return
    const site=addressHit(g,hit)
    return {id:site.id,wing:site.wing,point:resolveSupport(g,site)}
  })
}
for(const name of ['lens','lens-scalar']){
  const lens=engine(new WebAssembly.Module(readFileSync('dist/'+name+'.wasm')))
  const base=at(lens,[patch])
  for(const rows of [[patch,...others],...others.map(p=>[p,patch]),[...others,patch]]){
    const visits=at(lens,rows)
    for(const [i,old] of base.entries()){
      if(!old)continue
      const next=visits[i]
      total++
      wings+=+!!old.wing
      if(next)peak=Math.max(peak,Math.hypot(...next.point.map((x,j)=>x-old.point[j])))
      if(next?.id!==old.id){drift++;example??=[old.id,next?.id]}
    }
  }
}
console.log({total,wings,drift,peak,example})
assert(total>=20&&wings>=10)
assert.equal(drift,0,'A neighbouring pupil replaced a rest site')
assert(peak<=1e-9,'Sub-nanometre support moved')
