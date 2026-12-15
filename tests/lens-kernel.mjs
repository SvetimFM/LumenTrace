// Verify the actual browser binaries and compare unfiltered linear samples.
// LUMEN_SIMD_BENCH=1 node tests/lens-kernel.mjs times interleaved full-width
// rows of the window scene. Timing is diagnostic, never a pass threshold.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {loadLens,lensKernel} from '../dist/lens-module.js'
import {engine,pack,generate,formats} from '../dist/world.js'
import {attach,street,buildCity,moving,cameraTree,detailView} from '../dist/streets.js'
import {buildSubject} from '../dist/subjects.js'
import {cafeView} from '../dist/cafe.js'
import {bindWorld,seattle,universe} from '../dist/continuum.js'
import {frameFor} from '../dist/light-field.js'
import {sunlight} from '../dist/mapdata.js'

const validate=WebAssembly.validate,request=globalThis.fetch
let wide,scalar
try{
 const loaded=[]
 globalThis.fetch=async path=>{
   loaded.push(path)
   return new Response(read('dist/'+path))
 }
 wide=await loadLens()
 assert.equal(lensKernel(wide),'SIMD128')
 WebAssembly.validate=()=>false
 scalar=await loadLens()
 assert.equal(lensKernel(scalar),'Scalar')
 assert.deepEqual(loaded,['./lens.wasm','./lens-scalar.wasm'])
 assert.deepEqual(WebAssembly.Module.exports(wide),WebAssembly.Module.exports(scalar))
 WebAssembly.validate=validate
 globalThis.fetch=async path=>new Response(path==='./lens.wasm'?new Uint8Array(0):read('dist/'+path))
 assert.equal(lensKernel(await loadLens()),'Scalar')
}finally{
 globalThis.fetch=request;WebAssembly.validate=validate
}
const engines=[engine(scalar),engine(wide)],font=read('dist/type.bin')
function install(source,dynamic,params){
 for(const e of engines){e.upload(source,dynamic,font);e.set(params)}
}
function equalPixels(a,b,label){
 assert(a.every(v=>Number.isFinite(v)&&v>=0)&&a.some(v=>v>0),label+' invalid radiance')
 const miss=a.findIndex((v,i)=>v!==b[i])
 if(miss>=0){
   const err=a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length
   assert.fail(label+' first difference at '+miss+' (mean absolute error '+err+')')
 }
}
function compare(label){
 const w=48,h=28
 const strips=engines.map(e=>e.batch(w,h,0,h,0,4))
 equalPixels(...strips,label)
 for(let j=0;j<=h;j+=4)for(let i=0;i<=w;i+=4)
   assert.deepEqual(...engines.map(e=>e.pick(i,j,w,h)),label+' pick at '+i+','+j)
 console.log(label,'identical RGB and picks')
}
attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
const u=seattle(universe(8322))
const s=bindWorld(street('seattle','Seattle waterfront'),u)
Object.assign(s,cafeView(s,'bee'),{seed:u.seed,bounces:4})
sunlight(s)
const city=buildCity(s,detailView(s,1440)),actors=moving(s,city,false,1440)
const field=frameFor(s,city,actors,false,1440,1280/582)
assert(field?.geometry?.detail)
install(field.geometry,field.dynamic,field.params)
compare('Linked district through glass')
if(process.env.LUMEN_SIMD_BENCH){
 const micros=[0,0],ms=[0,0]
 const w=1280,h=582,n=4
 for(let i=0;i<10;i++){
   const output=[]
   for(const idx of [i%2,1-i%2]){
     const before=process.cpuUsage(),start=performance.now()
     output[idx]=engines[idx].batch(w,h,5+i*61,1,0,n)
     ms[idx]+=performance.now()-start
     const t=process.cpuUsage(before)
     micros[idx]+=t.user+t.system
   }
   equalPixels(...output,'Row '+i)
 }
 console.log('Pier Café, '+w+' × '+h+', '+n+' spp, '+w*10*n+' camera samples, one worker')
 for(const [i,tag] of ['Scalar','SIMD128'].entries())
   console.log(tag,ms[i].toFixed(0)+' ms elapsed, '+(micros[i]/1000).toFixed(0)+' ms process CPU')
 console.log('CPU time ratio', (micros[0]/micros[1]).toFixed(3))
}
field.params[1099]=1
install(field.geometry,field.dynamic,field.params)
compare('Spectral window')
Object.assign(s,cafeView(s,'entrance'),{yaw:0,pitch:0})
install(cameraTree(city.static,s,formats[0]),actors,pack(s))
compare('Axis-aligned street')
for(const type of [7,9]){
 const study=generate(type,9909),mesh=buildSubject(study)
 install(mesh.static,mesh.dynamic,pack(study))
 compare('Subject '+type)
}
