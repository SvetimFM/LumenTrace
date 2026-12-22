// A single physical exposure resolves eight independently seeded gardens.
// Exercise every child by ray picking and replay the packet after rebasing.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import {street,tree,attach} from '../dist/streets.js'
import {setBedBudget,bedBudget} from '../dist/instances.js'
import {frameFor} from '../dist/light-field.js'
import {engine,filmScale} from '../dist/world.js'
import {points} from '../dist/sampling.js'
import {bindWorld,universe,descend,pier} from '../dist/continuum.js'
import {findHabitat} from '../dist/seasons.js'

attach('field-test',{lat:pier.lat,lon:pier.lon,roads:[],buildings:[],water:[]})
const base=bindWorld(street('field-test','Test district','2026-06-14',12),descend(universe(7373),'world','instances'))
const e=engine(new WebAssembly.Module(read('dist/lens.wasm'))),font=read('dist/type.bin')
const patches=Array.from({length:8},(_,i)=>({id:i+171,anchor:[(i-3.5)*.625,1,5],heading:0}))
const city={key:base.key,static:tree([]),habitat:{patches}},actors=tree([])
function shot(mb,ox=0){
 setBedBudget(mb)
 const s={...base,target:[-ox,1,0],yaw:0,pitch:0,lens:34,optic:0,distance:0,stop:16,
   focus:5,ox,wildlife:1,weather:.1,rain:0,sunMode:6,alt:.65,az:.1,bounces:3}
 const {geometry:g,dynamic,params:u}=frameFor(s,city,actors,false,3840)
 assert(g.bytes<=bedBudget())
 // A different device may store topology once or use a denser
 // acceleration structure. It must see all the same instances.
 assert.equal(g.ids.length,patches.length,'Changed plant population')
 assert.equal(g.bytes,g.detail.byteLength+g.vertices.byteLength)
 assert.equal(g.primitives,8*(18302+3*6*40))
 assert.equal(u[1090],2*g.ids.length-1)
 assert.equal(g.detail,frameFor(s,city,actors,false,3840).geometry.detail,'Stationary packet should not be copied')
 assert(g.detail.every(Number.isFinite)&&g.vertices.every(Number.isFinite))
 e.upload(g,dynamic,font);e.set(u)
 const width=1024,height=512,scale=filmScale(s,width,height)
 for(const p of patches){
   const x=width/2+p.anchor[0]*scale/5
   const hit=e.pick(x,height/2,width,height)
   assert.equal(g.patches[e.pixels[12]]?.id,g.ids.includes(p.id)?p.id:undefined,'Wrong instance reported for a pick')
   const actual=findHabitat(s,city,hit)
   assert.equal(actual?.id,g.ids.includes(p.id)?p.id:undefined,'Incorrect child at '+p.anchor)
 }
 console.log(mb+' MiB budget:',g.ids.length,'beds,',g.primitives,'primitives,',g.bytes,'bytes')
 const w=96,h=48,n=4,rgb=e.batch(w,h,0,h,0,n)
 assert(rgb.every(v=>Number.isFinite(v)&&v>=0))
 if(process.env.SHADOW_OUTPUT&&mb===24&&ox===0){
   u.set([w,h,0,h,0,n],1020);points(u,0,n)
   const buffers=[g.source,dynamic,u,rgb,font,null,g.detail,g.vertices]
   buffers.forEach((b,i)=>{if(b)write(join(process.env.SHADOW_OUTPUT,'eight'+i+'.bin'),b)})
 }
 return rgb
}
const small=shot(5),medium=shot(12),full=shot(24)
for(const compact of [small,medium]){
 const error=full.reduce((sum,v,i)=>sum+Math.abs(v-compact[i]),0)/(4*full.length)
 console.log('Linear RGB drift across plant budgets',error)
 assert(error<1e-6)
}
const shifted=shot(24,192)
const error=full.reduce((sum,v,i)=>sum+Math.abs(v-shifted[i]),0)/(4*full.length)
console.log("Linear RGB mean absolute error after rebasing",error)
assert(error<1e-4)
setBedBudget(12)
console.log('Ray hits, memory caps, immutable packet reuse and 192 m origin shift passed.')
