// Reopen a historic slide and re-acquire a different point while the
// model is in view. The shutter, lamp, physical image and parent survive.
import {strict as assert} from 'node:assert'
import {readFileSync as read} from 'node:fs'
import {readSlide,slideLink} from '../dist/matter.js'
import {specimenScene,specimenInfo,selectSpecimen,travelScale} from '../dist/specimen.js'
import {fieldOf} from '../dist/matter-depth.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const url='https://example.org/drop.html'
const errors=[]
const delta=(a,b)=>a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0)/a.length
for(const mode of [0,1,2,3,4,5,6,7,8])for(const [w,h] of [[96,54],[54,96]]){
 const ar=w/h
 const frame=m=>sceneFrame(specimenScene(m),{aspect:ar})
 const render=m=>{
   const {geometry,dynamic,params}=frame(m)
   lens.upload(geometry,dynamic)
   lens.set(params)
   return lens.batch(w,h,0,h,0,2).map(x=>x/2)
 }
 const m=readSlide(url+'?slide='+mode+'&seed=8322')
 const select=(m,u,v)=>assert(selectSpecimen(m,u,v,w,h))
 select(m,.022,.011)
 const parent=specimenInfo(m,ar).id
 let peak=0
 for(const nm of [9200,180,8,2.4,.31,.000013,.00000065]){
   const view=structuredClone(m)
   travelScale(view,Math.log2(fieldOf(view,w,h)/nm),0,0,0,0,w,h)
   const before=render(view)
   const id=specimenInfo(view,ar).id
   assert.equal(id,parent)
   select(view,.102,-.037)
   const after=render(view),error=delta(before,after)
   const site=specimenInfo(view,ar)
   peak=Math.max(peak,error)
   const sameSite=site.parent===id&&site.id!==id
   if(error>.0001||!sameSite)errors.push({mode,w,nm,error,sameSite})
   select(view,.102,-.037)
   assert.equal(specimenInfo(view,ar).id,site.id)
   const restored=readSlide(slideLink(view,url))
   assert(restored)
   assert.deepEqual(frame(view).params,frame(restored).params)
   assert.equal(specimenInfo(restored,ar).id,site.id)
   const neighbour=structuredClone(restored)
   select(neighbour,.102+1/Math.max(w,h),-.037)
   if(specimenInfo(neighbour,ar).id===site.id)errors.push({mode,w,nm,alias:true})
   travelScale(restored,-20,0,0,0,0,w,h)
   travelScale(restored,Math.log2(fieldOf(restored,w,h)/nm),0,0,0,0,w,h)
   assert.equal(specimenInfo(restored,ar).id,site.id)
   if(delta(after,render(restored))>.0001)errors.push({mode,w,nm,return:true})
 }
 console.log('Slide',mode,w,h,peak)
}
console.log(errors.length,'failures')
assert.deepEqual(errors.slice(0,6),[])
