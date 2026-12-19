import {ceiling,orbitHeight,orbitProgress,viewHeading} from './earth-flight.js?v=217fbe275e73'
import {orbitView,pinAt} from './earth-navigation.js?v=217fbe275e73'
import {snapshotOrbit,orbitShot} from './earth-record.js?v=217fbe275e73'
import {earthScene} from './earth-render.js?v=217fbe275e73'

const rad=Math.PI/180
function poseAt(state,pose={}){
 const {lat=state.lat,lon=state.lon,yaw=state.yaw/rad,altitude}=pose
 if(!Number.isFinite(lat)||Math.abs(lat)>85||!Number.isFinite(lon)||Math.abs(lon)>180)
   throw RangeError('Use latitude −85…85 and longitude −180…180 in degrees.')
 if(!Number.isFinite(yaw))throw RangeError('Yaw must be in degrees.')
 if(altitude!==undefined&&(!Number.isFinite(altitude)||altitude<ceiling||altitude>13500000))
   throw RangeError('Use 350…13500000 metres in Earth view. Land to go lower.')
 const pin=pinAt(lat,lon)
 return {lat:pin.lat,lon:pin.lon,yaw:pose.yaw===undefined?state.yaw:(yaw%360)*rad,
   manualHeading:pose.yaw!==undefined||!!state.manualHeading,
   progress:altitude===undefined?state.progress:orbitProgress(altitude),
   eye:pin.lat===state.lat&&pin.lon===state.lon?state.eye:null}
}

// The orbiting view keeps the user's pin and the panned optical axis
// distinct. A flight samples its own poses, without driving the live UI.
export function earthAgent({source,settings,state,signal,exposure,busy,apply,exit,land,onSave}){
 let planner,rendering=false
 const available=()=>{
   signal.throwIfAborted()
   if(rendering||busy())throw Error('Earth is busy. Finish the active exposure or landing first.')
 }
 function read(){
   const km=orbitHeight(state.progress)
   const yaw=state.manualHeading?state.yaw:viewHeading(state.yaw||0,km)
   return {lat:state.lat,lon:state.lon,yaw:+(yaw/rad).toFixed(8),altitude:+(km*1000).toFixed(6),
     city:pinAt(state.lat,state.lon)?.city||null,busy:rendering||busy()}
 }
 return {
   state:read,
   set(pose){available();apply(poseAt(state,pose));return read()},
   exit(){available();exit()},
   async land(){available();await land()},
   async render({width,height,samples=4,pose,raw=false,signal:stop,progress}){
     available()
     if(![width,height].every(x=>Number.isInteger(x)&&x>=1&&x<=4096)||width*height>12000000)
       throw RangeError('Use integer dimensions up to 4096 pixels per side and 12 megapixels total.')
     if(!Number.isInteger(samples)||samples<1||samples>1024)throw RangeError('Choose 1…1024 samples per pixel.')
     const shot=poseAt(state,pose),start=performance.now()
     const cancel=stop?AbortSignal.any([stop,signal]):signal
     cancel.throwIfAborted()
     rendering=true
     try{
       // Keep map residency across video frames but use the existing
       // worker pool, lens heap and negative pipeline for the exposure.
       planner??=await earthScene(source,signal)
       const film=await planner.filmAt(orbitView(shot,width,height),cancel)
       const data=await exposure.capture(film,{width,height,samples,raw,signal:cancel,progress})
       cancel.throwIfAborted()
       const canvas=document.createElement('canvas')
       canvas.width=width;canvas.height=height
       canvas.getContext('2d',{alpha:false}).putImageData(new ImageData(data.image,width,height),0,0)
       const seconds=(performance.now()-start)/1000
       const stats={w:width,h:height,n:samples,bounces:3,seconds,backend:data.district?'WASM · District':'WASM'}
       const orbit=snapshotOrbit(source,shot,{...settings,raw:+!!raw})
       let saved
       async function archive(){
         if(!onSave)throw Error('Gallery unavailable in this view.')
         const item=orbitShot(orbit,source.districts,data,canvas.toDataURL('image/jpeg',.97),seconds)
         return {id:item.id,stored:await onSave(item)}
       }
       return {canvas,raw:data.digital||null,stats,save:()=>saved??=archive()}
     }finally{rendering=false}
   }
 }
}
