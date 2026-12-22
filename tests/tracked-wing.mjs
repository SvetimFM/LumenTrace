import assert from 'node:assert/strict'
import {waterfrontView,sitePick} from './seattle.mjs'
import {addressHit,resolveSite} from '../dist/surface-site.js'
import {toDistrict,frameBasis,lensCentre} from '../dist/spatial.js'
import {startDetail,selection,refreshAnchor,setField} from '../dist/inspection.js'
import {filmScale} from '../dist/world.js'
import {seedBlooms} from '../dist/seasons.js'
import {subjectBase} from '../dist/subjects.js'
import {sceneFrame} from '../dist/scene-frame.js'
const {g,city,study,patch,frame}=waterfrontView()
const w=640,h=360,x=254,y=174
const a=await sitePick(g,city,w,h,x,y),b=await sitePick(study,city,w,h,x,y)
assert(a&&b)
const p=addressHit(g,a),q=addressHit(study,b)
assert.equal(p.id,q.id,'district and planting must identify the same wing')
assert.equal(p.seed,q.seed)
assert.equal(p.wing,-1)
assert.equal(p.material,4)
assert.deepEqual(p.uv,q.uv)
startDetail(g,selection(a),undefined,{x,y,w,h})
startDetail(study,selection(b),undefined,{x,y,w,h})
let error=0,offset=0
for(const time of [0,.12,1.9,2.23,2.56,2.75,3.7,1.1,0]){
 g.time=study.time=time
 seedBlooms(study,subjectBase(study),patch)
 for(const field of [.024,.004,.001,.000008,.0000000003,6.5e-16,.00001,.02]){
   for(const s of [g,study]){
     setField(s,field);refreshAnchor(s)
     assert.equal(s.inspect.site.id,p.id)
     const [axis,r,u]=frameBasis(s),eye=lensCentre(s)
     const project=v=>s.inspect.point.reduce((k,x,i)=>k+(x-eye[i])*v[i],0)
     if(field>1e-10){
       const k=filmScale(s,w,h)/project(axis)
       error=Math.max(error,Math.hypot(x-w*.5-k*project(r),y-h*.5+k*project(u)))
     }
   }
   const point=toDistrict(resolveSite(study,q),frame)
   offset=Math.max(offset,Math.hypot(...resolveSite(g,p).map((v,i)=>v-point[i])))
 }
 const packed=sceneFrame(g,{city,aspect:w/h,side:640})
 assert(packed.geometry.patches?.some(a=>a.id===patch.id))
 assert.equal(packed.params[1312],38)
}
assert(offset<5e-9,'local world mismatch in metres '+offset)
assert(error<=1,'projected drift '+error)
console.log({site:p.id,wing:p.wing,offset,error})
