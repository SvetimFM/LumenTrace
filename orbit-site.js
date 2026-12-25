import {installEdits,replayEdits} from './world-edits.js?v=21db25e10399'
import {districtEye,nadir} from './spatial.js?v=21db25e10399'
// A mapped site and its orbital survey share the seed, edits and tangent frame.
import {attach,street} from './streets.js?v=21db25e10399'
import {bindWorld} from './continuum.js?v=21db25e10399'
import {chartAt} from './earth-navigation.js?v=21db25e10399'
import {heightAt} from './ground.js?v=21db25e10399'
import {ceiling,flightPose,flightHeight} from './earth-flight.js?v=21db25e10399'
import {waterfront} from './seasons.js?v=21db25e10399'
import {sunlight,inside} from './mapdata.js?v=21db25e10399'
import {filmScale} from './world.js?v=21db25e10399'
import {stageDefaults} from './stage.js?v=21db25e10399'

export function baseScene(site,pose,walk=false){
 const {key,map,world,edits,home}=site
 attach(key,map)
 const heading=walk?null:Math.atan2(pose[27],pose[28])
 const s=bindWorld(street(key,key,world.date,world.hour,heading,walk&&key!=='terrain'),world)
 s.seed=world.seed
 if(key==='terrain'){
   s.privatePin=true;s.relief=!!map.relief
   s.ox=map.ox||0;s.oz=map.oz||0
 }else s.originCity=key
 if(home)Object.assign(s,{home,people:0,traffic:0,signs:0})
 if(walk){
   if(key==='seattle')Object.assign(s,waterfront(s))
   if(home||map.wild)Object.assign(s,{pitch:.025,lens:28,focus:home?12:48})
 }
 installEdits(s,edits)
 stageDefaults(s)
 sunlight(s)
 return s
}
export function siteScene(site,pose,w,h,base=baseScene(site,pose)){
 // Start fresh for the camera and traffic solver. Navigation should not
 // carry transit history into a capture or rescan roads for each pose.
 const s={...base}
 s.target=districtEye([pose[20],pose[21]],pose[15])
 // City presets may overwrite the default street heading.
 s.yaw=Math.atan2(pose[27],pose[28]);s.pitch=nadir
 s.lens=pose[14]/filmScale({sensor:s.sensor,lens:1},w,h)
 s.distance=0;s.focus=s.target[1];s.stop=8;s.shutter=1/250;s.optic=0
 return s
}

// Automatic approach is an optical setting in sensor units. Derive it
// after applying the detector format, at this frame's actual film gate.
export function districtApproach(s,map,pin,bridge,{width,height},reuse=false){
 const unit=filmScale({sensor:s.sensor,lens:1},width,height)
 const wide=Math.max(6,Math.min(2400,bridge.scale/unit))
 const {yaw,pitch,lens,focus,optic,profile,stop,blades}=s
 const saved=s.landing||{yaw,pitch,lens,focus,optic,profile,stop,blades}
 const prior=saved.pitch>1.1?{...saved,pitch:.025}:saved
 const local=chartAt(pin.lat,pin.lon)
 const centre=bridge.centre??(!reuse&&local.chart===s.key?local.centre:null)
 const [x,,z]=centre?districtEye(centre,bridge.height*.001):s.target
 const floor=map.buildings.reduce((y,[roof,poly,,,,f])=>inside(x,z,poly)?Math.max(roof+(f?.up||0)+1.8,y):y,heightAt(s.ground,x,z,Infinity)+1.62)
 flightPose(s,bridge.height,bridge.yaw,wide,{...prior,target:[x,floor,z]})
 if(bridge.height>ceiling)flightHeight(s,bridge.height)
 if(bridge.metric)s.target[1]=bridge.height
 // The travelling camera owns manual choices, including a setting
 // exactly equal to the automatic value at the crossing.
 const f=s.landing?.flight
 if(bridge.manualPitch){
   s.pitch=bridge.pitch
   if(f)f.level=false
 }
 if(bridge.lens!=null||bridge.focus!=null){
   if(bridge.lens!=null)s.lens=bridge.lens
   if(bridge.focus!=null)s.focus=bridge.focus
   if(f)f.auto=false
 }
 return s
}
export function groundScene(input,scene,height,previous){
 const {district,view}=input
 const pose=scene.orbitProjection.pose
 const s=baseScene(district,pose,true)
 if(previous?.key===district.key)Object.assign(s,previous.camera)
 for(const key of ['sensor','wb','iso','ev','film','stop','auto','shutter','time','blades','polar'])s[key]=scene[key]
 replayEdits(s,s.time)
 return districtApproach(s,district.map,view.eye,{height,yaw:view.yaw,scale:view.camera[2],centre:view.centre,
   pitch:view.pitch,manualPitch:view.manualPitch,lens:view.lens,focus:view.focus},view)
}
