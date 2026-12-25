// At equal field and pose an explicit core lock changes only the
// tracked address. A free pick between atoms must remain there. Only a
// separate, deliberate lock can select the neighbouring highlighted atom.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {readSlide,slideLink} from '../dist/matter.js'
import {specimenScene,specimenInfo,pickSpecimen,travelScale} from '../dist/specimen.js'
import {mapleProbe} from './maple-fixture.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {selection,startDetail,setField,endField} from '../dist/inspection.js'
import {sectionPick} from '../dist/surface-frame.js'
import {describeCamera} from '../dist/agent-camera.js'
import {observationLog} from '../dist/photograph.js'
const w=120,h=72,url='https://example.test/drop.html'
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const atlas=read('dist/type.bin'),maple=mapleProbe(lens,atlas)
const report=[]
for(const source of ['bark',0,1,2,3,4,5,8]){
 const slide=source!=='bark'
 const m=slide&&readSlide(url+'?slide='+source+'&seed=8322&scale=molecule')
 const current=slide?{scene:specimenScene(m)}:maple(18e-9)
 const s=current.scene
 const info=()=>slide?specimenInfo(m,w/h):describeCamera(s).site
 const field=value=>{
   if(slide)travelScale(m,Math.log2(info().field/value),0,0,0,0,w,h)
   else setField(s,value)
 }
 const pick=(x,y,core=false)=>{
   const gate={x:x*w,y:y*h,w,h,core}
   if(slide)assert(pickSpecimen(m,gate).selected)
   else assert(startDetail(s,selection(sectionPick(s,gate)),undefined,gate))
 }
 const frame=()=>{
   const {geometry,dynamic,params}=sceneFrame(slide?specimenScene(m):s,{city:current.city,aspect:w/h})
   lens.upload(geometry,dynamic,atlas);lens.set(params)
   return lens.batch(w,h,0,h,0,4).map(q=>q/4)
 }
 field(32e-9)
 const root=info()
 pick(.57,.48)
 const other=info()
 assert.equal(other.parent,root.id)
 assert(other.coreDistance>0&&other.coreDistance<5e-9,'missing core offset')
 assert.notEqual(other.id,other.core)
 const log=observationLog()
 log.add(0,{...other,secret:'no export'})
 assert(log.description().includes('"core"')&&log.description().includes('"parent"')&&!log.description().includes('no export'))
 field(endField)
 assert.equal(info().id,other.id)
 assert.equal(info().core,other.core)
 assert.notEqual(info().title,'The smallest scale measured','The point is not in a proton')
 assert.throws(()=>pick(.57,.48,true),/widen/i)
 assert.equal(info().id,other.id)
 field(32e-9)
 const initial=frame()
 pick(.57,.48,true)
 assert.equal(info().id,other.core)
 assert.equal(info().coreDistance,0)
 const after=frame()
 const mae=after.reduce((t,x,i)=>t+Math.abs(x-initial[i]),0)/after.length
 report.push([source,mae])
 assert(mae<.0001,'core lock altered the image')
 field(endField)
 assert.equal(info().id,other.core)
 assert.equal(info().title,'The smallest scale measured')
 assert(frame().some(x=>x>.1))
 if(slide)assert.deepEqual(specimenInfo(readSlide(slideLink(m,url)),w/h),info())
}
console.log('Mean linear changes',report)
