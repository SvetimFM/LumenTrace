import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {generateField,frameField} from '../dist/field.js'
import {engine,pack} from '../dist/world.js'
import {identify} from '../dist/drop.js'
import {startDetail,selection,refreshAnchor,detailZoom} from '../dist/inspection.js'
import {frameBasis} from '../dist/spatial.js'
import {frameAt} from '../dist/viewpoints.js'
const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const font=readFileSync('dist/type.bin')
const seed=6739
attach('drop',generateField('drop',seed))
const s=frameField(street('drop','Living Drop','2026-06-14',10.8),'drop')
s.seed=seed
const c=buildCity(s)
function sync(){
 e.upload(c.static,moving(s,c),font)
 e.set(pack(s))
}
let total=0,recognized=0
for(const i of [0,1,2,3,4,5]){
 frameAt(s,i)
 sync()
 for(let x=30;x<600;x+=60)for(let y=30;y<340;y+=60){
   const hit=e.pick(x,y,600,340)
   if(hit[5]!==9||hit[9]<140||hit[9]>143)continue
   total++
   const anchor=identify(s,hit)
   if(!anchor)continue
   recognized++
   const next={...s}
   assert(startDetail(next,selection(hit),undefined,{x,y,w:600,h:340}))
   assert.deepEqual(next.inspect.site.cell,anchor.cell)
   const point=next.inspect.point
   const [axis,right,up]=frameBasis(next)
   const projected=key=>point.reduce((a,v,k)=>a+key[k]*(v-next.target[k]),0)
   const error=()=>Math.hypot(projected(right)*600/next.inspect.field+300-x,
                             170-projected(up)*600/next.inspect.field-y)
   assert(error()<=1 && projected(axis)>0)
   assert(point.every((v,j)=>Math.abs(v-hit[2+j])<.0001))
   next.time=3.5
   refreshAnchor(next)
   const moved=next.inspect.point
   assert(moved.some((v,j)=>Math.abs(v-hit[2+j])>.0001))
   next.ox=192;next.target=[s.target[0]-192,s.target[1],s.target[2]]
   const d=next.focus
   refreshAnchor(next)
   assert(Math.abs(next.inspect.point[0]+192-moved[0])<1e-5)
   assert(Math.abs(next.focus-d)<1e-5)
   next.wildlife=0
   refreshAnchor(next);assert(!next.inspect)
 }
}
console.log({total,recognized})
assert(total>35&&recognized>=total*.93)
frameAt(s,1)
sync()
const picked=e.pick(300,170,600,340),a=identify(s,picked)
assert(a&&a.kind===0)
assert(Math.abs(s.focus-picked[1])<.03)
assert(startDetail(s,selection(picked),undefined,{x:300,y:170,w:600,h:340}))
detailZoom(s,.5)
for(let i=0;i<=10;i++){
 s.time=i*.4
 refreshAnchor(s)
 assert(s.inspect.site.cell)
 sync()
 const h=e.pick(300,170,600,340)
 assert.equal(h[9],140)
 assert(Math.abs(s.focus-h[1])<.001)
}
console.log('Tracking a diatom surface for four seconds matches the ray-traced focus across 11 samples.')
