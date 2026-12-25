// Resolve every centre of the public take without encoding. Commands and
// the expected trajectory below are independent of track.js interpolation.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {openTake} from './waterfront-take-fixture.mjs'
import {captureTrack,frameSampler} from '../dist/track.js'
import {observe} from '../dist/observation.js'
import {frameBasis} from '../dist/spatial.js'
import {scaleInfo} from '../dist/matter-depth.js'

const {pose,plan,width,height,fps,keyframes,speed,aspect,count,gate,signal,origin,base,room,close}=await openTake()
const {id,field:initial,x,y}=JSON.parse(readFileSync('tests/waterfront-expected.json'))
const pick=keyframes.find(k=>k.track)
assert.equal(pick.track.x,x/640)
assert.equal(pick.track.y,y/360)
const widthKeys=[{at:pick.at,field:initial},...keyframes.filter(k=>k.field>0)]
const altitudeKeys=keyframes.filter(k=>k.altitude||k.position).map(k=>({at:k.at,y:k.altitude??k.position[1],orbital:k.altitude!=null}))
function segment(keys,t){
 const index=keys.findIndex(k=>k.at>t+1e-12)
 if(index<0)return [keys.at(-1),keys.at(-1),0]
 const a=keys[index-1],b=keys[index]
 return [a,b,(t-a.at)/(Math.min(b.at,(count-1)/fps)-a.at)]
}
// Before the off-axis lock, the commanded field is the long edge at
// the commanded focus plane. Full frame landscape uses 36 mm. Compare
// both physical lens channels independently at the actual shutter time.
const approachChannels=['focus','lens'].map(k=>keyframes.filter(f=>f.at<=pick.at&&f[k]!=null))
function approachField(t){
 const [focus,lens]=approachChannels.map((keys,i)=>{
   const [a,b,u]=segment(keys,t)
   // The rack focus advances uniformly in dioptres.
   if(!i)return a.focus*b.focus/((1-u)*b.focus+u*a.focus)
   return a.lens+u*(b.lens-a.lens)
 })
 return 36*focus/lens
}
const make=(view=gate)=>frameSampler({room,base,film:{ground:{city:null},side:Math.max(view.width,view.height)},
 signal,frames:count,fps,...captureTrack(base,plan,count,view,origin)})
const step=make(),log=[],models=new Set()
let fieldError=0,eyeError=0,px=0
const dot=(x,y)=>x.reduce((s,p,j)=>s+p*y[j],0)
try{
 for(let i=0;i<count;i++){
   const t=i/fps,{scene:s}=await step(i),{frame}=observe(s,{aspect})
   const row={i,t,time:s.time,type:s.type,eye:frame.camera.eye,f:frame.camera.lens,focus:frame.camera.focus,pitch:s.pitch,yaw:s.yaw}
   assert(Math.abs(s.time-pose.time-t*speed)<1e-10,'shutter time '+i)
   if(t>=pick.at){
     const [a,b,u]=segment(widthKeys,t),want=a.field*(b.field/a.field)**u
     row.field=frame.field;row.want=want;row.id=frame.site?.id
     assert.equal(row.id,id,'wing at '+i)
     fieldError=Math.max(fieldError,Math.abs(frame.field/want-1))
     if(s.inspect){
       const model=scaleInfo(s.inspect)
       row.level=model.level
       models.add(model.title)
       const d=s.inspect,{base}=d
       row.point=d.point
       if(frame.field>1e-7){
         const [,r,v]=frameBasis(s)
         const arm=row.point.map((x,j)=>x-row.eye[j])
         const dx=dot(r,arm)/frame.field-base.u-(d.panX||0),dy=dot(v,arm)/frame.field-base.v-(d.panY||0)
         row.pixel=Math.hypot(dx,dy)*width
         px=Math.max(px,row.pixel)
       }
     }
   }else{
     assert.equal(frame.site,null)
     row.field=frame.field;row.want=approachField(t)
     fieldError=Math.max(fieldError,Math.abs(row.field/row.want-1))
     const [a,b,u]=segment(altitudeKeys,t)
     const y=a.orbital?a.y*(b.y/a.y)**u:a.y+(b.y-a.y)*u
     eyeError=Math.max(eyeError,Math.abs(row.eye[1]/y-1))
   }
   log.push(row)
 }
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(log))
 const retry=make({width:224,height:126})
 for(const i of [Math.round(fps*35),0,count-1,fps*9,fps*16,fps*14,217]){
   const {scene:s}=await retry(i),{frame}=observe(s,{aspect})
   assert.deepEqual(frame.camera.eye,log[i].eye)
   assert.equal(frame.site?.id,log[i].id)
 }
 // Probe both sides of acquisition in the very same exposure. Also
 // sample every key and representation change, including the pullback.
 const crossings=new Set([...keyframes.map(k=>Math.min(count-1,Math.round(fps*k.at))),
   ...log.filter((x,i)=>i&&(log[i-1].level!==x.level||log[i-1].type!==x.type)).map(x=>x.i)])
 let probes=0
 for(const i of [...crossings].sort((a,b)=>a-b)){
   const film=await step(i),n=plan.samples
   const strata=await film.exposureAt(pose.shutter,n)
   assert.equal(strata.length,n)
   const times=[]
   for(const part of strata){
     const {scene}=part.resolve?await part.resolve():film
     const t=(scene.time-pose.time)/speed
     times.push(t)
     const {frame}=observe(scene,{aspect})
     if(t>=pick.at){
       const [a,b,u]=segment(widthKeys,t)
       const want=a.field*(b.field/a.field)**u
       assert.equal(frame.site.id,id,'subsample hit changed at '+t)
       assert(Math.abs(frame.field/want-1)<1e-9,'subsample scale at '+t)
     }else{
       assert.equal(frame.site,null,'early hit at '+t)
       const e=Math.abs(frame.field/approachField(t)-1)
       assert(e<1e-9,'approach scale at '+t+': '+frame.field+' vs '+approachField(t))
     }
     probes++
   }
   times.sort((a,b)=>a-b)
   for(let k=0;k<n;k++){
     const commanded=i/fps+((k+.5)/n-.5)*pose.shutter
     const clamped=Math.min((count-1)/fps,Math.max(0,commanded))
     assert(Math.abs(times[k]-clamped)<1e-10,'wrong physical shutter time at '+i)
   }
 }
 console.log({count,id,fieldError,eyeError,px,probes,models:[...models]})
 assert(fieldError<1e-9&&eyeError<1e-9&&px<=1)
 // The quarks are a stop on the way now, so this width passes through
 // an exponential and carries its rounding.
 assert(log.some(a=>Math.abs(a.field/6.5e-16-1)<1e-12))
}finally{await close()}
