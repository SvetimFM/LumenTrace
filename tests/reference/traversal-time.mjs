// Compare two production kernels with their own frame packets. Generate
// each .bin with tests/reference/traversal.mjs in the corresponding build.
// node tests/reference/traversal-time.mjs before.wasm before.bin after.wasm after.bin
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const args=process.argv.slice(2)
assert.equal(args.length,4,'Expected two pairs of module and traversal packets')
const w=128,h=72,samples=2,repeat=Number(process.env.REPEAT||3)
const wanted=process.env.FRAMES?.split(',').map(Number)
function open(binary,packets){
 const bytes=readFileSync(packets)
 const api=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(binary)),{
   wasi_snapshot_preview1:{proc_exit(){throw Error('WASI exit')},random_get(){return 1}}
 }).exports
 let cursor=0
 function word(){
   const n=bytes.readUInt32LE(cursor)
   cursor+=4
   return n
 }
 function upload(key){
   const size=word()
   assert(cursor+size<=bytes.length)
   new Uint8Array(api.memory.buffer,api[key](),size).set(bytes.subarray(cursor,cursor+size))
   cursor+=size
 }
 for(const key of ['letters','venation','portrait'])upload(key)
 return {
   next(){
     if(cursor===bytes.length)return null
     const frame=word()
     for(const key of ['input','blocks','actors','detailBlocks','detailVerts'])upload(key)
     api.setup()
     return frame
   },
   film(rows=h){
     const at=api.renderBatch(w,h,0,rows,0,samples)
     return new Float32Array(api.memory.buffer,at,w*rows*3)
   }
 }
}
const sessions=[open(...args.slice(0,2)),open(...args.slice(2))]
const report=[]
for(;;){
 const [frame,other]=sessions.map(a=>a.next())
 assert.equal(frame,other)
 if(frame===null)break
 if(wanted&&!wanted.includes(frame))continue
 for(const a of sessions)a.film(4)
 const runs=[[],[]],cpu=[[],[]]
 let reference
 for(let j=0;j<repeat;j++){
   const first=(j+report.length)&1
   for(const i of [first,1-first]){
     const time=performance.now(),thread=process.threadCpuUsage?.()
     const pixels=sessions[i].film()
     runs[i].push(performance.now()-time)
     if(thread){
       const {user,system}=process.threadCpuUsage(thread)
       cpu[i].push((user+system)/1000)
     }
     if(reference){
       const diff=pixels.findIndex((x,k)=>!Number.isFinite(x)||x!==reference[k])
       assert.equal(diff,-1,JSON.stringify({frame,diff,old:reference[diff],now:pixels[diff]}))
     }else reference=pixels.slice()
   }
 }
 assert(reference.some(x=>x>0))
 const checked=reference.length
 report.push({frame,checked,runs,cpu})
 console.log(frame,checked,...(cpu[0].length?cpu:runs).map(a=>a.slice().sort((a,b)=>a-b)[repeat>>1].toFixed(2)))
}
assert(report.length)
console.log(JSON.stringify({args,w,h,samples,repeat,report}))
