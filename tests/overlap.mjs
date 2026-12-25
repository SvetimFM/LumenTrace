// Revisit the same planar point using two distinct off-axis picks.
// A quarter-field reframe must not slide the normal or pigment maps.
// Include a negative signed tile edge and the old 8.192 mm repeat.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,generate,object} from '../dist/world.js'
import {surfaceGate} from '../dist/surface-frame.js'
import {selection,startDetail,setField,dragDetail} from '../dist/inspection.js'
import {sceneFrame} from '../dist/scene-frame.js'
const w=120,h=72,n=4
const lens=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
function render(x,focus,field,material){
 const scene=Object.assign(generate(2,8322),{target:[x,1,0],distance:1,yaw:0,pitch:0,lens:75,optic:0,
   focus:.84,stop:8,objects:[Object.assign(object(0,1,0,.25,2,material,0),{rough:0})]})
 // Start in the flat, undeformed chart of a cube. These are exact plane
 // intersections in object space, prior to the float32 kernel upload.
 const dx=(x-focus)/field
 const hit=[0,.84,x,1,-.16,0,0,0,-1,0]
 assert(startDetail(scene,selection(hit),undefined,{x:w*(.5+dx),y:h/2,w,h}))
 setField(scene,field)
 // Sub-pixel optical picks follow a representative inside the hit.
 // Reframe in exact gate units so both exposures have the same physical
 // eye, even below the precision of the district coordinate itself.
 const [a,b]=surfaceGate(scene)
 dragDetail(scene,scene.inspect,dx-a,-b)
 assert(Math.abs(scene.target[0]-focus)<1e-12&&Math.abs(scene.target[1]-1)<1e-12)
 const {geometry,dynamic,params}=sceneFrame(scene,{aspect:w/h,bounces:6})
 lens.upload(geometry,dynamic)
 lens.set(params)
 const center=lens.pick(w/2,h/2,w,h)
 const rgb=lens.batch(w,h,0,h,0,n).map(v=>v/n)
 assert(rgb.every(Number.isFinite))
 return {rgb,center}
}
const mae=(a,b)=>a.reduce((d,v,i)=>d+Math.abs(v-b[i]),0)/a.length
const alike=(a,b)=>{
 const m=x=>x.reduce((s,v)=>s+v,0)/x.length,ma=m(a),mb=m(b)
 let ab=0,aa=0,bb=0
 a.forEach((v,i)=>{ab+=(v-ma)*(b[i]-mb);aa+=(v-ma)**2;bb+=(b[i]-mb)**2})
 return ab/Math.sqrt(aa*bb)
}
const errors=[]
for(const material of ['Gold','Crystal']){
 for(const width of [.000256,38e-6,2.4e-6,450e-9,95e-9,35e-9,14e-9,8e-9,2.4e-9,.31e-9,13e-15,.65e-15,5e-19]){
   const p=-.004096
   const a=render(p-width/8,p,width,material),b=render(p+width/8,p,width,material)
   const c=render(p-width/8+.008192,p+.008192,width,material)
   const overlap=mae(a.rgb,b.rgb),repeat=mae(a.rgb,c.rgb)
   console.log({material,width,overlap,repeat})
   // A perfect lattice is the same 8.192 mm further on, down to its
   // atoms: there only the foil is thicker or thinner, and a single atom
   // is the same altogether. The nucleus inside has places of its own.
   const crystal=width<1e-9&&width>1e-10
   if(width===2.4e-9)assert(alike(a.rgb,c.rgb)>.99999,'the lattice moved')
   if(overlap>.002||(crystal?repeat>1e-6:repeat<.0002))errors.push([material,width,overlap,repeat])
   assert.equal(a.center[0],b.center[0])
   assert(Math.abs(a.center[1]-b.center[1])<1e-6)
   assert(a.center.slice(6,9).reduce((s,v,i)=>s+v*b.center[i+6],0)>.999)
 }
}
assert.deepEqual(errors,[])
