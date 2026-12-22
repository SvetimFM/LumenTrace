import {legacySlide} from './slide-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,generate,pack} from '../dist/world.js'
import {buildSubject,subjectBase} from '../dist/subjects.js'
import {pollinatorPose} from '../dist/garden.js'
import {seedBlooms} from '../dist/seasons.js'
import {garden,bindWorld,universe,surfaceAddress,wingHit,wingId,beeWing} from '../dist/continuum.js'
import {move,readSlide,slideParams,slideLink,samples} from '../dist/matter.js'
import {selectSpecimen,travelScale,specimenScene} from '../dist/specimen.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {wingGeometry,objective,wingPitch} from '../dist/wing.js'
import {slideFixture,filterObjective} from './slide-fixture.mjs'

const module=new WebAssembly.Module(read(process.env.LUMEN_MICRO_WASM||'dist/lens.wasm'))
const objectiveLens=engine(module)
const base='https://example.test/lumen/drop.html'
const slide=mode=>readSlide(base+'?slide='+mode+'&seed=4294967295')
const geo=wingGeometry()
assert(geo.length<=1440012&&geo.every(Number.isFinite))

function trace(m,{w=144,h=92,spp=1,limit=4,strips=8}={}){
 const {params,geometry}=sceneFrame(specimenScene(m),{aspect:w/h,bounces:limit,samples:spp})
 assert(params.every(Number.isFinite),samples[m.mode]+": non-finite specimen packet at "+m.z)
 objectiveLens.upload(geometry)
 objectiveLens.set(params)
 const frame=new Float32Array(w*h*3)
 for(let y=0;y<h;y+=strips){
   const n=Math.min(strips,h-y)
   frame.set(objectiveLens.batch(w,h,y,n,0,spp).map(v=>v/spp),w*y*3)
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
   // Signed 4096-octave saves can still be moved back to the normal
   // optical range, selected, and recorded without exponent overflow.
   move(m,-4095,.21,.09)
   assert(selectSpecimen(m,.21,.09,144,92))
   travelScale(m,21,.21,.09,0,0,144,92)
   const q=sceneFrame(specimenScene(m),{aspect:144/92})
   assert(q.params.every(Number.isFinite))
 }
 console.log(samples[mode],'mean secondary light',energy.toFixed(5))
}
assert.throws(()=>objectiveLens.batch(8192,8192,0,9,0,1),RangeError)
const renderer=slideFixture(module)
const snapshot=slide(8),job={w:156,h:100,data:slideParams(snapshot),snapshot,quality:3}
const photo=await renderer(job)
assert.equal(photo.backend,'Path tracing')
assert.equal(photo.spp,4)
assert.equal(photo.pixels.length,156*100*4)
const large={...job,w:400,h:600,quality:2}
const next=await renderer(large)
assert.equal(next.pixels.length,400*600*4)
assert.deepEqual(await renderer(job),photo)
for(const mode of [8,2]){
 const sample=slide(mode)
 const scope={...job,snapshot:sample,data:slideParams(sample),detector:{sensor:0,iso:100,wb:5400,raw:1}}
 const raw=await renderer(scope)
 assert.equal(raw.digital.type,'image/x-adobe-dng')
 const v=new DataView(await raw.digital.arrayBuffer())
 assert.equal(v.getUint32(0,true),0x002a4949)
 assert(v.byteLength>job.w*job.h*2)
 scope.detector.raw=0
 assert.deepEqual((await renderer(scope)).pixels,raw.pixels)
}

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
const picked=new Map(),counts=new Map()
for(let x=25;x<225;x+=2)for(let y=15;y<130;y+=2){
 const hit=e.pick(x,y,256,144)
 if(hit[5]!==38)continue
 const m=legacySlide(bee,hit),uv=wingHit(hit[10],hit[11])
 assert.equal(m.mode,8)
 assert.equal(m.z,4)
 assert(uv)
 assert(Math.abs(Number(m.x)/2**m.bits+.508-uv.x)<1e-6)
 assert(Math.abs(Number(m.y)/2**m.bits+.173-uv.y)<1e-6)
 m.continuum=surfaceAddress(bee,hit,m.mode)
 m.seed=m.continuum.seed;m.time=bee.time
 assert.equal(wingId(m.continuum),uv.id)
 assert.deepEqual(beeWing(m.continuum),m.continuum)
 assert.deepEqual(readSlide(slideLink(m,base)),m)
 assert(m.incident.every(Number.isFinite))
 counts.set(uv.id,(counts.get(uv.id)||0)+1)
 picked.set(uv.id,m)
}
assert.equal(new Set([...picked.values()].map(m=>m.seed)).size,4)
assert.equal(new Set([...picked.values()].map(m=>m.angle)).size,4)
for(const c of counts.values())assert(c>20)
async function expose(s){
 return (await renderer({...job,data:slideParams(s),snapshot:s})).pixels
}
for(const id of [1,2,-1,-2]){
 const s=picked.get(id),film=await expose(s)
 assert.deepEqual(film,await expose(readSlide(slideLink(s,base))))
 assert(mae(film,await expose({...s,incident:[1,0,0,0]}))>.2)
 const whole={...s,x:0n,y:0n,bits:48,z:0}
 assert(mae(await expose(whole),await expose({...whole,continuum:beeWing(w,Math.abs(id)===2?1:2)}))>3)
}
const high={...slide(8),z:9,bits:57,na:.25}
const adult=await expose(high)
assert(mae(adult,await expose({...high,pupal:true}))>8)
assert(mae(adult,await expose({...high,na:.1}))>1)
assert(mae(adult,await expose({...high,offset:20}))>1)
// The optical transfer approximation must conserve a point's energy and
// reproduce the wavelength-dependent second moment of the target kernel.
const lens=objective(high,1200,800)
assert(Math.abs(lens.pitch-wingPitch(false)*1000/(1200*.86*512))<1e-12)
assert(Math.abs(lens.rayleigh-1.342)<1e-10)
const delta=new Float32Array(257*3)
delta.fill(1,128*3,129*3)
filterObjective(delta,257,1,lens.sigma)
for(let c=0;c<3;c++){
 let sum=0,varX=0
 for(let i=0;i<257;i++){sum+=delta[3*i+c];varX+=delta[3*i+c]*(i-128)**2}
 assert(Math.abs(sum-1)<1e-6)
 assert(Math.abs(Math.sqrt(varX)-lens.sigma[c])<1e-5)
}
console.log('Four wing charts, field key, adult and pupal exposures, focus and diffraction passed.',Object.fromEntries(counts))
