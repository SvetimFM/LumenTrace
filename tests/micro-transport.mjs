import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,generate,pack} from '../dist/world.js'
import {buildSubject,subjectBase} from '../dist/subjects.js'
import {pollinatorPose} from '../dist/garden.js'
import {seedBlooms} from '../dist/seasons.js'
import {garden,bindWorld,universe,surfaceAddress} from '../dist/continuum.js'
import {move,readSlide,slideParams,slideLink,samples,surface} from '../dist/matter.js'
import {wingProjection,wingGeometry} from '../dist/wing.js'
import {microscopeRenderer} from '../dist/micro-pass.js'

const module=new WebAssembly.Module(read(process.env.LUMEN_MICRO_WASM||'dist/lens.wasm'))
const a=new WebAssembly.Instance(module,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
const base='https://example.test/lumen/drop.html'
const slide=mode=>readSlide(base+'?slide='+mode+'&seed=4294967295')
const geo=wingGeometry()
assert(geo.length<=1440012&&geo.every(Number.isFinite))
new Float32Array(a.memory.buffer,a.blocks(),geo.length).set(geo)

function trace(m,{w=144,h=92,spp=1,limit=4,strips=8}={}){
 const params=new Float32Array(a.memory.buffer,a.input(),26)
 params.set(slideParams(m))
 if(m.mode===8)params.set(wingProjection(m,w,h),20)
 const size=a.microPrepare(w,h,m.seed)
 assert(size>h)
 for(let y=0;y<size;y+=strips)a.microBuild(y,Math.min(strips,size-y))
 const frame=new Float32Array(w*h*3)
 for(let y=0;y<h;y+=strips){
   const n=Math.min(strips,h-y)
   a.microTrace(y,n,spp,limit)
   frame.set(new Float32Array(a.memory.buffer,a.output(),w*n*3),w*y*3)
 }
 assert(frame.every(x=>Number.isFinite(x)&&x>=0))
 assert(frame.some(x=>x>.25)&&frame.some(x=>x<.11),samples[m.mode]+' needs contrast')
 return frame
}
const mae=(a,b)=>a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0)/a.length
for(const mode of samples.keys()){
 const m=slide(mode),frame=trace(m)
 const energy=mae(frame,trace(m,{limit:0}))
 assert(energy>.0005,'expected secondary light for '+samples[mode])
 assert.deepEqual(frame,trace(readSlide(slideLink(m,base)),{strips:17}))
 assert(mae(frame,trace({...m,angle:51}))>.003,'lamp should change '+samples[mode])
 assert(mae(frame,trace(m,{spp:4}))>.001,'expected subpixel sampling')
 if(mode===8){
   for(const z of [4,7]){
     move(m,z-m.z)
     assert(mae(trace(m),frame)>.01)
     assert.deepEqual(trace(m),trace(readSlide(slideLink(m,base))))
     assert(mae(trace(m),trace({...m,seed:m.seed-1}))>.001)
   }
 }else{
   move(m,4096,.21,.09)
   assert(mae(trace(m),frame)>.01)
 }
 console.log(samples[mode],'mean secondary light',energy.toFixed(5))
}
assert.equal(a.microPrepare(1921,1,1),0)
const renderer=microscopeRenderer(module)
const snapshot=slide(8),job={w:156,h:100,data:slideParams(snapshot),snapshot,quality:3}
const photo=await renderer(job)
assert.equal(photo.backend,'Path tracing')
assert.equal(photo.spp,4)
assert.equal(photo.pixels.length,156*100*4)
const large={...job,w:400,h:600,quality:2}
const next=await renderer(large)
assert.equal(next.pixels.length,400*600*4)
assert.deepEqual(await renderer(job),photo)

// Pick real mesh triangles at a known worker pose. The microscope should
// start at the same point on the membrane after sharing its address.
const e=engine(module),w=garden(universe())
const bee=bindWorld(generate(7,w.seed),w),geometry=subjectBase(bee)
seedBlooms(bee,geometry)
bee.target=pollinatorPose(geometry,bee.blooms.points,bee.time)
Object.assign(bee,{distance:.33,optic:0,lens:205,pitch:.31,yaw:-.17,stop:16,focus:.33})
const mesh=buildSubject(bee)
assert(mesh.static.length<=960004&&mesh.dynamic.length<=179204)
e.upload(mesh.static,mesh.dynamic);e.set(pack(bee))
let picks=0
for(let x=60;x<200;x+=6)for(let y=30;y<120;y+=6){
 const hit=e.pick(x,y,256,144)
 if(hit[5]!==38||hit[11]>=-1.64)continue
 const m=surface(bee,hit)
 assert.equal(m.mode,8)
 assert.equal(m.z,4)
 // constrainWing keeps near-edge points at least two chart units inside.
 assert(Math.abs(Number(m.x)/2**m.bits+.508-hit[10])<.005)
 assert(Math.abs(Number(m.y)/2**m.bits+.173-(hit[11]+2))<.005)
 m.continuum=surfaceAddress(bee,hit,m.mode)
 m.seed=m.continuum.seed;m.time=bee.time
 assert.deepEqual(readSlide(slideLink(m,base)),m)
 picks++
}
assert(picks>=20)
console.log('Nine slides, deep zoom, worker film and replay passed with',picks,'shared forewing UV picks.')
