// Instrument the real WASM kernels. A relight can reuse only the grid,
// and an objective adjustment can reuse only an intact linear exposure.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {readSlide,slideParams,move} from '../dist/matter.js'
import {microscopeRenderer} from '../dist/micro-pass.js'

function observe(module,calls){
 const proto=WebAssembly.Instance.prototype,descriptor=Object.getOwnPropertyDescriptor(proto,'exports')
 Object.defineProperty(proto,'exports',{get(){
   const api={...descriptor.get.call(this)}
   for(const name of ['microBuild','microFilm']){
     const call=api[name]
     api[name]=(...args)=>{calls[name]++;return call(...args)}
   }
   return api
 }})
 try{return microscopeRenderer(module,{sliceMs:0})}
 finally{Object.defineProperty(proto,'exports',descriptor)}
}

for(const file of ['lens.wasm','lens-scalar.wasm']){
 const module=new WebAssembly.Module(read('dist/'+file))
 const calls={microBuild:0,microFilm:0}
 const expose=observe(module,calls),reference=microscopeRenderer(module)
 const m=readSlide('https://localhost/drop.html?slide=8')
 move(m,8)
 const task=(quality,options={})=>({w:96,h:64,quality,snapshot:{...m},data:slideParams(m),...options})
 const motion=task(1,{w:60,h:40})
 await expose(motion)
 const start=await expose(task(2),undefined,null,()=>{})
 const before={...calls}
 m.na=.45;m.offset=17
 let live=true
 const interruptedFocus=await expose(task(2,{refocus:true}),()=>live,async()=>{live=false})
 assert.deepEqual(interruptedFocus,{cancelled:true})
 const focused=await expose(task(2,{refocus:true,coarse:[72,48]}),undefined,null,()=>assert.fail('redundant pass'))
 assert.deepEqual(focused,await reference(task(2)))
 assert.notDeepEqual(focused.pixels,start.pixels)
 assert.deepEqual(await expose(task(1,{w:60,h:40,refocus:true})),await reference(task(1,{w:60,h:40})))
 m.offset=0;delete m.na
 assert.deepEqual(await expose(task(2,{refocus:true})),start)
 assert.deepEqual(calls,before)

 m.angle+=21
 const relit=await expose(task(2,{refocus:true}))
 assert.deepEqual(relit,await reference(task(2)))
 assert.notDeepEqual(relit.pixels,start.pixels)
 assert.equal(calls.microBuild,before.microBuild)
 assert(calls.microFilm>before.microFilm)
 const n=calls.microFilm
 assert.deepEqual(await expose(task(3,{refocus:true}),undefined,async()=>{}),relit)
 assert(calls.microFilm>n,'capture must trace independently')

 const previous=task(2)
 move(m,.5)
 live=true
 const aborted=await expose(task(2),()=>live,async()=>{live=false})
 assert.deepEqual(aborted,{cancelled:true})
 const interrupted=calls.microBuild
 assert(interrupted>before.microBuild)
 assert.deepEqual(await expose(previous),relit)
 assert(calls.microBuild>interrupted,'partial builds invalidate the previous grid')
 for(const change of [{},{pupal:true},{seed:m.seed+1},{mode:4},{time:.4}]){
   Object.assign(m,change)
   const built=calls.microBuild
   assert.deepEqual(await expose(task(2,{refocus:true})),await reference(task(2)))
   assert(calls.microBuild>built)
 }
 console.log(file,'Refocus, relighting, capture and interrupted or changed grids verified.')
}
