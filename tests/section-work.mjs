// No light passes the last opaque footprint: from 22 um down the beam forms
// the whole picture, in a drawing the section does from 450 nm. Keep the
// full district as an independent work/film oracle.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {sceneFrame,setProbe,primaryTree} from '../dist/scene-frame.js'
import {frameFor} from '../dist/light-field.js'
import {actorFrame} from '../dist/actor-frame.js'
import {streetLights} from '../dist/stage.js'
import {horizon} from '../dist/earth-render.js'
import {packColumns} from '../dist/water.js'
import {sectionOnly} from '../dist/transport.js'
import {startDetail,selection,setField} from '../dist/inspection.js'
import {sectionPick} from '../dist/surface-frame.js'
import {composeWaterfront} from './waterfront-fixture.mjs'
import {mapleProbe} from './maple-fixture.mjs'

const atlas=read('dist/type.bin'),view={w:640,h:360,x:248,y:188}
const w=64,h=36,aspect=w/h,samples=4
const map=JSON.parse(read('dist/locations/seattle.json'))
let checked=0,redundant=0
for(const kernel of ['lens','lens-scalar']){
 const module=new WebAssembly.Module(read('dist/'+kernel+'.wasm'))
 const a=engine(module),b=engine(module)
 const {g,city}=composeWaterfront(map,{time:.4})
 const p=sceneFrame(g,{city,aspect})
 a.upload(p.geometry,p.dynamic,atlas);a.set(p.params)
 const hit=a.pick(view.x,view.y,view.w,view.h)
 assert(startDetail(g,selection(hit),undefined,view))
 const bark=mapleProbe(a,atlas)
 for(const {scene:s,city:c} of [{scene:g,city},bark(.004)]){
   const id=s.inspect.site.id
   for(const [picture,last,widths] of [['probe',22000,[31000,22001,21999,12000,451,180,2.4,.00001,5e-10,23000]],
     ['model',450,[1500,450.0001,450,449.9999,180,2.4,.31,.00001,.00000065,451,12000]]])for(const nm of widths){
     s.inspect.view=picture
     setField(s,nm*1e-9)
     const frame=sceneFrame(s,{aspect,city:c,samples})
     const {geometry,dynamic,params,request}=frame
     assert.equal(request.frame.site.id,id)
     const subject=request.scene()
     const {dynamic:moving}=actorFrame(subject,c,false)
     const full=frameFor(subject,c,moving,false,1440,aspect)??(()=>{
       const params=streetLights(subject,pack(subject),c)
       const planet=horizon(subject,aspect,params)
       return {geometry:planet?{source:c.static,planet}:c.static,dynamic:moving,params}
     })()
     // Every frame of the app says where solids stand in the water. Without it a
     // ray takes the shortcut over open water, past the houses on a pier.
     packColumns(full)
     const opaque=sectionOnly(setProbe(full.params,subject))
     assert.equal(opaque,nm<=last,picture+' '+nm)
     assert.equal(sectionOnly(params),opaque)
     if(opaque){
       redundant+=(dynamic?.length||0)+(geometry?.vertices?.length||0)+(geometry?.detail?.length||0)
       assert.equal(sectionPick(subject,view).section.site.entity,s.inspect.site.entity)
     }else assert(dynamic&&geometry,'optical parent lost at '+nm)
     a.upload(primaryTree(subject,geometry),dynamic,atlas);a.set(params)
     b.upload(full.geometry,full.dynamic,atlas);b.set(full.params)
     const film=a.batch(w,h,0,h,0,samples),reference=b.batch(w,h,0,h,0,samples)
     assert(film.every((v,i)=>Number.isFinite(v)&&v===reference[i]),kernel+' '+id+' '+nm)
     if(opaque)assert.deepEqual(a.prepare(false,w,h).model,b.prepare(false,w,h).model)
     checked+=film.length
   }
 }
}
console.log({checked,redundant})
assert.equal(redundant,0,'Occluded parent geometry prepared')
