// A 2400 mm lens resolves a 14 cm flower from the district survey.
// Keep the selected ray on the very same petal as the eye crosses
// the 24 m, 30 m and 350 m cutoffs, with and without a lock.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {chartCanvas} from './node-room.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {coverage} from '../dist/coverage.js'
import {engine,filmScale} from '../dist/world.js'
import {places} from '../dist/streets.js'
import {startDetail,selection} from '../dist/inspection.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {addressHit} from '../dist/surface-site.js'
globalThis.document={}
chartCanvas()
const {g,city,patch}=waterfrontView()
const [X,Y,Z]=patch.anchor
const w=320,h=180,gate={width:w,height:h},aspect=w/h,x=127.5,y=77.5
const frameX=x/w-.5,frameY=(h/2-y)/w
const signal=AbortSignal.timeout(240000)
const film={side:1920,ground:{city,map:places.get(g.key)}}
const cameras=['lens','lens-scalar'].map(k=>engine(new WebAssembly.Module(readFileSync('dist/'+k+'.wasm'))))
const resolve=coverage(gate)
Object.assign(g,{target:[X,Y+4,Z],pitch:Math.PI/2,yaw:0,lens:2400,focus:4,shutter:1/500})
function pick(c,f){
 c.upload(f.geometry,f.dynamic)
 c.set(f.params)
 const hit=c.pick(x,y,w,h,true)
 hit.patch=f.geometry.patches?.[c.pixels[12]]
 return hit
}
const hit=pick(cameras[0],sceneFrame(g,{city,aspect}))
const selected=addressHit(g,hit)
assert.equal(hit.local[3],31)
assert(startDetail(g,selection(hit),undefined,{x,y,w,h}))
const pinned=g.inspect.site.id
const errors=[]
let peak=0,peakFilm=0,rays=0
const distances=[23.95,24.05,29.95,30.05,92,340,347,348.8,349,352,417,526]
for(const locked of [true,false]){
 for(const d of [...distances,...distances.toReversed()]){
   const lens=2400,field=d*w/filmScale({...g,lens},w,h)
   const s={...g,...cameraPatch(g,{field,lens,pitch:-90,yaw:0,frameX,frameY},gate)}
   if(!locked)delete s.inspect
   const shot=await resolve(s,{},film,signal)
   const f=sceneFrame(shot.scene,{...shot,aspect,side:film.side,bounces:4,instant:true})
   if(locked)assert.equal(f.request.frame.site.id,pinned)
   let previous
   for(const c of cameras){
     const p=pick(c,f)
     const err=Math.hypot(...g.inspect.point.map((v,i)=>v-p[i+2]))*1920/field
     const r=p.patch&&addressHit(s,p)
     if(!(p.patch?.id===patch.id&&p.local?.[3]===31&&err<=1&&r.id.split('/')[0]===selected.id.split('/')[0])){
       errors.push({locked,d,err,kind:p[5],instance:p.patch?.id,address:r?.id})
       continue
     }
     peak=Math.max(peak,err)
     rays++
     if(d<340)continue
     const rgb=c.batch(w,h,Math.floor(y),1,0,4)
     assert(rgb.every(x=>Number.isFinite(x)&&x>=0))
     if(previous)peakFilm=Math.max(peakFilm,previous.reduce((n,v,i)=>n+Math.abs(v-rgb[i]),0)/rgb.length/4)
     previous=rgb
   }
 }
}
console.log({rays,peak,peakFilm,misses:errors.length,first:errors.slice(0,3),last:errors.at(-1)})
assert.equal(errors.length,0,'Telephoto rays lost a petal')
assert(peakFilm<.002)
