// The launch ray belongs to the film. Installing or reordering a
// neighbouring flower must not move a facade by one rest-space cell.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {addressHit} from '../dist/surface-site.js'
import {engine} from '../dist/world.js'

const {g,city,patch}=waterfrontView({lens:50,focus:.7,time:1.323})
const w=320,h=180
const patches=[patch,...city.habitat.patches.filter(p=>p.id!==patch.id).slice(0,2)]
const cameras=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(readFileSync('dist/'+name+'.wasm'))))
let tested=0,drift=0,first,peak=0
for(const optic of [0,1]){
  const s={...g,optic,yaw:g.yaw+.173,pitch:-.059}
  const gates=Array.from({length:24*14},(_,i)=>[7.5+i%24*13,2.5+Math.floor(i/24)*13])
  const read=(c,available)=>{
    const {params,geometry,dynamic}=sceneFrame(s,{city,aspect:w/h,quick:true,available,side:320})
    c.upload(geometry,dynamic)
    c.set(params)
    return gates.map(([x,y])=>{
      const hit=c.pick(x,y,w,h,true)
      if(hit.patch||hit[0]===-2||hit[5]!==1)return
      const site=addressHit(s,hit)
      return {id:site.id,entity:site.entity,point:hit.slice(2,5)}
    })
  }
  const base=read(cameras[0],[])
  for(const c of cameras)for(const beds of [[patch],patches,patches.toReversed()]){
    const visits=read(c,beds)
    for(const [i,visit] of visits.entries()){
      if(!visit||!base[i]||visit.entity!==base[i].entity)continue
      tested++
      const delta=Math.hypot(...visit.point.map((x,j)=>x-base[i].point[j]))
      peak=Math.max(peak,delta)
      if(base[i].id!==visit.id){
        first??=[optic,gates[i],base[i].id,visit.id]
        drift++
      }
    }
  }
}
console.log({tested,drift,first,peak})
assert(tested>=120)
assert.equal(drift,0,'A refinement origin moved the primary ray on a static facade')
assert.equal(peak,0)
