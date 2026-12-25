// A photograph records the whole sensor in the body's own shape. Native
// means one pixel per photosite. The plan covers every row once in stripes
// that fit the device buffers, and a shutter keeps a single linear frame.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {formats,generate,reconstruct} from '../dist/world.js'
import {native,nativeGrid,gateRatio,frameSize,nativeFrame,frameAspect,filmAspect,wholeFrame} from '../dist/gate.js'
import {deviceProfile,photoMemory} from '../dist/device.js'
import {fixedShutter} from '../dist/shutter.js'
import {resolution,traceLinear,traceShutter} from '../dist/exposure.js'

const ratio=([w,h])=>w/h
const same=(a,b,text)=>assert(a[0]*b[1]===a[1]*b[0],text+' '+a+' against '+b)
const bodies=[
 [36,24,24,6000,4000,3,2],[23.5,15.6,26,6240,4160,3,2],[17.3,13,20,5184,3888,4,3],
 [13.2,8.8,20,5472,3648,3,2],[43.8,32.9,50,8256,6192,4,3],[36,24,40,7728,5152,3,2]]
assert.equal(formats.length,bodies.length)
for(const [sensor,[mmW,mmH,mp,w,h,a,b]] of bodies.entries()){
 const s={sensor}
 // The older columns also set framing, noise and pixel pitch.
 assert.deepEqual(formats[sensor].slice(1,4),[mmW,mmH,mp])
 assert.deepEqual(nativeGrid(s),[w,h]);assert.deepEqual(nativeGrid(s,true),[h,w])
 assert.deepEqual(gateRatio(s),[a,b]);assert.deepEqual(gateRatio(s,true),[b,a])
 assert(Math.abs(w*h/1e6/mp-1)<.03,'grid and megapixels disagree')
 for(const upright of [false,true]){
   const shape=gateRatio(s,upright),held=ratio(shape)
   // Any laid out size: CSS rounds it, the frame stays exact.
   for(let side=120;side<2700;side+=7){
     const box=held>=1?[side,Math.round(side/held)]:[Math.round(side*held),side]
     assert.equal(filmAspect(s,...box),held)
     const size=frameSize(s,held,side)
     same(size,shape,'frame')
     assert(Math.max(...size)<=side&&Math.max(...size)>side-2*Math.max(...shape))
     assert(size.every(n=>n%2===0),'an unfinished colour cell')
   }
   // A filled window shows part of the frame. The shutter has all of it.
   for(const [W,H] of upright?[[390,700],[700,720]]:[[1600,560],[900,850]]){
     const whole=wholeFrame(s,W,H)
     assert.equal(whole.width/whole.height,held)
     assert(Math.abs(Math.max(whole.width,whole.height)-Math.max(W,H))<1e-9,'the long edge moved')
     assert(Math.abs(whole.left*2+whole.width-W)<1e-9&&Math.abs(whole.top*2+whole.height-H)<1e-9,'off centre')
     assert.equal(frameAspect(s,W/H),held)
   }
   assert.deepEqual(nativeFrame(s,held),nativeGrid(s,upright))
   for(const bytes of [96e6,288*2**20,768*2**20]){
     const size=nativeFrame(s,held,{bytes}),area=size[0]*size[1]
     same(size,shape,'reduced frame')
     assert(area*28<=bytes)
     const n=size[0]/shape[0]/2+1
     assert(size[0]===nativeGrid(s,upright)[0]||4*n*n*shape[0]*shape[1]*28>bytes,'a larger frame also fits')
   }
 }
}
// The automatic size follows the scene and the processor. A photograph taken
// through a small finder is as large as one taken through a big one.
for(const [scene,geometry,detail,size] of [[{type:6},true,'detail',[1278,852]],[{type:7},true,'detail',[1050,700]],
  [{type:7},true,'fast',[768,512]],[{type:0},null,'detail',[1278,852]]])for(const finder of [320,516,1240,2880]){
 const room={backend:'cpu',scene:{...scene,sensor:0,shutter:.01},geometry,detail,aspect:1.5,photoSide:finder,full:finder}
 assert.deepEqual(resolution(room,{side:0,n:0}).size,size,'Auto changes with a finder of '+finder)
 assert.deepEqual(resolution(room,{side:640,n:0}).size,[636,424])
}
assert.equal(filmAspect({sensor:0},1600,900),16/9)
assert.equal(filmAspect({sensor:2},1500,1000),1.5)

// A browser keeps its canvas limit for the whole visit, so this half of
// the test has a process of its own.
const pixels=n=>()=>({width:0,height:0,getContext(){
 return {fillRect:()=>{},getImageData:()=>({data:[this.width*this.height<=n?255:0]})}
}})
if(process.argv[2]==='limits'){
 globalThis.document={createElement:pixels(2**23)}
 const room={backend:'cpu',aspect:1.5,scene:{type:0,sensor:3,shutter:0}}
 const canvas=resolution(room,{side:native}).size
 same(canvas,[3,2],'canvas');assert(canvas[0]*canvas[1]<=2**23&&canvas[0]>3500,'canvas '+canvas)
 room.profile=deviceProfile({hardwareConcurrency:4,deviceMemory:2},{},true)
 room.aspect=2/3
 document.createElement=pixels(2**28)
 const phone=resolution(room,{side:native}).size
 same(phone,[2,3],'phone');assert(phone[0]*phone[1]*28<=photoMemory(room.profile)&&phone[1]>3500,'phone '+phone)
 console.log('  canvas of 8.4 MP',canvas.join('×'),'· phone with 2 GB',phone.join('×'))
 process.exit()
}
console.log(execFileSync(process.execPath,[fileURLToPath(import.meta.url),'limits'],{encoding:'utf8'}).trimEnd())

