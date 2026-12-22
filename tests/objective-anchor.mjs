// Compare the calibrated point in the optical packet and the microscopic
// model. Exercise one large move, many small moves and a reopened link.
import assert from 'node:assert/strict'
import {readSlide,slideLink} from '../dist/matter.js'
import {edgeOf,entryField,fieldOf,minimumField,specimenKey} from '../dist/matter-depth.js'
import {selectSpecimen,specimenScene,specimenInfo,travelScale} from '../dist/specimen.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {sceneFrame} from '../dist/scene-frame.js'
const base='https://example.org/drop.html'
const errors=[]
// The transparent strip above the costal edge contains no cuticle.
const background=readSlide(base+'?slide=8&seed=8322'),untouched=structuredClone(background)
assert.equal(selectSpecimen(background,-.025,-.225,390,844),false)
assert.deepEqual(background,untouched)

for(const [mode,w,h,x,y] of [[0,640,360,.315,-.12],[6,390,844,-.19,.35],[8,640,360,.31,-.03],[8,390,844,.04,-.213],[8,390,844,.05,-.25]]){
 const initial=readSlide(base+'?slide='+mode+'&seed=8322')
 initial.anchor=[x,y]
 const entry=entryField(initial,w,h),first=fieldOf(initial,w,h)
 const ar=w/h
 function frame(m){
   return sceneFrame(specimenScene(m),{aspect:ar}).params
 }
 function projected(m){
   const p=frame(m)
   if(mode===8)return [p[1367]+p[1366]*(p[1364]*x+p[1365]*y),
     p[1368]+p[1366]*(p[1364]*y-p[1365]*x)]
   return [p[1344]+p[1346]*x,p[1345]+p[1346]*y]
 }
 const selected=projected(initial)
 let drift=0,gate=0,roundTrip=0
 const sweep=[entry*1.000002,entry*.999998,entry*.37,entry*.02,2.4,.31,.000012,minimumField]
 let anchor
 for(const count of [1,37]){
   const m=structuredClone(initial)
   for(const nm of [...sweep,...sweep.toReversed(),first]){
     const stops=Math.log2(fieldOf(m,w,h)/nm)
     for(let i=0;i<count;i++)travelScale(m,stops/count,x,y,0,0,w,h)
     assert(Math.abs(fieldOf(m,w,h)/nm-1)<1e-9)
     if(nm>=entry*.35){
       const scale=mode===8?frame(m)[1366]:frame(m)[1346]
       drift=Math.max(drift,Math.hypot(...projected(m).map((q,i)=>q-selected[i]))*Math.max(w,h)/scale)
     }
     if(!m.deep)continue
     const p=frame(m)
     gate=Math.max(gate,Math.hypot(x-p[1281],y+p[1282])*Math.max(w,h))
     const key=specimenKey(m)
     anchor??=key
     if(key!==anchor)errors.push([mode,count,nm,'key'])
     const reopen=readSlide(slideLink(m,base))
     if(!reopen||!frame(reopen).every((v,i)=>v===p[i]))errors.push([mode,count,nm,'link'])
   }
   roundTrip=Math.max(roundTrip,Math.hypot(...projected(m).map((q,i)=>q-selected[i])))
 }
 const scene=specimenScene(initial)
 scene.specimen.aspect=ar
 const sample=cameraPatch(scene,{field:2.4e-9,frameX:-.34,frameY:.04}).specimen
 const p=frame(sample)
 const reframe=Math.hypot(p[1281]+.34,p[1282]-.04)*Math.max(w,h)
 const sameId=specimenInfo(initial,ar).id===specimenInfo(sample,ar).id
 console.log({mode,w,drift,gate,roundTrip,reframe,sameId})
 if(Math.max(drift,gate,reframe)>1||roundTrip>1e-6||!sameId)errors.push([mode,'registration'])
}
assert.deepEqual(errors,[])
