// A centred exposure and a straddling shutter use the movie time base.
// The nominal duration includes the last displayed frame. A key written
// on that outer edge must be visible, without moving the earlier keys.
import assert from 'node:assert/strict'
import {generate} from '../dist/world.js'
import {captureTrack,frameSampler} from '../dist/track.js'
import {startDetail,detailZoom} from '../dist/inspection.js'
import {lensCentre,frameBasis} from '../dist/spatial.js'

const view={width:640,height:360}
const close=(a,b,label)=>assert(Math.abs(a-b)<1e-10,label+' '+a+' expected '+b)
const s=generate(0,8322),signal=AbortSignal.timeout(10000)
for(const fps of [10,24,24000/1001]){
 const duration=2,frames=Math.round(fps*duration)
 const key=10/fps,end=(frames-1)/fps
 const plan={duration,fps,speed:.75,easing:'linear',keyframes:[
   {at:0,pan:0},{at:key,pan:75},{at:duration,pan:-15}]}
 const sample=frameSampler({base:s,film:{},room:{scene:s},signal,fps,frames,...captureTrack(s,plan,frames,view)})
 const check=(shot,i)=>{
   const a=i<=10?7.5*i:75-90*(i/fps-key)/(end-key)
   close(shot.scene.yaw,s.yaw+a*Math.PI/180,'yaw at '+i)
   close(shot.scene.time,s.time+i/fps*.75,'time at '+i)
 }
 for(const i of [10,1,0,frames-1,12,frames-1.25,9.75]){
   const shot=await sample(i)
   check(shot,i)
   if(i===10){
     for(const [j,part] of (await shot.exposureAt(.8/fps,4)).entries())
       check(await part.resolve(),i+(j-1.5)*.2)
   }
 }
 // A second channel with its own key should not change the clock.
 const pose=structuredClone(plan)
 pose.keyframes.splice(1,0,{at:5/fps,lens:60})
 const track=captureTrack(s,pose,frames,view)
 close(track.poseAt(10).yaw,s.yaw+75*Math.PI/180,'extra camera channel')
}
const [f,r]=frameBasis(s),eye=lensCentre(s)
const point=eye.map((x,i)=>x+3*f[i]+.2*r[i])
assert(startDetail(s,{name:'Off-axis test plane',point}))
detailZoom(s,0)
const field=s.inspect.field
const fps=10,frames=20
const plan={fps,duration:2,speed:0,easing:'linear',
 keyframes:[{at:1,field:6.5e-16},{at:2,field}]}
const track=captureTrack(s,plan,frames,view)
for(let i=0;i<frames;i++){
 const wanted=field*(6.5e-16/field)**(i<10?i/10:(19-i)/9)
 close(track.poseAt(i).inspect.field/wanted,1,'optical scale at '+i)
}
console.log('Movie timestamps, shutter strata, terminal pose and physical field agree')
