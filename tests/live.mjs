import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,buildCity,street,cameraTree,moving} from '../dist/streets.js'
import {readPortrait} from '../dist/subjects.js'
import {engine,pack,formats,generate} from '../dist/world.js'
import {Darkroom} from '../dist/darkroom.js'
import {walkTest} from '../dist/walk-test.js'

const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const home=street('tokyo','Shibuya','2026-06-14',20.5)
const city=buildCity(home)
for(const lens of [18,85,135]){
 const s={...home,lens},cone=cameraTree(city.static,s,formats[0],true)
 for(const turn of [-1,1]){
   const view={...s,target:[s.target[0]+3.8*turn,s.target[1]+1,s.target[2]],yaw:s.yaw+.12*turn,pitch:s.pitch+.03}
   const dyn=moving(view,city,true)
   function image(geo){
     e.upload(geo,dyn,read('dist/type.bin'));e.set(pack(view));e.render(128,80,0,80,0,0)
     return e.pixels.slice(0,128*80*3)
   }
   const a=image(city.static),b=image(cone)
   const err=a.reduce((v,x,i)=>v+Math.abs(b[i]-x),0)/a.length
   assert(err<.000001,'Conservative cone missed visible surfaces')
 }
}
globalThis.devicePixelRatio=1
// The history forgets a moving world after a pause. A busy computer must not
// decide how long the pauses of this test are, so every look at the clock
// moves it by the same small step.
let clock=performance.now()
performance.now=()=>clock+=.05
const fake={getContext:()=>({}),clientWidth:1920,clientHeight:1080}
const room=new Darkroom(fake,()=>{})
const submissions=[]
const gpu={canPresent:true,liveCaustics:true,label:'test',async live(geo,dyn,p,w,h,s,first,last,tables,done){
 if(s.type===4&&p[1026])assert(tables.gpuLight);
 submissions.push({w,h,reuse:p[1039],on:p[1033],out:p[1036]})
 done?.()
}}
Object.assign(room,{live:{hidden:true},gpu,backend:'auto',detail:'detail',temporal:true,still:1,target:60})
const frame=async (s,quick=true)=>{
 room.update(s,quick)
 await new Promise(resolve=>setImmediate(resolve))
 assert(!room.busy)
 return submissions.at(-1)
}
let first=await frame(home)
assert.deepEqual(first,{w:1440,h:810,reuse:0,on:1,out:1920})
room.gpuSpeed=1152
const next=await frame({...home,yaw:home.yaw+.01})
assert.equal(next.out,1920);assert.equal(next.reuse,1);assert.equal(next.w,1152)
assert.equal((await frame(home,false)).on,0)
// The still exposure uses another film. The next move remembers the last one.
assert.equal((await frame(home)).reuse,1)
room.detail='native'
assert.equal((await frame(home)).w,1920)
room.temporal=false
assert.equal((await frame(home)).on,0)
room.temporal=true
room.camera=e
readPortrait(read('dist/portrait.glb').buffer)
for(const type of [0,1,2,3,4,5,7,8,9,10]){
 const scene=generate(type,1101*(type+1))
 const first=await frame(scene)
 assert.equal(first.on,1);assert.equal(first.reuse,0)
 scene.yaw+=.001;scene.time+=1/60
 const second=await frame(scene)
 assert.equal(second.reuse,1,'Unexpected history reset in scene '+type)
 // A lens that follows its subject keeps the picture. One that leaves it does not.
 if(!type)assert.equal((await frame({...scene,focus:scene.focus*1.0001})).reuse,1)
 assert.equal((await frame({...scene,focus:scene.focus/2})).reuse,0)
}
await frame(home)
const prev=home.target.slice()
let now=0
globalThis.requestAnimationFrame=fn=>setImmediate(()=>fn(now+=1000/60))
globalThis.document=new EventTarget()
const mock={scene:home,geometry:city.static,renderer:()=>gpu,history:{clear(){}},
 update(s,quick){
   this.scene=s
   if(quick)this.measureFrame({now,w:1920,h:1080,size:[1920,1080]})
 }}
const controller=new AbortController()
const test=await walkTest(mock,controller.signal,()=>{})
assert(Math.abs(test.fps-60)<.01);assert.equal(mock.scene,home);assert.deepEqual(home.target,prev)
await assert.rejects(walkTest(mock,controller.signal,()=>controller.abort()),{name:'AbortError'})
assert.equal(mock.scene,home);assert.equal(mock.measureFrame,null)
console.log('Swept camera bounds, accelerated scheduler, native/temporal switching, walk measurement and cancellation passed.')

