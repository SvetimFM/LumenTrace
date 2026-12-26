import {filmScale} from './world.js?v=1f299a82ae99'
import {nadir} from './spatial.js?v=1f299a82ae99'
import {printURL} from './photograph.js?v=1f299a82ae99'
import {ceiling,orbitHeight,orbitProgress,viewHeading} from './earth-flight.js?v=1f299a82ae99'
import {cameraPatch,describeCamera} from './agent-camera.js?v=1f299a82ae99'
import {edited,replayEdits} from './world-edits.js?v=1f299a82ae99'
import {metricArrival,surveyPose,pinAt,orbitView,surveyRay,conditions,landing,chartAt,chartRadius} from './earth-navigation.js?v=1f299a82ae99'
import {snapshotOrbit,orbitShot} from './earth-record.js?v=1f299a82ae99'
import {globeFacts,probeRecord} from './readout.js?v=1f299a82ae99'

const rad=Math.PI/180
export function orbitPose(state,pose={}){
 const {lat=state.lat,lon=state.lon,altitude}=pose
 if(pose.pan!=null&&pose.yaw!=null||pose.pitch!=null&&pose.tilt!=null)throw Error('Choose absolute or relative angles per axis.')
 const heading=state.manualHeading?state.yaw:viewHeading(state.yaw||0,orbitHeight(state.progress))
 const yaw=pose.yaw==null?pose.pan==null?state.yaw||0:heading+pose.pan*rad:pose.yaw*rad
 const pitch=pose.pitch==null?pose.tilt==null?state.pitch:(state.pitch??nadir)-pose.tilt*rad:-pose.pitch*rad
 if(pitch!=null&&(!Number.isFinite(pitch)||Math.abs(pitch)>nadir+1e-8))throw Error('Elevation must stay within ±90 degrees.')
 if(!Number.isFinite(lat)||Math.abs(lat)>85||!Number.isFinite(lon)||Math.abs(lon)>180)
   throw RangeError('Use latitude −85…85 and longitude −180…180 in degrees.')
 if(!Number.isFinite(yaw))throw RangeError('Yaw must be in degrees.')
 if(altitude!==undefined&&(!Number.isFinite(altitude)||altitude<1.62||altitude>13500000))
   throw RangeError('Use 1.62…13500000 metres.')
 const pin=pinAt(lat,lon)
 return {lat:pin.lat,lon:pin.lon,yaw,pitch,
   lens:pose.lens??state.lens,focus:pose.focus??state.focus,sensor:state.sensor,
   manualHeading:pose.yaw!=null||pose.pan!=null||!!state.manualHeading,
   progress:altitude===undefined?state.progress:orbitProgress(Math.max(ceiling,altitude)),
   eye:pin.lat===state.lat&&pin.lon===state.lon?state.eye:null}
}

// The orbiting view keeps the user's pin and the panned optical axis
// distinct. A flight samples its own poses, without driving the live UI.
export function earthAgent({source,settings,state,signal,exposure,busy,apply,ready,exit,land,onSave,pause,gate:finder=()=>({width:3,height:2})}){

 const available=()=>{
   signal.throwIfAborted()
   if(busy())throw Error('Earth is busy. Finish the active exposure or landing first.')
 }
 function district(p){
   const q=chartAt(p.lat,p.lon)
   return q.distance<chartRadius?q.chart:null
 }
 function read(){
   const km=orbitHeight(state.progress)
   const yaw=state.manualHeading?state.yaw:viewHeading(state.yaw||0,km)
   const {width,height}=finder()
   const view=orbitView(state,width,height)
   const lens=state.lens??view.camera[2]/filmScale({lens:1,sensor:settings.sensor},width,height)
   const focus=state.focus??Math.min(1000,km*1000)
   const {iso,wb,ev,auto,aperture,shutter,film,sensor,blades,polarizer}=describeCamera({...exposure.location.base,...settings})
   const {hour,date,time,wind,rain:wetness,weather:haze}=landing(source,state)
   const local=source.districts?.[district(state)]
   const s=replayEdits({...local},time)
   const {weather,intensity}=describeCamera({...exposure.location.base,...s,type:6})
   return {seed:source.seed,hour,date,time,wind,wetness,haze,weather,intensity,iso,wb,ev,auto,aperture,shutter,film,sensor,blades,polarizer,lens,focus,pitch:+(-view.pitch/rad).toFixed(8),lat:state.lat,lon:state.lon,yaw:+(yaw/rad).toFixed(8),altitude:+(km*1000).toFixed(6),
     city:pinAt(state.lat,state.lon)?.city||null,busy:busy(),...probeRecord(globeFacts(view,settings))}
 }
 return {
   state:read,pause,
   async set(pose){
     available()
     if(pose.lookAt&&!pose.position)throw Error('Supply a district position with lookAt in orbit.')
     const p=pose.position?metricArrival(state,pose):pose
     const {state:next,height}=surveyPose(read(),p,request=>orbitPose(state,request))
     const {lat,lon,altitude,yaw,pitch,pan,tilt,lens,focus,arrival,dolly,truck,lift,...values}=p
     const pin=landing(source,next)
     const patch=cameraPatch({...exposure.location.base,...settings,...pin,type:6},values)
     const controls=['forecast','weatherStrength','past','people','traffic','wildlife','fill','neon']
     const changes=Object.fromEntries(controls.filter(k=>patch[k]!=null).map(k=>[k,patch[k]]))
     const key=district(next)
     if(Object.keys(changes).length&&!key)throw Error('Select a mapped district to edit its population and lights.')
     Object.assign(source,conditions(source,next,values))
     if(Object.keys(changes).length){
       const districts=source.districts??={}
       const prior=replayEdits({...structuredClone(districts[key]),time:source.time},source.time)
       const row=edited(prior,{...prior,...changes})
       delete row.time
       districts[key]=row
     }
     for(const k of ['sensor','wb','iso','ev','film','stop','auto','shutter','polar','blades'])
       if(patch[k]!=null)settings[k]=patch[k]
     next.sensor=settings.sensor
     apply(next)
     if(height<ceiling)await land(height,null,!!arrival||!!dolly||!!lift)
     else return read()
   },
   async ready(){available();await ready?.()},
   async track(gate){
     available()
     // A filled finder shows the middle of the sensor. The rest of the
     // frame has the same optics, not a focal length of its own.
     const {width,height}=finder(),crop=Math.abs(gate.w*height-gate.h*width)>1
     const ray=surveyRay(orbitView(crop?{...state,lens:read().lens}:state,gate.w,gate.h),gate)
     if(!ray)throw Error('Select a visible site between 85° S and 85° N.')
     await land(ray.depth,ray)
     if(!ray.hit)throw Error('No visible surface at this site.')
     return ray.hit
   },
   exit(){available();exit()},
   async land(){available();await land()},
   source,settings,
   pose:p=>orbitPose({...state,sensor:settings.sensor},p),
   snapshot:()=>structuredClone({...exposure.location.base,...settings}),
   async archive({canvas,raw,stats,scene}){
     if(!onSave)throw Error('Gallery unavailable in this view.')
     const orbit=snapshotOrbit(source,state,{...settings,raw:+!!raw})
     const data={stats,digital:raw,district:scene.orbitProjection?.city}
     const item=orbitShot(orbit,source.districts,data,await printURL(canvas,stats.observation),stats.seconds)
     return {id:item.id,stored:await onSave(item)}
   }
 }
}
