// The optical camera, legacy wing link and a mounted slide sample the
// same physical crystal. Inspect both a moving and a frozen section.
import {strict as assert} from 'node:assert'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import {waterfrontView,sitePick} from './seattle.mjs'
import {engine,develop} from '../dist/world.js'
import {selection,startDetail,setField} from '../dist/inspection.js'
import {specimenScene,specimenInfo,selectSpecimen,travelScale} from '../dist/specimen.js'
import {readSlide,slideLink} from '../dist/matter.js'
import {wingSource} from '../dist/wing-field.js'
import {focusWing} from '../dist/wing.js'
import {habitatFrame} from '../dist/roam.js'
import {wingHit,beeWing} from '../dist/continuum.js'
import {sceneFrame} from '../dist/scene-frame.js'
const {g,city}=waterfrontView({time:.4})
const hit=await sitePick(g,city,640,360,248,188)
const lineage=beeWing(habitatFrame(g,hit.patch),wingHit(hit[10],hit[11]).id)
const m=focusWing({mode:8,angle:91,seed:lineage.seed,time:g.time,continuum:lineage},hit[10],hit[11])
const mount=wingSource({...sceneFrame(g,{city,aspect:16/9}),scene:structuredClone(g),city},m)
assert(mount)
const pose={x:248,y:188,w:640,h:360}
assert(startDetail(g,selection(hit),undefined,pose))
const folder=process.argv[2],w=folder?336:96,h=w*9/16,n=folder?8:2
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const atlas=read('dist/type.bin')
const mae=(a,b)=>a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0)/a.length
function frame(s,name){
 const {params,geometry,dynamic,request}=sceneFrame(s,{city,aspect:w/h,bounces:9,instant:true})
 lens.upload(geometry,dynamic,atlas)
 lens.set(params)
 const rgb=lens.batch(w,h,0,h,0,n).map(x=>x/n)
 if(folder&&name){
   const pixels=new Uint8ClampedArray(w*h*4)
   develop(pixels,rgb,w,h,1,s)
   write(join(folder,name+'.rgba'),pixels)
 }
 return {params,rgb,request}
}
const widths=[180,35,14,8,2.4,1.4,.31,.0065,.000013,.0000026,.00000065]
const failed=[]
for(const [i,nm] of widths.entries()){
 const view=structuredClone(m)
 assert(selectSpecimen(view,0,0,w,h))
 const original=specimenInfo(view,w/h)
 travelScale(view,Math.log2(original.field*1e9/nm),0,0,0,0,w,h)
 g.time=view.time=.4+.025*(8.5+i)
 setField(g,nm*1e-9)
 const direct=frame(g,'wing-'+i)
 const attached=frame(specimenScene(view,{},mount),'mount-'+i)
 const solo=frame(specimenScene(view))
 assert.equal(direct.request.frame.site.id,attached.request.frame.site.id)
 if(nm<40){
   assert.deepEqual(attached.params.slice(1565,1576),direct.params.slice(1565,1576))
   assert.deepEqual(attached.params.slice(1565,1576),solo.params.slice(1565,1576))
 }
 assert(selectSpecimen(view,.082,-.067,w,h))
 const recalled=readSlide(slideLink(view,'https://example.test/'))
 const second=frame(specimenScene(recalled,{},mount))
 assert.equal(second.request.frame.site.parent,direct.request.frame.site.id)
 const change=mae(attached.rgb,second.rgb),device=mae(attached.rgb,solo.rgb)
 console.log(nm,change,device)
 if(change>.0001||device>.0001)failed.push([nm,change,device])
}
assert.deepEqual(failed,[])
