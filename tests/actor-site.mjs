// Follow a Seattle commuter and a moving car through an off-centre pick,
// a long exposure, eviction, a reverse seek and a change in render tier.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {engine} from '../dist/world.js'
import {tagActor} from '../dist/actor-id.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {districtVector} from '../dist/spatial.js'
import {selection,startDetail,setField,refreshAnchor} from '../dist/inspection.js'
import {addressHit,resolveSite} from '../dist/surface-site.js'
import {linkTo,restoreLink} from '../dist/share.js'

const map=JSON.parse(read('dist/locations/seattle.json'))
attach('seattle',map)
const s=street('seattle','Seattle'),atlas=read('dist/type.bin')
s.time=.87;s.rain=0
let city=buildCity(s)
moving(s,city)
const lens=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const nearest=city.population.slice().sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))
const errors=[]
// A material must be present before selection. Remove the entire
// camera packet, then perturb the independent per-leaf chart. The same
// test covers rigid cars, the trunk and a joint rotating during gait.
function grain(s,label){
 const w=72,h=42,n=2
 const error=(a,b)=>a.reduce((v,x,i)=>v+Math.abs(x-b[i]),0)/(n*a.length)
 for(const width of [.003,.00042]){
   setField(s,width)
   const {params,geometry,dynamic}=sceneFrame(s,{city,aspect:w/h,bounces:5,instant:true})
   const material=dynamic.slice()
   const render=()=>{
     lens.upload(geometry,material,atlas)
     lens.set(params)
     return lens.batch(w,h,0,h,0,n).slice()
   }
   const locked=render()
   params.fill(0,1280,1324)
   const free=render()
   const key=s.inspect.site.seed
   let touched=0
   for(let j=4+8*material[0];j<material[1];j+=4){
     if(Math.abs(material[j+3])===key){
       material[j+3]+=Math.sign(material[j+3])*315
       touched++
     }
   }
   const changed=render()
   const drift=error(free,locked),effect=error(free,changed)
   console.log(label,width,{touched,drift,effect})
   if(!(touched>0&&effect>1e-7&&drift<.002))errors.push({label,width,drift,effect})
 }
}
for(const car of [true,false]){
 const a=nearest.find(q=>!!q.car===car&&q.speed>1),distance=car?4:1.4
 const axis=car?a.angle+Math.PI*.5:a.angle
 const state={...s,yaw:axis,pitch:0,target:[a.x-distance*Math.sin(axis),car?.62:1.13,a.z-distance*Math.cos(axis)],
   rain:0,stop:16,optic:0,focus:distance,distance:0,lens:car?46:66}
 const w=640,h=360
 const pick=(quick,x=368,y=183)=>{
   const {params,geometry,dynamic}=sceneFrame(state,{city,quick,side:quick?320:1440,aspect:w/h})
   lens.upload(geometry,dynamic,atlas)
   lens.set(params)
   return lens.pick(x,y,w,h)
 }
 const hit=pick(false),home=structuredClone(state)
 console.log(a.id,car,hit[5],hit.actor)
 assert.equal(hit[5],car?10:14)
 const first=addressHit(state,hit)
 assert.equal(first.id,addressHit(state,pick(true)).id)
 startDetail(state,selection(hit),undefined,{x:368,y:183,w,h})
 grain(state,car?"vehicle":"person")
 const origin=resolveSite(state,first)
 const diff=(p,q)=>p.map((v,i)=>v-q[i])
 const relative=(p,b)=>districtVector(diff(p,[b.x,0,b.z]),-b.angle)
 const local=relative(origin,a)
 let error=0
 for(const t of [1,1.15,1.31,2.25,.87]){
   if(t===1.15){attach('seattle',structuredClone(map));city=buildCity(home)}
   state.time=t;refreshAnchor(state)
   setField(state,.002)
   const current=resolveSite(state,first)
   moving(state,city,true,320)
   const b=city.population.find(b=>b.seed===a.seed)
   assert(b)
   const q=relative(current,b)
   error=Math.max(error,Math.hypot(q[0]-local[0],q[2]-local[2]))
   const reopen=restoreLink(home,new URL(linkTo(state,'https://example.org/')).hash)
   if(reopen.inspect?.site?.id!==first.id)errors.push('actor link')
   else{
     refreshAnchor(reopen)
     if(Math.hypot(...diff(reopen.inspect.point,current))>1.e-8)errors.push('actor moved on reload')
   }
 }
 console.log('maximum local error in m',error)
 if(!first.actor||error>1e-6)errors.push(car?'car':'pedestrian')
 if(!car){
   // An articulated limb has a separate pose from the pedestrian root.
   const s={...structuredClone(home),lens:40}
   const frame=sceneFrame(s,{city,aspect:w/h})
   lens.upload(frame.geometry,frame.dynamic,atlas);lens.set(frame.params)
   let hand,px
   for(let y=150;y<h&&!hand;y+=3)for(let x=80;x<570;x+=3){
     const h0=lens.pick(x,y,w,h)
     if(h0.actor?.[0]===a.seed&&Math.abs(h0.actor[2])===6){hand=h0;px={x,y,w,h};break}
   }
   if(!hand){errors.push('missing hand');continue}
   const site=addressHit(s,hand)
   const chosen=structuredClone(s)
   startDetail(chosen,selection(hand),undefined,px)
   grain(chosen,'hand')
   const p=resolveSite(s,site)
   s.time+=.37
   const next=resolveSite(s,site)
   const body=moving(s,city)
   // Compare against the mesh independently of the tracking transform.
   // A point on the hand must lie on the actual ellipsoid, even on swing.
   let surface=Infinity
   for(let i=body[1];i<body.length;i+=16){
     const shape=body.subarray(i,i+16)
     if(shape[3]!==14||shape[9]!==Math.fround(a.seed)||shape[10]!==2)continue
     const [x,y,z]=districtVector(diff(next,shape),-Math.atan2(shape[8],shape[7]))
     const u=y*shape[15]+z*shape[14],v=z*shape[15]-y*shape[14]
     surface=Math.min(surface,Math.abs(1-Math.hypot(x/shape[4],u/shape[5],v/shape[6])))
   }
   console.log('hand surface residual',surface)
   assert(surface<.0001)
   const walker=city.population.find(b=>b.seed===a.seed)
   assert(Math.hypot(...diff(relative(next,walker),relative(p,a)))>.02)
 }
}
assert.deepEqual(errors,[])

// Retain the original joint table until the asynchronous pick returns,
// even when new limbs have entered the packet at the same leaf index.
const delayed=moving({...s,lens:85,time:1.25},city,true,3840)
function partsOf(buffer){
 const parts=[]
 for(let offset=buffer[1];offset<buffer.length;offset+=16){
   const hit={}
   tagActor(buffer,hit,offset)
   parts.push(hit.actor??hit.flight??null)
 }
 return parts
}
const picked=partsOf(delayed)
const joints=new Set(picked.filter(p=>p?.length===4&&!p[1]).map(p=>p[2]))
for(let j=-6;j<=6;j++)assert(joints.has(j))
for(const lens of [6,40,280,14])moving({...s,lens,time:1.73},city,false,3840)
assert.deepEqual(partsOf(delayed),picked)
