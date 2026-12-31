// The same rain reaches a conversation and a passing listener.
import {levelA} from './acoustics.js?v=a24778a34563'
import {rainSpeed} from './awning.js?v=a24778a34563'
const {min,max,pow,log10,sqrt,atan2,PI}=Math

// Rain that falls on the ground around, as a pressure at the ear. At night on two hills
// near Kobe: 53.4 dB(A) over gravel and 59 under trees at 40 mm/h, 9 to 10 dB more for ten
// times the rain, even from 1 to 4 kHz and weaker above (Kobe University 2023, tables 5, figures 9 and
// 11). A street lies between the two.
const patter=[34,36,39,44,49,50,49,43]
export const rainLevel=(rate,over=55)=>rate>0?patter.map(v=>v-levelA(patter)+over+10*log10(rate/40)):patter.map(()=>-60)
// How much falls, in millimetres an hour, for the strength that the page shows: from a drizzle
// to a downpour (assumed: the page has no unit there).
export const rateOf=fall=>fall>0?.6*pow(75,min(1,fall)):0

// --- rain on what is over one's head ---------------------------------------------
// Sound that a square metre radiates under the heavy artificial rain of ISO 10140-1, annex K (40 mm/h in drops
// of 5 mm), dB over 1 pW/m², 63 Hz to 8 kHz; the ends assumed.
//   glass   6-12-6.4 mm: C. Hopkins, BRE Information Paper 2/06, figure 2, less 2.7 dB since the pane had 1.88 m² (52.0 dB(A) from one)
//   fabric  a cushion of foil: the same figure (68.7 dB(A))
//   metal   a standing seam roof: BRE test report 219329, 2004 (70.5 dB(A))
//   tiles   on laths, an attic and a ceiling below them (assumed, 40 dB(A))
const roofs={glass:[38.3,45.3,54.3,50.9,45.8,42.7,32.5,21.3],metal:[53,59,59.7,63.9,65.1,65.2,62.8,56],fabric:[55,64,68.8,69.7,62.3,55.6,48.4,40],tiles:[44,46,43,38,34,29,22,14]}
roofs.awning=roofs.fabric
// One layer of thin cloth weighs a quarter of that cushion and is .4 m from the ears (assumed: 6 dB louder and duller).
roofs.umbrella=roofs.fabric.map((v,b)=>v+[-14,-8,1,6,6.5,3,0,-3][b])
// Drops of real rain are smaller: at 40 mm/h half of the water falls in drops below 1.9 mm
// (Marshall and Palmer 1948), not 5. Their noise grows with the third power of the size for the same
// water, 13 dB less, which lies between both rains of the BRE report (5 mm: 70.5, under 1 mm: 54.1 dB(A) at the
// same 40 mm/h). With the rain the drops grow as well, so it is 16.3 dB for ten times the rain.
// The pressure at an ear below a wide roof is 3 dB above what a square metre radiates. In a room whose
// area swallows A below S of roof it is 10 log(4S/A) instead: {roof: S, area8: A}.
export function rainOn(kind,rate,{roof,area8}={}){
 const row=roofs[kind]
 if(!row||!(rate>0))return Array(8).fill(-60)
 return row.map((v,b)=>v-13+16.3*log10(rate/40)+(roof?10*log10(4*roof/area8[b]):3))
}

// Sound below a finite, inclined sheet. Integrate the solid angle of
// the rectangle at the ear, in the local frame of the fabric. The
// measured infinite-roof pressure is recovered at 2π sr. Assume uniform
// radiance and scale incident drop power by the same projected area
// as runoff. The wind shifts the rain shadow, never the sound source.
export function canvasShare(a,x,y,z,drift=0){
 const X=x-a.x,Z=z-a.z,v=-X*a.nx-Z*a.nz,u=Z*a.nx-X*a.nz
 const m=(a.top-a.low)/a.out,k=sqrt(1+m*m),h=(a.low-y+m*v)/k
 if(!(h>0))return 0
 const w=a.w,b=(v-m*(a.low-y))/k
 const corner=(s,t)=>atan2(s*t,h*sqrt(h*h+s*s+t*t))
 const strip=t=>corner(w-u,t)+corner(w+u,t)
 return max(0,(strip(b)+strip(a.out*k-b))/(2*PI))*
   max(0,1-m*(a.nx-.36*a.nz)*drift/rainSpeed)/k
}
export function underCanvas(shades,sky,[x,y,z]){
 let share=0
 for(const a of shades??[]){
   const r=a.w+a.out+12
   if((x-a.x)**2+(z-a.z)**2<r*r)share+=canvasShare(a,x,y,z,sky.drift)
 }
 return share
}
