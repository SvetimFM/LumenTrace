// A finder without a page. The test holds its clock, and the depth queries
// are answered by the look it is given: an analytic stage or the kernel.
import {readFileSync as read} from 'node:fs'
import {autofocus} from '../dist/autofocus.js'
import {posed} from '../dist/darkroom.js'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {tagActor,tagBed,tagInstance} from '../dist/actor-id.js'

export const W=900,H=600
export async function finder(scene,{look,delay=30,options={}}){
 let t=0,count=0
 const due=[],flush=()=>new Promise(setImmediate)
 const later=(f,ms)=>{due.push({at:t+ms,n:++count,f});return count}
 const trace=[],asked=[]
 const world={scene,delay,fail:0,hang:0,trace,asked}
 const room={
   shown:null,
   pick(x,y,deadline,spot,gate={}){
     asked.push({t,x,y,surface:!!gate.surface,idle:!!gate.idle})
     if(world.fail>0){world.fail--;return Promise.resolve(null)}
     if(world.hang>0){world.hang--;return new Promise(()=>{})}
     const from=structuredClone(world.scene),hit=look(from,x,y,!!gate.surface,gate)
     Object.defineProperty(hit,'observation',{value:{scene:()=>from}})
     return new Promise(done=>later(()=>done(hit),world.delay))
   },
   update(s){show(s)}
 }
 // What the finder draws: the distance on the lens at this moment.
 const show=s=>trace.push({t,focus:room.shown?.scene===s?room.shown.focus:s.focus,goal:s.focus,lens:s.lens})
 const paint=()=>{af.frame(world.scene);show(world.scene)}
 const af=autofocus({room,current:()=>world.scene,near:()=>.2,paint,
   view:()=>({w:W,h:H,whole:{left:0,top:0,width:W,height:H}}),
   ready:()=>!world.busy,yields:s=>!!s.inspect,
   now:()=>t,later,frameLoop:f=>later(f,16),...options})
 async function run(ms){
   const end=t+ms
   for(;;){
     due.sort((a,b)=>a.at-b.at||a.n-b.n)
     if(!due.length||due[0].at>end)break
     const next=due.shift()
     t=Math.max(t,next.at);next.f();await flush()
   }
   t=end;await flush()
 }
 // A movement of the hand: one change and one picture every 16 ms.
 async function move(ms,change){
   for(let k=1,n=Math.ceil(ms/16);k<=n;k++){change(world.scene,k/n);paint();await run(16)}
 }
 const tap=async(x,y,o)=>{
   const hit=await Promise.race([af.aim(x*W,y*H,o),run(5000).then(()=>null)])
   if(hit){af.choose(world.scene,hit,{x:x*W,y:y*H});paint()}
   return hit
 }
 paint()
 await run(0)
 Object.defineProperties(world,{now:{get:()=>t},book:{get:()=>af.book(world.scene)}})
 return Object.assign(world,{af,room,run,move,tap,paint,look,later})
}
// What a ray of the shipped kernel meets, with all that the darkroom adds.
export function kernel(city){
 const e=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin')
 return (s,x,y,surface=false,gate={})=>{
   const {geometry,dynamic,params}=sceneFrame(s,{city,side:W,aspect:W/H})
   e.upload(geometry,dynamic,atlas);e.set(posed(gate,params)??params)
   const hit=e.pick(x,y,W,H,surface),[bed,leaf,solid]=[12,26,27].map(i=>e.pixels[i])
   tagInstance(geometry,hit,solid);tagActor(dynamic,hit,leaf);tagBed(geometry?.patches,hit,bed)
   return hit
 }
}
