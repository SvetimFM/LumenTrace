import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {generateField,frameField} from '../dist/field.js'
import {grove} from '../dist/journey.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {startDetail,selection,setField} from '../dist/inspection.js'

// The middle of the trunk nearest to where the public Maple grove take points. How thick a
// trunk is and which way it leans may change, so the ray looks for the bark.
function onBark(lens,w,h){
 const bark=(x,y)=>x>=0&&x<w&&selection(lens.pick(x,y,w,h))?.name==='Bark'
 for(const y of [240,220,260,200,280])for(let d=0;d<w/2;d+=2)for(const x of [316-d,316+d])if(bark(x,y)){
   let a=x,b=x
   while(bark(a-1,y))a--
   while(bark(b+1,y))b++
   // Of a twig there is too little to look at.
   if(b-a>=5)return [Math.round((a+b)/2),y]
 }
 throw Error('No trunk in the Maple grove')
}
// Same region, season and anchor as the public Maple grove take.
export function mapleProbe(lens,atlas){
 const key='alpine/8322/0/0',seed=8322,w=640,h=360
 attach(key,generateField('alpine',seed))
 const s=grove(frameField(street(key,'Maple grove','2026-10-18',13.5,null,false),'alpine'))
 Object.assign(s,{seed,ox:0,oz:0,wind:0,weather:.025,rain:0,time:0,wb:5400,iso:100,auto:true})
 const city=buildCity(s)
 const {geometry,dynamic,params}=sceneFrame(s,{city,aspect:w/h})
 lens.upload(geometry,dynamic,atlas);lens.set(params)
 const [x,y]=onBark(lens,w,h),hit=lens.pick(x,y,w,h)
 if(selection(hit)?.name!=='Bark'||!startDetail(s,selection(hit),undefined,{x,y,w,h}))throw Error('Maple ray missed the trunk')
 const detail=buildCity(s,detailView(s,2048))
 return width=>{
   const scene=structuredClone(s)
   if(width)setField(scene,width)
   return {scene,city:width?detail:city,x,y,w,h,hit}
 }
}
