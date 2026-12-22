import {surveyRegions} from './stream.js?v=2dd5bd0e76d4'
import {places,attach} from './streets.js?v=2dd5bd0e76d4'
import {frameBasis} from './spatial.js?v=2dd5bd0e76d4'
// Resolve only the necessary coverage. Preview, final shutter and
// automation use identical tangent planes and the same data sources.
import {orbitView,eyeFromSite,surveyPose,conditions} from './earth-navigation.js?v=2dd5bd0e76d4'
import {ceiling,terrestrial,orbitProgress,flightGate} from './earth-flight.js?v=2dd5bd0e76d4'
import {geographic} from './geographic.js?v=2dd5bd0e76d4'
import {earthScene} from './earth-render.js?v=2dd5bd0e76d4'
import {here} from './continuum.js?v=2dd5bd0e76d4'
import {groundPoint} from './roam.js?v=2dd5bd0e76d4'
import {filmScale} from './world.js?v=2dd5bd0e76d4'
import {groundScene} from './orbit-site.js?v=2dd5bd0e76d4'


export const spherical=s=>terrestrial(s)&&s.target[1]>=ceiling
// Preserve the whole chief ray when the local camera leaves the
// survey. Rebase the eye on the curved surface, never the site itself.
export function trackedView(s,width,height,state){
 const d=s.inspect,f=filmScale(s,width,height)
 const shift=[0,0]
 let h=s.target[1],eye,axes,surveyFrame
 if(d?.site&&h>d.point[1]){
   const pin=groundPoint({...s,target:d.point})
   const c=Math.cos(s.yaw),b=Math.sin(s.yaw)
   // The high-altitude lens can have a shifted principal point. Return
   // that lens continuously to neutral before entering the mapped area.
   const a=Math.max(0,Math.min(1,(d.distance-4000)/Math.max(1,d.base.range-4000)))
   const t=a*a*(3-2*a)
   if(d.base.shift){
     shift[0]=width*d.base.shift[0]*t
     shift[1]=height*d.base.shift[1]*t
   }
   const sx=shift[0]*d.distance/f,sy=shift[1]*d.distance/f*Math.sin(s.pitch)
   h+=shift[1]*d.distance/f*Math.cos(s.pitch)
   const arm=[s.target[0]-d.point[0]+c*sx+b*sy,h,s.target[2]-d.point[2]-b*sx+c*sy]
   const local=frameBasis(s)
   const q=eyeFromSite(pin,arm,local,d.base.survey,t)
   const anchor=[d.point[0],0,d.point[2]]
   surveyFrame={axes:local,eye:arm.map((x,i)=>x+anchor[i]),anchor,origin:q.origin,rotation:q.rotation}
   eye=q.eye;axes=q.axes;h=q.height
 }else eye=groundPoint(s)
 const view=orbitView({...state,eye,pitch:s.pitch},width,height)
 if(axes){view.axes=axes;view.surveyFrame=surveyFrame}
 view.camera=[width/2+shift[0],height/2+shift[1],f,h*.001]
 return view
}
export function coverage({width,height},origin=null,patch){
 const navigation=origin?.state()
 // A render job owns an isolated world sample. Animation of local time
 // or weather must update the survey as well as the landed district,
 // and cannot silently reset the live controller when seeking backwards.
 const initial=origin&&{...origin.source,districts:structuredClone(origin.source.districts)}
 const sky=origin&&{...initial}
 const region=surveyRegions()
 let home
 const detector=origin&&{...origin.settings}
 let planner,location,revision
 async function resolvePose(s,p,film,signal){
   if(!navigation)s=flightGate(s,width,height)
   const local=!navigation&&terrestrial(s)
   if(!navigation){
     if(!home||home.city?.key!==s.key&&film.ground?.city?.key===s.key)home=film.ground
     if(!local||s.target[1]<ceiling){
       const area=await region(s,film,signal)
       if(area)return area
       if(home?.map&&s.key&&!places.has(s.key))attach(s.key,home.map)
       return {scene:s,projection:null,city:home?.city,ground:home}
     }
   }
   const time=s.time
   const source=sky??{...here(s),seed:here(s).root,lat:s.lat,lon:s.lon,
     districts:{[s.key]:s},localSite:s.privatePin?{map:home.map,home:s.home,seed:s.seed}:null}
   // Poses and time never invalidate the survey. Reconsider edits,
   // daylight and weather before resolving a new observation.
   const version=origin?1:JSON.stringify([s.key,s.seed,source.seed,s.date,s.hour,s.weather,s.wind,s.rain,
     s.fill,s.neon,s.signs,s.people,s.traffic,s.wildlife,s.objects])
   if(!planner||version!==revision){
     revision=version
     planner=await earthScene(source,signal)
     location=geographic(source,detector??{
       sensor:s.sensor,wb:s.wb,iso:s.iso,ev:s.ev,film:s.film,stop:s.stop,auto:s.auto,shutter:s.shutter
     })
   }
   const {lat,lon,altitude,yaw,pan,tilt,pitch,lens,focus,arrival,truck,lift,dolly,...other}=p
   const {height:h,state}=navigation?surveyPose(navigation,p,origin.pose):{height:s.target[1],
     state:{...groundPoint(s),progress:orbitProgress(s.target[1]),yaw:s.yaw,manualHeading:true}}
   if(navigation){
     Object.assign(source,conditions(initial,state,p))
     for(const k of ['hour','wind','haze','wetness','date'])delete other[k]
   }
   const view=local?trackedView(s,width,height,state):orbitView(state,width,height)
   const input=await planner.filmAt(view,signal,local&&home.map?{scene:s,map:home.map}:null)
   const result=location.resolve(input,time,film.side)
   if(navigation&&h>=ceiling&&Object.keys(other).length){
     Object.assign(result.scene,patch(result.scene,other))
     result.scene.lens=result.scene.orbitProjection.pose[14]/filmScale({...result.scene,lens:1},width,height)
   }
   if(local){
     for(const key of ['pitch','sensor','wb','iso','ev','film','stop','auto','shutter','focus','optic','blades','profile','polar','sunMode','az','alt','power'])result.scene[key]=s[key]
     result.scene.target=[s.target[0],view.camera[3]*1000,s.target[2]]
     result.scene.lens=s.lens
     result.scene.observedSite=s.inspect?.site
     result.scene.observedField=s.inspect?.field
     result.scene.observedName=s.inspect?.name
     result.scene.continuum=here(s)
   }
   if(h<ceiling){
     if(!input.district)throw Error('The requested surface has no available map.')
     const ground=groundScene(input,result.scene,h,origin.source.previous)
     if(arrival||lift||dolly)ground.target[1]=h
     Object.assign(ground,patch(ground,other),{time})
     return {scene:ground,city:result.city,projection:null}
   }
   return result
 }
 return resolvePose
}
