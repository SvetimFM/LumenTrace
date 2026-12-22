// Verify the shipped CPU kernels and optionally benchmark an older release.
// LUMEN_REFERENCE=/path/to/old/dist node tests/studio-setup.mjs
// Setup timings exclude compilation, rendering, readback and comparisons.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {waterOffset,waterWords} from '../dist/practical.js'
import {join} from 'node:path'
import {engine,generate,pack,worlds} from '../dist/world.js'

const reference=process.env.LUMEN_REFERENCE
const cpu=process.threadCpuUsage??process.cpuUsage
const kernels=[]
for(const dir of reference?['dist',reference]:['dist']){
 for(const file of ['lens.wasm','lens-scalar.wasm']){
   const path=join(dir,file)
   const e=engine(new WebAssembly.Module(read(path)))
   const bytes=e.pixels.buffer.byteLength
   if(dir==='dist')assert(bytes<=56*1024**2,path+' enlarged worker memory')
   e.set(pack(generate(0,1907))) // warm up, then change seed every time
   kernels.push({e,path,bytes,us:0})
 }
}
const seeds=[48713,2919,4200,7878,1558,7107]
const passes=reference?2:1
const bytesOf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
for(let pass=0;pass<passes;pass++)for(const [type,seed] of seeds.entries()){
 const p=pack(generate(type,seed+pass*10000))
 const runs=[...kernels]
 if((pass+type)&1)runs.reverse()
 for(const k of runs){
   const start=cpu()
   k.e.set(p)
   const diff=cpu(start)
   k.us+=diff.user+diff.system
 }
 let first
 for(const {e,path} of kernels){
   const {sky,params,planes,flux}=e.prepare(true)
   const wave=params.subarray(waterOffset,waterOffset+waterWords)
   const rgb=e.batch(48,28,0,28,0,3)
   const data={wave,planes,rgb}
   if(type!==5)data.sky=sky // Afterglow has an analytic sky.
   if(type===4)data.flux=flux
   if(!first){
     assert(rgb.some(x=>x>0)&&rgb.every(Number.isFinite))
     assert(wave.some(x=>x!==0))
     first=data
   }else for(const [name,values] of Object.entries(data)){
     assert(bytesOf(values).equals(bytesOf(first[name])),worlds[type]+' '+name+' differs in '+path)
   }
 }
}
console.log(passes*seeds.length,'studio scenes, byte-identical tables and linear RGB')
for(const {path,bytes,us} of kernels)
 console.log(path,bytes/1024**2,'MiB linear memory,',Math.round(us/1000),'ms total setup CPU')
