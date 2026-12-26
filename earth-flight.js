import {filmScale} from './world.js?v=0e2865b371bb'
import {WIDE} from './zoom.js?v=0e2865b371bb'
import {nadir} from './spatial.js?v=0e2865b371bb'
import {heightAt} from './ground.js?v=0e2865b371bb'
// Orbit is measured in km and the live district in metres. Both systems
// cover the last few hundred metres, so a handoff never changes altitude.
export const ceiling=350
export const orbitLimit=13500000
// Landscape coordinates stay in the same survey when the eye rises.
// Installations in their own units keep their original navigation.
export const terrestrial=s=>s.type===6&&!['drop','pavilion','orbit'].includes(s.field)
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b))
export const orbitHeight=p=>13500*(.04/13500)**p
export const orbitProgress=metres=>clamp(Math.log(metres/13500000)/Math.log(.04/13500))
export const transition=orbitProgress(ceiling)
// One natural logarithm of range for a factor e in pinch separation.
// Wheel deltaMode is in pixels, lines, or pages. Sum on this axis while
// a chart is being prepared, including reversals within the same turn.
export const flightSpan=Math.log(13500/.04)
// A hand that keeps pulling up at the highest point wants to go beyond it.
export const pastEdge=(wanted,progress,continuous)=>!!continuous&&progress<=0&&wanted<0
export const wheelRange=e=>{
 const amount=(e.deltaY||e.deltaX||0)*[1,16,640][e.deltaMode||0]*flightSpan*.00025
 return Number.isFinite(amount)?amount:0
}
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
// Return to a north-up globe once the observer leaves the atmosphere.
// The angular interpolation always uses the short arc.
export function viewHeading(yaw,km){
 return Math.atan2(Math.sin(yaw),Math.cos(yaw))*(1-smooth(Math.log(km/3)/Math.log(45)))
}
const floor=1.62
// One landing from orbit to eye level. Equal times cover equal factors of
// height, with an eased start and a long flare before the ground. The
// orbital view and the walker evaluate the same curve on either side of
// the handoff, so the change of renderer cannot change the speed.
const cruise=2.05,launchTime=1.7,flareTime=4.8
const eased=x=>x*x*x*(1-.5*x)
export function descent(from){
 const span=Math.max(0,Math.log(from/floor))
 const rate=Math.min(cruise,2*span/(launchTime+flareTime))
 const duration=launchTime+flareTime+(rate?(span-rate*(launchTime+flareTime)/2)/rate:0)
 // Natural logarithm of the height left above the resting eye.
 const left=t=>{
   t=clamp(t,0,duration)
   if(t>=duration-flareTime)return rate*flareTime*eased((duration-t)/flareTime)
   return span-(t<launchTime?rate*launchTime*eased(t/launchTime):rate*(t-launchTime/2))
 }
 return {from,duration,left,height:t=>floor*Math.exp(left(t))}
}
// Continue the curve below the handoff over the actual ground. The offset
// to a roof or a hill starts with no speed of its own, so the camera keeps
// its rate through the handoff, and the height falls all the way to rest.
export function touchdown({curve,time},height,rest){
 const from=curve.height(time)-floor,drop=height-floor,lift=rest-floor
 if(from<=0||lift>=drop)return()=>rest
 const share=Math.max(0,lift/drop),n=Math.max(1,2*share/(1-share))
 return t=>{
   const w=(curve.height(t)-floor)/from
   return floor+drop*w+lift*(1-((n+1)*w-w**(n+1))/n)
 }
}
// The pin is a map coordinate. The view that was composed for the site
// can stand some metres away and face elsewhere. Drift there while the
// camera is still above the roofs, along the short arc of the heading.
export function settling(from,home){
 const turn=Math.atan2(Math.sin(home.yaw-from.yaw),Math.cos(home.yaw-from.yaw))
 const high=Math.log(Math.max(60,from.y-home.y)),low=Math.log(45)
 return above=>{
   const k=above<=45?1:smooth((high-Math.log(above))/(high-low))
   return k<1?{x:from.x+(home.x-from.x)*k,z:from.z+(home.z-from.z)*k,yaw:from.yaw+turn*k}:home
 }
}
export function clearance({target:[x,y,z],ground}){
 return y-heightAt(ground,x,z,y)
}
// Follow a contour for the first eight metres above the local surface.
// Higher up, each flight level interpolates between that contour and the
// same horizontal plane at 200 m. Keeping the weight fixed while moving
// makes retracing a route reversible, even across a valley below datum.
export function terrainWeight(base,y){
 return clamp((200-y)/(200-base-8))
}
const fraction=(h,rest=floor)=>smooth(Math.log(Math.max(floor,h-rest+floor)/floor)/Math.log(Math.max(2*floor,ceiling-rest+floor)/floor))
export function flightPose(s,altitude,heading,wide,landing,launch){
 const h=Math.min(altitude,ceiling)
 s.landing={...landing,flight:{wide,pitch:s.pitch,lens:s.lens,focus:s.focus,level:true,auto:true,...launch&&{launch}}}
 s.yaw=heading;s.target=[landing.target[0],h,landing.target[2]]
 s.optic=0;s.profile=undefined;s.distance=0
 flightHeight(s,h)
}
// Carry a pullback beyond the wide stop onto the same logarithmic altitude
// axis used by the walker. Retain the actual takeoff clearance, including a
// low tripod or a rooftop. A pilot who hits another roof can use the lens.
export function liftRange(s,change,width,height,altitude){
 if(!terrestrial(s)||s.inspect||!Number.isFinite(change)||!change)return false
 const flying=!!s.landing?.flight
 if(!flying&&(s.optic||s.lens>WIDE||change<0))return false
 const rest=clearance(s)
 if(!(rest>0))return false
 const next=s.target[1]+rest*Math.expm1(clamp(change,-32,32))
 if(!flying){
   const {pitch,yaw,lens,focus,optic,profile,stop,blades}=s
   const wide=Math.max(WIDE,.88*Math.min(width,height)/filmScale({sensor:s.sensor,lens:1},width,height))
   const launch={level:rest,lens,focus,pitch,rest}
   s.landing={...s.landing,target:s.target.slice(),yaw,pitch,lens,focus,optic,profile,stop,blades,
     flight:{wide,pitch,lens,focus,level:true,auto:true,launch}}
 }
 altitude(next)
 if(s.landing?.flight&&change<0&&s.target[1]>next+1e-6){
   s.landing.flight.rest=clearance(s)
   altitude(s.target[1])
 }
 return true
}
// The horizon gently rises into view on descent. Touching the look control
// disengages this levelling. The pilot always owns the heading.
export function flightHeight(s,height){
 const a=s.landing,flight=a?.flight
 if(!flight){s.target[1]=height;return false}
 if(Math.abs(s.pitch-flight.pitch)>.00001)flight.level=false
 if(s.lens!==flight.lens||s.focus!==flight.focus||s.optic)flight.auto=false
 const base=heightAt(s.ground,s.target[0],s.target[2],height)
 const level=height-base*terrainWeight(base,height)
 // A keyed ascent may start at a flower, a balcony or a rooftop.
 // Establish zero interpolation at that height. Applying the regular
 // walk-height servo on frame one changes the horizon and the focus.
 const from=flight.launch
 const rest=flight.rest??from?.rest??floor
 const launch=from?clamp(from.level,.001,ceiling-1e-6):floor
 const t=from?smooth(Math.log(Math.max(launch,level)/launch)/Math.log(ceiling/launch)):fraction(level,flight.above)
 if(flight.level)s.pitch=flight.pitch=(from?.pitch??a.pitch)*(1-t)+nadir*t
 if(flight.auto){
   s.lens=flight.lens=(from?.lens??a.lens)*(1-t)+flight.wide*t
   s.focus=flight.focus=from?1/((1-t)/from.focus+t/Math.max(floor,level)):Math.max(level,a.focus*(1-t))
 }
 const landed=height<=base+rest+1e-10
 s.target[1]=landed?base+rest:height
 if(!landed)return false
 if(flight.level&&from?.rest)s.pitch=from.pitch
 if(flight.auto){
   for(const k of ['lens','focus','optic','profile','stop','blades'])s[k]=a[k]
 }
 delete s.landing
 return true
}

// The automatic flight lens is specified as a fraction of the short
// sensor edge. Resolve it at the actual exposure gate, never the size
// of a prior preview. A manually set lens stays a physical focal length.
export function flightGate(s,width,height){
 const flight=s.landing?.flight
 if(!flight?.auto||s.inspect||s.lens!==flight.lens||s.focus!==flight.focus||s.optic)return s
 const wide=.88*Math.min(width,height)/filmScale({sensor:s.sensor,lens:1},width,height)
 if(wide===flight.wide)return s
 const result={...s,target:s.target.slice(),landing:{...s.landing,flight:{...flight,wide}}}
 flightHeight(result,s.target[1])
 return result
}
