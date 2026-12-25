// One place at any field width, for every test of the probes: a slide, bark
// and a ball of gold in the open, and the wing of a bee in a garden.
import {readSlide} from '../dist/matter.js'
import {specimenScene} from '../dist/specimen.js'
import {edgeOf,entryField} from '../dist/matter-depth.js'
import {startDetail,selection,setField} from '../dist/inspection.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {forestProbe,inspectFrame} from './inspection-fixture.mjs'

export function slideAt(kind,metres,{material,view,w=48,h=32}={}){
 const m=readSlide('https://example.test/?slide='+kind+'&seed=8322'+(material==null?'':'&material='+material))
 const nm=metres*1e9,entry=entryField(m,w,h),edge=edgeOf(m)
 const s={...m,z:nm<entry?edge:edge-Math.log2(nm/entry)}
 if(nm<entry)s.deep={entry,nm,x:0,y:0}
 else delete s.deep
 if(view)s.view=view
 return {scene:specimenScene(s)}
}
export async function placeAt(name,camera,atlas){
 const at=(s,city)=>(metres,{view,material}={})=>{
   const scene=structuredClone(s)
   setField(scene,metres)
   if(view)scene.inspect.view=view
   if(material!=null)scene.inspect.site.material=material
   return {scene,city}
 }
 if(name==='wing'){
   const {waterfrontView}=await import('./seattle.mjs')
   const {g,city}=waterfrontView(),f=sceneFrame(g,{city,aspect:16/9,side:640})
   camera.upload(f.geometry,f.dynamic,atlas);camera.set(f.params)
   const hit=camera.pick(254,174,640,360)
   hit.patch=f.geometry.patches[camera.pixels[12]]
   if(!startDetail(g,selection(hit),undefined,{x:254,y:174,w:640,h:360}))throw Error('Missed the wing')
   return at(g,city)
 }
 const gold=name==='gold',[x,y]=gold?[350,180]:[355,130]
 const s=(await forestProbe())(gold?'Object':'Bark'),{city}=inspectFrame(camera,atlas,s)
 if(!startDetail(s,selection(camera.pick(x,y,700,360)),undefined,{x,y,w:700,h:360}))throw Error('Missed the '+name)
 return at(s,city)
}
