// Read the physical ray scale from the actual packet. A field copied
// straight from metadata cannot catch a sensor or thin-lens mismatch.
import assert from 'node:assert/strict'
import {generate,filmScale} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {selection,startDetail,setField} from '../dist/inspection.js'
import {frameBasis,lensCentre} from '../dist/spatial.js'
const failures=[]
for(const type of [0,9,13]){
 const s=Object.assign(generate(type,8322),{lens:135,optic:0,target:[.3,.4,.5],distance:1,
   focus:.37,pitch:0,yaw:0,objects:[]})
 const [z,r,u]=frameBasis(s)
 const d=.271,unit=filmScale(s,640,360)
 const point=lensCentre(s).map((v,i)=>v+d*(z[i]+(59*r[i]+24*u[i])/unit))
 assert(startDetail(s,selection([-4,d,...point,4,0,0,-1,0]),undefined,{x:379,y:156,w:640,h:360}))
 const prior=new Map()
 let worst=0,drift=0,path=0
 const widths=[.21,.034,.011,.002,.00003,3.1e-10,6.5e-16]
 for(const field of [...widths,...widths.toReversed()]){
   setField(s,field)
   if(prior.has(field))path=Math.max(path,Math.abs(s.inspect.distance/prior.get(field)-1))
   prior.set(field,s.inspect.distance)
   for(const [w,h] of [[640,360],[384,384],[390,844],[173,217]]){
     const {params:p}=sceneFrame(s,{aspect:w/h,side:Math.max(w,h)})
     const density=Math.max(Math.max(w,h)/p[45],Math.min(w,h)/p[46])*p[33]/
       (type===9||type===13?Math.max(.05,1-.001*p[33]/p[35]):1)
     const actual=s.inspect.distance*Math.max(w,h)/density
     worst=Math.max(worst,Math.abs(actual/field-1))
     if(field>.0001){
       const v=point.map((x,i)=>x-lensCentre(s)[i])
       drift=Math.max(drift,Math.hypot(v[0]*density/v[2]-59*Math.max(w,h)/640,v[1]*density/v[2]-24*Math.max(w,h)/640))
     }
   }
 }
 console.log({type,worst,drift,path})
 if(!(worst<2e-5&&drift<1&&path<1e-9))failures.push(type)
}
assert.deepEqual(failures,[])
