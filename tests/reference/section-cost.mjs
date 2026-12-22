// Compare two shipped WASM kernels at exactly the same poses. The
// production integrator generates each film from the same site and
// sample indices. Interleave runs in reverse order to limit warm-up bias.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine} from '../../dist/world.js'
import {readSlide} from '../../dist/matter.js'
import {specimenScene} from '../../dist/specimen.js'
import {compositions} from '../../dist/composition.js'
import {sceneFrame} from '../../dist/scene-frame.js'

const paths=process.argv.slice(2)
assert.equal(paths.length,2,'Pass lens.wasm before and after')
const lenses=paths.map(p=>engine(new WebAssembly.Module(readFileSync(p))))
const w=128,h=72,samples=4,stops=[180,2.4,.31,.08,.001,.000042,.000013,.0000026,.00000065]
// When comparing to a pre-metal kernel, restrict both to the original
// catalog with MATERIALS=6. Never silently skip indices in a current run.
const count=Number(process.env.MATERIALS??compositions.length)
assert(Number.isInteger(count)&&count>0&&count<=compositions.length)
const report=[]
for(const nm of stops){
 const runs=[[],[]],cpu=[[],[]]
 let checked=0
 for(let material=0;material<count;material++){
   const m=readSlide('https://test.invalid/?slide=2&seed=8322&material='+material+'&scale=atom')
   m.deep.nm=nm
   const {geometry,dynamic,params}=sceneFrame(specimenScene(m),{aspect:w/h})
   for(const lens of lenses){
     lens.upload(geometry,dynamic)
     lens.set(params)
     lens.batch(w,h,0,2,0,samples)
   }
   const first=material&1
   let reference
   for(const i of [first,1-first]){
     const start=performance.now(),thread=process.threadCpuUsage?.()
     const values=lenses[i].batch(w,h,0,h,0,samples)
     runs[i].push(performance.now()-start)
     if(thread){
       const {user,system}=process.threadCpuUsage(thread)
       cpu[i].push((user+system)/1000)
     }
     if(reference){
       const bad=values.findIndex((v,j)=>!Number.isFinite(v)||reference[j]!==v)
       assert.equal(bad,-1,JSON.stringify({material,nm,bad,a:reference[bad],b:values[bad]}))
       checked+=values.length
     }else reference=values
   }
 }
 report.push({nm,checked,runs,cpu})
 console.log(nm,checked,...runs.map(a=>a.reduce((x,y)=>x+y,0).toFixed(2)))
}
if(process.env.JSON)console.log(JSON.stringify({paths,w,h,samples,count,report}))
