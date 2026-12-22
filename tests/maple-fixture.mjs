import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {generateField,frameField} from '../dist/field.js'
import {grove} from '../dist/journey.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {startDetail,selection,setField} from '../dist/inspection.js'

// Same region, ray, season and anchor as the public Maple grove take.
export function mapleProbe(lens,atlas){
 const key='alpine/8322/0/0',seed=8322,w=640,h=360,x=316,y=240
 attach(key,generateField('alpine',seed))
 const s=grove(frameField(street(key,'Maple grove','2026-10-18',13.5,null,false),'alpine'))
 Object.assign(s,{seed,ox:0,oz:0,wind:0,weather:.025,rain:0,time:0,wb:5400,iso:100,auto:true})
 const city=buildCity(s)
 const {geometry,dynamic,params}=sceneFrame(s,{city,aspect:w/h})
 lens.upload(geometry,dynamic,atlas);lens.set(params)
 const hit=lens.pick(x,y,w,h)
 if(selection(hit)?.name!=='Bark'||!startDetail(s,selection(hit),undefined,{x,y,w,h}))throw Error('Maple ray missed the trunk')
 const detail=buildCity(s,detailView(s,2048))
 return width=>{
   const scene=structuredClone(s)
   if(width)setField(scene,width)
   return {scene,city:width?detail:city,x,y,w,h,hit}
 }
}
