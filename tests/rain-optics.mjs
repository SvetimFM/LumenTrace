// Run at repository root. Linear light, before reconstruction or grading.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {generate,engine,pack} from '../dist/world.js'
import {indexCaps} from '../dist/rain-glass.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {beads,tracks} from '../dist/meniscus.js'
import {linkTo,restoreLink,route} from '../dist/share.js'
import {response} from '../dist/negative.js'
import {bindWorld,universe} from '../dist/continuum.js'

const open=file=>engine(new WebAssembly.Module(readFileSync('dist/'+file)))
const simd=open('lens.wasm'),scalar=open('lens-scalar.wasm')
const base={...generate(13,13130),lightField:0},dry={...base,sheet:0,density:0}
function near(x,y,error){assert(Math.abs(x-y)<error,x+' vs '+y)}
function set(e,s,spectral=false){
 const frame=sceneFrame(s,{spectral})
 assert(frame.dynamic.length<=179204&&frame.geometry.length<=1440012)
 e.upload(frame.geometry,frame.dynamic)
 e.set(frame.params)
 return frame
}
function mean(e,w,h,n){
 const a=e.batch(w,h,0,h,0,n)
 assert(a.every(t=>Number.isFinite(t)&&t>=0))
 return a.map(x=>x/n)
}
function mae(a,b){
 assert.equal(a.length,b.length)
 return a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length
}
// An optical axis through bare glass hits the front, then the rear. Use
// a white emitter and truncate before any internally reflected ray returns.
const white=new Float32Array(800*560*3).fill(1)
for(const e of [simd,scalar]){
 const u=pack({...dry,samplePupil:1})
 e.upload(white,indexCaps([],0))
 u[1032]=1;e.set(u)
 const pane=e.pick(1,1,2,2)
 assert.equal(pane[5],61)
 near(pane[1],.21,1e-6)
 e.render(1,1,0,1,0,0)
 const F=((1-1.52)/(1+1.52))**2
 const rc=[.61,.87,1],sigma=[.0018,.00072,.0011]
 for(let i=0;i<3;i++)
   near(e.pixels[i],F*.013*rc[i]+(1-F)**2*Math.exp(-sigma[i]*dry.glassMM),.00001)

 // A known cap radius, curvature and hit on a 4 mm diameter footprint.
 const cap={x:0,y:0,h:1,rx:2,ry:2,sx:0,sy:0,vx:0,vy:0}
 e.upload(null,indexCaps([cap],0))
 const apex=e.pick(1,1,2,2)
 assert.equal(apex[5],62)
 near(apex[1],.209,1e-6);near(apex[4],-.001,1e-6)
 near(apex[8],-1,1e-5)
 u[30]=.001;e.set(u)
 const flank=e.pick(1,1,2,2)
 // Evaluate the deformed implicit surface independently at x=1, y=0.
 const p=.055/2,zz=-Math.sqrt(2.5**2-1-p*p)
 near(flank[4],.001*(1.5+zz),1e-6)
 const gradient=[1+2*p*p,p,zz]
 for(let k=0;k<3;k++)near(flank[6+k],gradient[k]/Math.hypot(...gradient),.00005)
 // Control the medium along the same ray without changing the geometry.
 u[30]=0;u[1032]=2;u[50]=0;u[51]=1;u[52]=2;e.set(u)
 e.render(1,1,0,1,0,0)
 const air=((1-1.333)/(1+1.333))**2,glass=((1.333-1.52)/(1.333+1.52))**2
 for(let i=0;i<3;i++){
   const direct=(1-air)*(1-glass)*(1-F)*Math.exp(-sigma[i]*dry.glassMM-i)
   near(e.pixels[i],air*.013*rc[i]+direct,.00005)
 }
}
console.log('Known cap, normal, double interface Fresnel and Beer–Lambert attenuation passed.')
const scene={...base,dabs:[[2,-2,.3,.04],[1,1,1.95,.24]],time:.4125,fluid:3,shutter:1/40,lightField:1,sheet:.42,polar:57}
for(const s of [base,dry,scene,{...scene,fluid:2,samplePupil:1,lightField:2},{...scene,fluid:1,density:2,tilt:0,time:2,shutter:4}]){
 const spectral=s!==dry
 const {geometry,dynamic,params}=set(simd,s,spectral)
 const first=mean(simd,57,31,4)
 assert(first.some(x=>x>.01))
 scalar.upload(geometry,dynamic);scalar.set(params)
 near(mae(first,mean(scalar,57,31,4)),0,.00001)
 const url=new URL(linkTo(s,'https://example.org/'))
 const r=route(url.search,'rain-glass')
 const restored=restoreLink(generate(r.type,r.seed),url.hash)
 for(const key of ['fluid','sheet','glassMM','wetting','density','tilt','lightField','samplePupil','time','dabs'])
   assert.deepEqual(restored[key],s[key])
 assert.deepEqual(sceneFrame(restored).dynamic,dynamic)
}
const capList=beads({...scene,time:5})
assert(indexCaps(capList,4,tracks(capList)).length<=179204)
assert.equal(bindWorld({...base}, {...universe(9),time:41.5}).time,41.5)
assert(Number.isFinite(response(base,512,256).airy))
assert(Number.isFinite(response({type:11,stop:1,iso:100,auto:true,ev:0},512,256).airy))
console.log('Scalar/SIMD RGB and spectral rendering, storage, clock, detector, optical recipe and replay passed.')

// Compare a four-sample display to a sampled reference. Use the exact
// same scene and random sequence. No denoising or display transform.
const raw={...base,samplePupil:1}
set(simd,raw)
const sampled=mean(simd,64,36,4),ref=mean(simd,64,36,512)
set(simd,base)
const fast=mean(simd,64,36,4),filteredError=mae(fast,ref),sampledError=mae(sampled,ref)
console.log('4 spp vs 512 spp, linear RGB MAE',{sampledError,filteredError})
assert(filteredError<sampledError*.45)
