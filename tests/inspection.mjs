import {materialFor} from '../dist/surface-site.js'
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {engine,develop,pack,exposure,filmScale} from '../dist/world.js'
import {snapshot,selection,anchorLens,startDetail,detailZoom,detailLimits,detailSpan,leaveDetail} from '../dist/inspection.js'
import {detailView} from '../dist/streets.js'
import {pointRay} from '../dist/stage.js'
import {forestProbe,inspectFrame} from './inspection-fixture.mjs'
import {idealLens} from './ideal-fixture.mjs'

const near=(a,b,tol=1e-6)=>assert(Math.abs(a-b)<tol,a+' != '+b)
const camera=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin')
assert.equal(selection([-2,999,0,0,0,-1]),null)
assert.equal(selection([-4,22,NaN,0,0,9]),null)
const fixture=await forestProbe()
for(const name of ['Bark','Foliage','Object']){
 const s=fixture(name),home=snapshot(s)
 const {hit,chosen,params}=inspectFrame(camera,atlas,s)
 assert.equal(chosen.name,name)
 // A TypedArray slice drops the actor's undeformed hit coordinates.
 // Keep every property of the original pick except the subsequent meter reading.
 const original=Object.assign(hit.slice(),hit)
 delete original.meter
 assert.deepEqual(camera.pick(350,180,700,360),original,'meter must restore the exact projection')
 const {point}=chosen,kind=materialFor(s,hit).mode
 const manual=exposure({...s,auto:false})
 if(name==='Bark')assert(hit.meter>1)
 function render(i,params){
   if(!process.argv[2]||name==='Object')return
   if(process.env.IDEAL)camera.set(idealLens(params))
   const w=700,h=360,n=8,film=new Float32Array(w*h*3),image=new Uint8ClampedArray(w*h*4)
   for(let y=0;y<h;y+=32)film.set(camera.batch(w,h,y,Math.min(32,h-y),0,n),3*y*w)
   develop(image,film,w,h,n,s)
   write(process.argv[2]+'/'+name+i+'.rgba',image)
 }
 render(0,params)
 assert(startDetail(s,chosen))
 // The object chart is local f32. The public district tuple rounds the
 // same point again at the elevation of this grove. Require sub-micron
 // agreement with that tuple and exact invariance throughout the zoom.
 const support=s.inspect.support.slice()
 if(name==='Object')point.forEach((x,i)=>near(support[i],x,1e-6))
 else assert.deepEqual(support,point)
 const {life,macro:max}=detailLimits(s)
 let prev=Infinity,key
 for(const [i,amount] of [life-3.5,life,max].entries()){
   if(amount<=0)continue
   detailZoom(s,amount)
   const pick=inspectFrame(camera,atlas,s)
   assert.equal(pick.chosen.name,name)
   assert.equal(materialFor(s,pick.hit).mode,kind)
   point.forEach((v,j)=>near(pick.hit[2+j],v,1e-5))
   near(s.focus,pick.hit[1],1e-5)
   const span=detailSpan(s,700,360),u=pack(s)
   assert(span<prev);prev=span
   if(i>0)near(span,i===1?36:4)
   if(i===1)near(exposure(s),hit.meter)
   near(exposure({...s,auto:false}),manual)
   near(filmScale(s,700,360)/(700*u[33]/u[45]),1)
   assert(u[34]>1e8)
   assert.equal(pack({...s,inspect:{...s.inspect,deep:false}})[34],s.stop)
   const view=detailView(s,2048)
   assert.deepEqual(view.inspect,support)
   if(key)assert.equal(view.key,key)
   key=view.key
   render(i+1,pick.params)
 }
 detailZoom(s,life);near(detailSpan(s,700,360),36)
 leaveDetail(s);assert.deepEqual(snapshot(s),home)
 console.log(name,'86 mm to 4 mm field, meter EV',hit.meter.toFixed(2),', home restored')
}
// Off-axis optical zoom, including a portrait crop and wrap past north.
for(const [w,h] of [[2558,1036],[390,760]])for(const sensor of [0,1,2,4]){
 const s={...fixture('Bark'),yaw:6.26,pitch:-.23,lens:18,sensor},x=.71*w,y=.27*h
 const point=pointRay(s,w,h,x,y).map((v,i)=>s.target[i]+v*13)
 for(const lens of [28,86,135]){
   s.lens=lens;anchorLens(s,point,{x,y,w,h})
   pointRay(s,w,h,x,y).forEach((v,i)=>near(v*s.focus+s.target[i],point[i]))
 }
}
console.log('Off-axis focus, four sensor formats and portrait / landscape framing passed.')
