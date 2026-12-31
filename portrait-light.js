// A steady-state response to the light reaching a pedestrian. Keep
// this independent of the camera aperture, exposure and film stock.
import {openLux} from './night.js?v=a24778a34563'
import {displayLight} from './displays.js?v=a24778a34563'
import {displayAt,luxPerUnit} from './practical.js?v=a24778a34563'
const {min,max,round,sqrt,PI}=Math
const Y=(r,g,b)=>.2126*r+.7152*g+.0722*b
// Watson & Yellott (2012), Journal of Vision 12(10):12, equations
// 10 and 21. Binocular viewing. Use the adult boundary for children.
// Field area in square degrees, luminance in cd/m², diameter in mm.
export function pupilSize(luminance,age,area=PI*30*30){
 const x=(max(0,luminance)*area/846)**.41
 const diameter=7.75-5.75*x/(x+2)
 return diameter+(min(83,max(18,age))-28.58)*(.02132-.009562*diameter)
}
// The iris shader stores pupil radius as a fraction of eye radius.
// The upper six bits of its 24-bit word are for the aperture.
export function aperture(diameter,eye){
 return max(0,min(63,round((diameter/(24*eye)-.085)/.0037)))
}
export function adaptation(s,city,sky){
 const cloud=sky.over??sky.cloud??0
 const day=openLux(s)*(1-.79*cloud*cloud)
 const on=(s.neon??1)*max(0,min(1,(.18-(s.alt??.6))/.24))
 const panels=city?.displays
 const signs=panels?.length?new Float32Array(displayAt+31):null
 if(signs)displayLight(s,city,signs)
 // A diffuse field over a 60 degree disc. The light meter uses
 // the actual local lamps and screens. One projected area per
 // screen is sufficient for this estimate. It has no visibility pass.
 return (kit,at,H,covered)=>{
   const x=at.x+at.c*H[0]+at.d*H[2],y=at.y+H[1],z=at.z+at.c*H[2]-at.d*H[0]
   const dx=H[6]*(at.c*H[4]+at.d*H[3]),dy=-H[5],dz=H[6]*(at.c*H[3]-at.d*H[4])
   let lux=0
   if(on&&city?.lamps)for(const q of city.lamps){
     const a=q[0]-x,b=q[1]-y,c=q[2]-z
     const r=a*a+b*b+c*c
     if(r>=625)continue
     const incidence=max(0,a*dx+b*dy+c*dz)/sqrt(.01+r)
     const h=(q[4]??.31)**2
     const L=q.length>5?Y(q[5],q[6],q[7]):Y(14,7.7,3.52)
     lux+=on*L*8*h/(r+h)*incidence*min(1,(625-r)/180)
   }
   if(panels?.length)for(const q of panels){
     const a=q.x-x,b=q.y-y,c=q.z-z
     const face=-a*q.nx-c*q.nz,incidence=a*dx+b*dy+c*dz
     if(face<=0||incidence<=0)continue
     const r=a*a+b*b+c*c,A=q.area/PI,j=displayAt+10*q.channel
     lux+=Y(signs[j+6],signs[j+7],signs[j+8])*face*incidence*A/(r*(r+A))
   }
   // Assumed street reflectance, losses under cover, and transmission
   // through the lenses the person is wearing.
   const over=covered?.22:.59,glass=kit.look.extra.transmission??1
   const field=.18/PI*(day*over+lux*luxPerUnit)+.04
   return aperture(pupilSize(glass*field,kit.b.age),kit.portrait.F.eye)
 }
}
