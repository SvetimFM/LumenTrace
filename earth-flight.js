import {nadir} from './spatial.js?v=a2675409e454'
import {heightAt} from './ground.js?v=a2675409e454'
// Orbit is measured in km and the live district in metres. Both systems
// cover the last few hundred metres, so a handoff never changes altitude.
export const ceiling=350
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b))
export const orbitHeight=p=>13500*(.04/13500)**p
export const orbitProgress=metres=>clamp(Math.log(metres/13500000)/Math.log(.04/13500))
export const transition=orbitProgress(ceiling)
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
// Return to a north-up globe once the observer leaves the atmosphere.
// The angular interpolation always uses the short arc.
export function viewHeading(yaw,km){
 return Math.atan2(Math.sin(yaw),Math.cos(yaw))*(1-smooth(Math.log(km/3)/Math.log(45)))
}
const floor=1.62
export function clearance({target:[x,y,z],ground}){
 return y-heightAt(ground,x,z)
}
// Follow a contour for the first eight metres above the local surface.
// Higher up, each flight level interpolates between that contour and the
// same horizontal plane at 200 m. Keeping the weight fixed while moving
// makes retracing a route reversible, even across a valley below datum.
export function terrainWeight(base,y){
 return clamp((200-y)/(200-base-8))
}
const fraction=h=>smooth(Math.log(Math.max(floor,h)/floor)/Math.log(ceiling/floor))
export function flightPose(s,altitude,heading,wide,landing){
 const h=Math.min(altitude,ceiling)
 s.landing={...landing,flight:{wide,pitch:s.pitch,lens:s.lens,focus:s.focus,level:true,auto:true}}
 s.yaw=heading;s.target=[landing.target[0],h,landing.target[2]]
 s.optic=0;s.profile=undefined;s.blades=0;s.distance=0
 flightHeight(s,h)
}
// The horizon gently rises into view on descent. Touching the look control
// disengages this levelling. The pilot always owns the heading.
export function flightHeight(s,height){
 const a=s.landing,flight=a?.flight
 if(!flight){s.target[1]=height;return false}
 if(Math.abs(s.pitch-flight.pitch)>.00001)flight.level=false
 if(s.lens!==flight.lens||s.focus!==flight.focus||s.optic)flight.auto=false
 const base=heightAt(s.ground,s.target[0],s.target[2])
 const level=height-base*terrainWeight(base,height)
 const t=fraction(level)
 if(flight.level)s.pitch=flight.pitch=a.pitch+(nadir-a.pitch)*t
 if(flight.auto){
   s.lens=flight.lens=a.lens+(flight.wide-a.lens)*t
   s.focus=flight.focus=Math.max(level,a.focus*(1-t))
 }
 s.target[1]=Math.max(base+floor,height)
 if(height>base+floor)return false
 if(flight.auto){
   for(const k of ['lens','focus','optic','profile','stop','blades'])s[k]=a[k]
 }
 delete s.landing
 return true
}
