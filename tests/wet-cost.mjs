import {planetBytes} from '../dist/earth-film.js'
import {wingCharts} from '../dist/wing.js'
// Node benchmark, run from the built repository. Optionally pass an
// earlier dist/ as the first argument to interleave matched film stripes.
import {readFileSync as read} from 'node:fs'
import {engine,generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {mountWindow} from '../dist/window-frame.js'
import {fieldDestination,takeMesh} from '../dist/stream.js'
import assert from 'node:assert/strict'
const w=128,h=72,n=2,rounds=11
const packet=process.argv[2]==='--packet'
const runs=[packet?null:process.argv[2],'dist'].filter(Boolean).map(folder=>({
 folder,lens:engine(new WebAssembly.Module(read(folder+'/lens.wasm')))
}))
const atlas=read('dist/type.bin')
function percentile(list,q=.5){
 return list.slice().sort((a,b)=>a-b)[Math.floor(q*(list.length-1))]
}
const ground=await fieldDestination('quay'),city=takeMesh(ground)
for(const key of ['dusk','behind','through','film']){
 if(packet&&key!=='through')continue
 const s=mountWindow({...generate(13,13130),lens:110,shutter:1/250,sheet:key==='film'?.28:0,time:1},ground,city)
 if(key!=='dusk'){
   s.paneSite.az=ground.yaw+(key==='behind'?0:Math.PI)
   // Lower than this, a tower 286 m away stands before the sun.
   s.paneSite.alt=process.argv.includes('--shade')?.36:.5
   s.paneSite.weather=0
 }
 const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h,bounces:9})
 if(packet){
   for(const data of [params,geometry.source,dynamic,geometry.detail,geometry.vertices,atlas,
                     wingCharts(),planetBytes(geometry.planet.atlas)]){
     process.stdout.write(Buffer.from(new Uint32Array([data.byteLength]).buffer))
     process.stdout.write(Buffer.from(data.buffer,data.byteOffset,data.byteLength))
   }
   break
 }
 const caps=geometry.detail[params[342]+3]
 const meters=runs.map(({lens,folder})=>{
   lens.upload(geometry,dynamic,atlas);lens.set(params)
   return {lens,folder,times:[],mean:[],buffer:new Float64Array(w*h*3)}
 })
 for(let k=-2;k<rounds;k++){
   for(const run of k%2?meters.slice().reverse():meters){
     const start=performance.now()
     const film=run.lens.batch(w,h,0,h,Math.max(0,k)*n,n)
     const elapsed=performance.now()-start
     if(k<0)continue
     run.times.push(elapsed)
     let energy=0
     for(let j=0;j<film.length;j++){
       energy+=film[j];run.buffer[j]+=film[j]/(n*rounds)
     }
     assert(Number.isFinite(energy)&&energy>0)
     run.mean.push(energy/(w*h*3*n))
   }
 }
 const stats=meters.map(({folder,times,mean,buffer})=>({
   folder,p50:percentile(times),p90:percentile(times,.90),mean:mean.reduce((s,a)=>s+a,0)/mean.length,
   meanAbsoluteChange:buffer.reduce((s,x,k)=>s+Math.abs(x-meters[0].buffer[k]),0)/buffer.length
 }))
 const cost=percentile(meters.at(-1).times.map((v,i)=>v/meters[0].times[i]))
 console.log(JSON.stringify({key,caps,w,h,n,rounds,cost,stats}))
}
