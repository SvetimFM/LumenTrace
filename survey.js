// A geographic ray names a site before the finer geometry is resident.
// Move its origin down the selected line using doubles. Only the short
// remainder crosses the worker ABI. No second camera or film is created.
import {chartAt,surveyRay} from './earth-navigation.js?v=1f299a82ae99'
import {filmScale} from './world.js?v=1f299a82ae99'
import {peekMesh,warm} from './stream.js?v=1f299a82ae99'
import {heightAt} from './ground.js?v=1f299a82ae99'
import {startDetail,selection,snapshot,detailZoom} from './inspection.js?v=1f299a82ae99'
import {localPoint,frameBasis} from './spatial.js?v=1f299a82ae99'

// Reconstruct the same double-precision ray from an exposed frame.
// The gate may be the physical film or the nominal 640 px picking grid.
export function orbitalRay(camera,gate){
 const {pose,width,height,axes}=camera.orbitProjection
 const basis=pose.slice(3,12)
 const eye={lat:Math.asin(basis[7])*180/Math.PI,lon:Math.atan2(basis[8],basis[6])*180/Math.PI}
 const scale=gate.h/height
 const view={eye,basis,axes,camera:[pose[12]*gate.w/width,pose[13]*scale,pose[14]*scale,pose[15]],
   height:gate.h,yaw:camera.yaw,pitch:camera.pitch}
 return surveyRay(view,gate)
}
export function surveyApproach(s,ray){
 const {point:{lat,lon},slope,gate,scale,yaw,shift}=ray
 const {w,h}=gate
 const chart=chartAt(lat,lon)
 const [x,,z]=localPoint(s,chart.chart===(s.originCity||s.key)?
     [chart.centre[0]*1000,0,chart.centre[1]*1000]:[0,0,0])
 const top=heightAt(s.ground,x,z)+460
 const lens=scale/filmScale({sensor:s.sensor,lens:1},w,h)
 const pose={...s,inspect:undefined,landing:undefined,pitch:ray.pitch??Math.PI/2,yaw,lens,
   focus:top,optic:0,distance:0,target:[x-top*slope[0],top,z-top*slope[1]]}
 return {pose,gate:{...gate,x:gate.x-shift[0]*w,y:gate.y+shift[1]*h}}
}
export async function trackSurvey(room,s,ray,resident){
 const {pose,gate}=surveyApproach(s,ray)
 if(!resident)await warm(pose)
 const city=resident?await resident(pose):peekMesh(pose)
 const hit=await room.pickAt(pose,city,gate)
 const chosen=selection(hit)
 if(!chosen)throw Error('No surveyed surface on the selected ray')
 const {x,y,w,h}=ray.gate
 const [f,r,t]=frameBasis(pose)
 const u=(x-w/2)/ray.scale,v=(h/2-y)/ray.scale
 const eye=chosen.point.map((p,i)=>p-ray.depth*(f[i]+r[i]*u+t[i]*v))
 Object.assign(s,{target:eye,yaw:ray.yaw,pitch:pose.pitch,distance:0,lens:pose.lens,optic:0,
   focus:ray.depth,landing:undefined,inspect:undefined})
 if(!startDetail(s,chosen,snapshot(s),ray.gate))throw Error('Cannot track the surveyed site')
 s.inspect.base.shift=ray.shift
 s.inspect.base.survey=ray.survey
 detailZoom(s,0,true)
 ray.hit={point:chosen.point,depth:ray.depth,sky:false,flower:!!hit.patch,object:hit[0]>=0?hit[0]:null}
}
