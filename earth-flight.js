import {nadir} from './spatial.js?v=85795f56c66f'
import {heightAt} from './ground.js?v=85795f56c66f'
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
const fraction=(h,rest)=>smooth(Math.log(Math.max(rest,h)/rest)/Math.log(ceiling/rest))
export function flightPose(s,altitude,heading,wide,landing,rest=landing.flight?.rest){
 const h=Math.min(altitude,ceiling)
 // A chosen pin may be on a rooftop. Stopping at terrain height there
 // would leave the lens stuck in flight against the building collision.
 if(rest==null&&h===ceiling){
   const [x,y,z]=landing.target
   rest=Math.max(floor,y-heightAt(s.ground,x,z))
 }
 s.landing={...landing,flight:{wide,pitch:s.pitch,lens:s.lens,focus:s.focus,level:true,auto:true,rest}}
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
 const local=Math.hypot(a.target[0]-s.target[0],a.target[2]-s.target[2])<.25
 const stop=base+(local&&flight.rest>0&&base+flight.rest<ceiling-1?flight.rest:floor)
 const t=fraction(level,stop-base*terrainWeight(base,stop))
 if(flight.level)s.pitch=flight.pitch=a.pitch+(nadir-a.pitch)*t
 if(flight.auto){
   s.lens=flight.lens=a.lens+(flight.wide-a.lens)*t
   s.focus=flight.focus=Math.max(level,a.focus*(1-t))
 }
 s.target[1]=Math.max(stop,height)
 if(height>stop+1e-8)return false
 if(flight.auto){
   for(const k of ['lens','focus','optic','profile','stop','blades'])s[k]=a[k]
 }
 delete s.landing
 return true
}
