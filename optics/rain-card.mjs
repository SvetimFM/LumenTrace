// Expose the actual editable preset at social card resolution in parallel bands.
import {Worker,isMainThread,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {engine,pack,develop,halation} from '../dist/world.js'
import {street,buildCity,moving,attach} from '../dist/streets.js'
import {afterRain} from '../dist/after-rain.js'
const w=1200,h=630
if(isMainThread){
 const n=Number(process.argv[2]||96),buffer=new SharedArrayBuffer(w*h*3*4)
 const counter=new SharedArrayBuffer(4)
 attach('tokyo',JSON.parse(readFileSync('dist/locations/tokyo.json')))
 const s=afterRain(street('tokyo','Shibuya','2026-06-14',20.5)),a=buildCity(s)
 const args={n,buffer,counter,blocks:a.static,actors:moving(s,a),params:pack(s),wasm:new WebAssembly.Module(readFileSync('dist/lens.wasm'))}
 const run=()=>new Promise((resolve,reject)=>{
   const worker=new Worker(new URL(import.meta.url),{workerData:args})
   worker.on('error',reject).on('exit',code=>code?reject(Error('Worker '+code)):resolve())
 })
 console.time('exposure')
 await Promise.all(Array.from({length:Math.min(8,availableParallelism())},run))
 const frame=new Uint8ClampedArray(w*h*4)
 develop(frame,new Float32Array(buffer),w,h,n,s)
 halation(frame,w,h)
 execFileSync('convert',['-size',w+'x'+h,'-depth','8','rgba:-','-strip','-quality','92','dist/cards/after-rain.jpg'],{input:frame})
 console.timeEnd('exposure')
}else{
 const {n,buffer,counter,blocks,actors,params,wasm}=workerData
 const e=engine(wasm),pixels=new Float32Array(buffer),jobs=new Int32Array(counter)
 e.upload(blocks,actors,readFileSync('dist/type.bin'));e.set(params)
 for(;;){
  const y=Atomics.add(jobs,0,6)
  if(y>=h)break
  pixels.set(e.batch(w,h,y,Math.min(6,h-y),0,n),y*w*3)
 }
}
