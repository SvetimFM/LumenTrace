// A wind gust and a transfer to the next flower must move every selected
// surface with the solver. Compare a district view and the same local lens.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine,generate,filmScale} from '../dist/world.js'
import {advanceGarden} from '../dist/plant-motion.js'
import {frameBasis,lensCentre,toDistrict} from '../dist/spatial.js'
import {subjectBase} from '../dist/subjects.js'
import {pollinatorPose} from '../dist/garden.js'
import {addressHit,resolveSite} from '../dist/surface-site.js'
import {startDetail,selection,refreshAnchor,setField} from '../dist/inspection.js'
import {linkTo,restoreLink} from '../dist/share.js'

const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const {g,study,patch,frame,city}=waterfrontView({focus:.37,lens:100})
const atlas=read('dist/type.bin'),w=640,h=360
const dist=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]))
const targets=new Map()
function cast(s){
 const {params,geometry,dynamic}=sceneFrame(s,{city,side:w,aspect:w/h})
 lens.upload(geometry,dynamic,atlas);lens.set(params)
 return (x,y)=>{
   const hit=lens.pick(x,y,w,h),bed=lens.pixels[12]
   if(bed!==-1)hit.patch=geometry.patches[bed]
   if(bed>0)hit.parent=geometry.patches[0]
   return hit
 }
}
const local=cast(study)
const base=subjectBase(study)
const worker=s=>pollinatorPose(base,s.blooms.points,s.time)
const start=worker(study)
for(let y=4;y<h;y+=4)for(let x=7;x<w;x+=4){
 const hit=local(x,y),type=hit[5]
 if(hit.patch?.id!==patch.id||![31,32,33,36,39].includes(type))continue
 const p=Array.from(hit.slice(2,5))
 const key=type===32&&dist(start,p)<.01?'bee':type===31?'petal':type===32?'pollen':type===33?'stem':type===36?'eye':'sepal'
 if(!targets.has(key))targets.set(key,{x,y,hit,site:addressHit(study,hit)})
}
console.log([...targets.keys()])
assert(targets.has('bee')&&targets.has('petal'))
const errors=[]
for(const [name,{x,y,hit,site}] of targets){
 const streetHit=cast(g)(x,y)
 const native=addressHit(g,streetHit)
 const s=structuredClone(study)
 const t=structuredClone(g)
 const film=s=>{
   const {geometry,dynamic,params}=sceneFrame(s,{city,side:w,aspect:w/h})
   lens.upload(geometry,dynamic,atlas);lens.set(params)
   return lens.batch(64,36,0,36,0,4)
 }
 const initial=resolveSite(s,site)
 const gate={x,y,w,h}
 assert(startDetail(s,selection(hit),undefined,gate))
 assert(startDetail(t,selection(streetHit),undefined,gate))
 const reload=()=>{
   const link=linkTo(s,'https://example.test/')
   const copy=link&&restoreLink(study,new URL(link).hash)
   if(copy?.inspect?.site?.id!==site.id){errors.push(name+' link');return}
   refreshAnchor(copy)
   const px=w*dist(copy.inspect.point,s.inspect.point)/s.inspect.field
   if(px>1)errors.push(name+' reload drift '+px+' px')
   const a=film(s),b=film(copy)
   if(!a.every((v,i)=>v===b[i]))errors.push(name+' link film')
 }
 setField(s,20e-6)
 reload()
 let motion=0,worst=0,drift=0,peak=0
 for(const time of [.4,1.1,2.8,3.6,.17,0]){
   advanceGarden(s,time,undefined,patch);t.time=time
   refreshAnchor(s);refreshAnchor(t)
   const q=resolveSite(s,site)
   motion=Math.max(motion,dist(q,initial))
   if(time===0)assert(dist(q,initial)<1e-7)
   for(const field of [.035,.002,.00002]){
     setField(s,field);setField(t,field)
     const [z,a,b]=frameBasis(s),eye=lensCentre(s)
     const dot=d=>d.reduce((v,c,i)=>v+c*(q[i]-eye[i]),0)
     const scale=filmScale(s,w,h)/dot(z)
     drift=Math.max(drift,Math.hypot(w/2+dot(a)*scale-x,h/2-dot(b)*scale-y))
     worst=Math.max(worst,dist(toDistrict(q,frame),resolveSite(t,native)))
     if(time===.4||time===2.8){
       const a=film(s),b=film(t)
       peak=Math.max(peak,a.reduce((m,x,i)=>m+Math.abs(x-b[i]),0)/(4*a.length))
     }
   }
   if(name==='bee'&&Math.abs(dist(q,worker(s))-dist(start,initial))>5e-7)errors.push('bee detached at '+time)
 }
 console.log(name,{motion,worst,drift,peak})
 if(peak>.002)errors.push(name+' film '+peak)
 reload()
 if(site.id!==native.id)errors.push(name+' changed address')
 if(!site.botany||motion<1e-6||worst>1e-7||drift>1)errors.push(name+' slip')

}
assert.deepEqual(errors,[])
// An unrelated garden also animates grass, wings and pollen.
const wild=generate(7,7707)
advanceGarden(wild,0)
const native=cast(wild)
const samples=new Map()
for(let y=2;y<h;y+=5)for(let x=2;x<w;x+=5){
 const hit=native(x,y)
 if(hit.part&&!samples.has(hit.part[0]))samples.set(hit.part[0],addressHit(wild,hit))
}
assert(samples.has(-1)&&samples.has(-2)&&samples.has(1))
for(const group of [-2,-1,1]){
 const s=structuredClone(wild),site=samples.get(group)
 const p=resolveSite(s,site);advanceGarden(s,2.72)
 assert(dist(p,resolveSite(s,site))>1.e-6)
}
