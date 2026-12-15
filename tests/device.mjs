// Automatic budgets, strip cancellation, high-DPI motion and camera queues.
import assert from 'node:assert/strict'
import {deviceProfile,cpuFilm,stripHeight} from '../dist/device.js'
import {dimensions} from '../dist/transport.js'
import {resolveChecker} from '../dist/antialias.js'
import {Darkroom,nativeSide} from '../dist/darkroom.js'
import {resolution} from '../dist/exposure.js'
import {generate} from '../dist/world.js'

const phone=deviceProfile({hardwareConcurrency:4,deviceMemory:2},{width:390,height:844},true)
const tablet=deviceProfile({hardwareConcurrency:8,maxTouchPoints:5},{width:1024,height:768},false)
const notebook=deviceProfile({hardwareConcurrency:4,deviceMemory:4},{},false)
const tower=deviceProfile({hardwareConcurrency:16,deviceMemory:8},{},false)
assert.equal(deviceProfile({hardwareConcurrency:1},{},false).workers,1)
assert.equal(deviceProfile({hardwareConcurrency:8},{width:844,height:390},true).workers,3)
assert.deepEqual([phone,tablet,notebook,tower].map(d=>[d.tier,d.workers]),[
  ['compact',2],['balanced',4],['balanced',3],['desktop',6]
])
for(const d of [phone,tablet,notebook,tower]){
 for(const [width,height,dpr] of [[390,844,3],[1024,768,2],[4096,2160,2],[217,160,1],[1,32768,8]]){
   const native=nativeSide(width,height,dpr)
   for(const fast of [false,true]){
     const {area}=cpuFilm(d,fast)
     const side=nativeSide(width,height,dpr,area)
     const [w,h]=dimensions(width/height,side)
     assert(w*h<=area&&side<=native)
     const cheap=stripHeight(w,h,d.workers,.00001),slow=stripHeight(w,h,d.workers,.04)
     assert(slow>=1&&slow<=cheap&&cheap<=58&&w*cheap<=24576)
   }
 }
}

// Horizontal-only filling used to break vertical contours on alternating
// rows. Exercise even and odd widths, both directions and all color channels.
for(const w of [14,15])for(const vertical of [true,false]){
 const h=12,rgb=new Float32Array(w*h*3),reference=rgb.slice()
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<3;c++){
   const p=3*(y*w+x)+c
   reference[p]=(vertical?x:y)<7?c:10-c
   if((x+y)%2===0)rgb[p]=reference[p]
 }
 resolveChecker(rgb,w,h)
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)for(let c=0;c<3;c++){
   const p=3*(y*w+x)+c
   assert.equal(rgb[p],reference[p])
 }
}

globalThis.devicePixelRatio=3
const canvas={clientWidth:390,clientHeight:844,getContext:()=>({})}
const cpu=new Darkroom(canvas,()=>{})
Object.assign(cpu,{backend:'cpu',profile:phone,detail:'detail',live:{hidden:true},start(){}})
const scene=generate(0,106)
cpu.update(scene)
const area=room=>dimensions(room.aspect,room.full).reduce((w,h)=>w*h)
assert(area(cpu)<=cpuFilm(phone).area)
assert.equal(resolution(cpu,{}).side,1280)
assert.deepEqual([resolution(cpu,{side:3840,n:32}).side,resolution(cpu,{side:3840,n:32}).n],[3840,32])
cpu.detail='native'
cpu.update(scene)
assert.equal(area(cpu),1170*2532)
assert.equal(cpu.autoSamples,Infinity)

// Hold one submission while the camera is changed repeatedly. New scene
// packing happens once, just before the second live dispatch.
const gpu=new Darkroom(canvas,()=>{})
let release,retired=0
const seen=[]
Object.assign(gpu,{profile:phone,detail:'detail',live:{hidden:true},temporal:true,
 camera:{set(params){this.params=params},prepare(){return {params:this.params}}},
 gpu:{canPresent:true,capacity:3840*2160,previewCapacity:2**20,
   releaseFilm(){retired++},
   async live(g,d,p,w,h,s){
     seen.push([s.yaw,w,h])
     if(seen.length===1)await new Promise(resolve=>release=resolve)
   }
 }})
gpu.update(scene,true)
assert(area(gpu)<=2**20)
for(let i=0;i<64;i++){
 scene.yaw=(i+1)*.001
 gpu.update(scene,true)
}
assert.equal(gpu.rev,1)
release()
await new Promise(ok=>setImmediate(ok))
assert.equal(gpu.rev,2)
assert.equal(seen.length,2)
assert.equal(seen[1][0],scene.yaw)
gpu.detail='native'
gpu.update(scene,true)
await new Promise(ok=>setImmediate(ok))
assert.deepEqual(seen.at(-1).slice(1),[1170,2532])
gpu.cover()
assert.equal(retired,1)
console.log('High-DPI budgets, strip bounds, edge reconstruction, export size, Native and latest input passed.')