const scene=generate(0,8322),signal=AbortSignal.timeout(240000)
const room=await nodeRoom(scene,96,64,1)
try{
 document.createElement=pixels(2**26)
 const plans=[]
 let longest=0
 for(const [sensor,[,,,W,H]] of bodies.entries())for(const upright of [false,true]){
   const s={...scene,sensor},aspect=upright?H/W:W/H,expected=upright?[H,W]:[W,H]
   room.scene=s;room.aspect=aspect;room.profile=null
   // Fewer than 32 samples need a filtered row on either side.
   for(const gpu of [true,false])for(const n of sensor===0||sensor===4?[4,64]:gpu?[64]:[]){
     const seen=new Uint8Array(expected[1]),stripes=[]
     room.backend=gpu?'auto':'cpu';room.photoFailed=false
     room.gpu=gpu?{label:'Plan',async photo(){return {
       async band(w,h,top,rows,count,progress){
         stripes.push(w*rows);assert(top>=0&&top+rows<=h)
         progress(w*rows*count)
         return new Float32Array(w*rows*3)
       },dispose(){}}}}:null
     // The worker graph takes over below, one message per few rows.
     const spec=resolution(room,{side:native,n})
     assert.equal(spec.gpu,gpu);assert.deepEqual(spec.size,expected)
     const sum={open:()=>null,add(band,i,j,end,count){
       assert.equal(i%(expected[0]*3),0);assert.equal(j%(expected[0]*3),0);assert.equal(count,n)
       for(let y=j/(expected[0]*3);y<end/(expected[0]*3);y++)seen[y]++
     }}
     const request=room.request
     if(!gpu)room.request=async(worker,task)=>{
       if(task.w!==expected[0])return request.call(room,worker,task)
       stripes.push(task.w*task.rows)
       return {pixels:new Float32Array(task.w*task.rows*3)}
     }
     if(gpu||n===4)await traceLinear(room,{side:native,n,bounces:2},signal,()=>{},{scene:s,spec,sum})
     else seen.fill(1)
     room.request=request
     assert(seen.every(v=>v===1),'rows are missing or exposed twice')
     longest=Math.max(longest,...stripes)
     assert(stripes.every(area=>area<=(gpu?262144:131072)),'a stripe exceeds the film buffer')
     if(gpu&&n===64)plans.push([formats[sensor][0]+(upright?' upright':''),expected.join('×'),stripes.length])
   }
 }
 console.log('Native plans, GPU stripes');for(const p of plans)console.log(' ',...p)
 console.log('  longest stripe',longest,'pixels')

 // The filter in place of the whole linear frame, bit for bit.
 const w=30,h=20,noise=Float32Array.from({length:w*h*3},(_,i)=>Math.abs(Math.sin(i*12.9898)*43758.5453%1)*8)
 for(const s of [{type:0,disp:0},{type:1},{type:3,disp:1}])for(const n of [1,2,8,31,64]){
   const reference=reconstruct(noise.slice(),w,h,n,s),place=noise.slice()
   assert.deepEqual(reconstruct(place,w,h,n,s,place),reference)
 }

 // One sum for all instants of a shutter equals whole frames added up.
 const moving={...scene,shutter:.125,time:.75}
 room.scene=moving;room.aspect=1.5
 const choice={side:96,n:6,bounces:4},spec=resolution(room,choice,moving)
 same(spec.size,[3,2],'shutter')
 const cells=spec.size[0]*spec.size[1]*3,reference=new Float32Array(cells)
 const parts=fixedShutter(moving,moving,choice.n)
 assert(parts.length>1)
 for(const {count,first,resolve,...part} of parts){
   const {linear}=await traceLinear(room,choice,signal,()=>{},{scene:moving,...part,first,count,...(resolve?await resolve():{}),spec,unfiltered:true})
   for(let i=0;i<cells;i++)reference[i]+=count*linear[i]
 }
 const expected=reconstruct(reference,...spec.size,choice.n,moving).map(v=>v/choice.n)
 const shot=await traceShutter(room,choice,signal,()=>{},{scene:moving})
 assert.deepEqual(shot.linear,expected,'the shared sum changed a picture')
 // Count linear frames in a picture of several stripes. Every instant
 // used to keep one of its own, next to a sum and a filtered copy.
 room.backend='auto';room.photoFailed=false
 room.gpu={label:'Plan',async photo(){return {async band(w,h,top,rows){return new Plain(w*rows*3)},dispose(){}}}}
 const Plain=Float32Array,large={side:1200,n:6,bounces:2},[W,H]=resolution(room,large).size
 let frames=0
 globalThis.Float32Array=class Float32Array extends Plain{constructor(...a){super(...a);if(this.length>=W*H*3)frames++}}
 try{await traceShutter(room,large,signal,()=>{},{scene:moving})}
 finally{globalThis.Float32Array=Plain}
 assert.equal(frames,1,frames+' linear frames for '+parts.length+' instants')
 console.log(parts.length+' instants in',frames,'linear frame, equal to separate frames')
}finally{await closeRoom()}
