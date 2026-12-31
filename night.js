import {cloudSlots,cloudsOf,dogsAt} from './clouds.js?v=a24778a34563'
import {bowTable,bowTop} from './bow.js?v=a24778a34563'
import {realAir} from './air.js?v=a24778a34563'
import {maxPacket} from './practical.js?v=a24778a34563'
import {skyTable,skyMoments,photopic,outside} from './skylight.js?v=a24778a34563'
import {conditions} from './weather.js?v=a24778a34563'
// The lights of the night in the packet that both kernels read: the stars and planets where
// they stand, the face of the Moon and its light on the street, and the glow over a town.
// The almanac (dist/heavens.js) and its catalogue come after the first picture (dist/sky.js).
let almanac,loading,milky
// The brightest pixel of milkyway.bin, cd/m2 (optics/milkyway.py prints it), and the light of a
// star of magnitude 0, lux.
const MILKY=1.1301e-3,vega=2.54e-6
// A picture of the night is exposed for the dark: its sky has 2e-4 cd/m2 (dist/skylight.js) and
// is shown so bright that SKY is the light of a star of magnitude 0 beside it. The Milky Way is a
// part of that sky, and a shooting star keeps to it too. The stars themselves would all be blots
// with it and have less.
const SKY=6.4e-4,STAR=5.8e-5
const {min,max,sin,cos,exp,asin,abs,hypot,floor,round,PI}=Math
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
export function heavens(given){
 return loading??=import('./heavens.js?v=a24778a34563').then(async m=>{await m.ready(given)
   const b=given?given.milky:new Uint8Array(await (await fetch('./milkyway.bin?v=a24778a34563')).arrayBuffer())
   milky=b&&Float32Array.from({length:b.length/3},(_,i)=>b[3*i]+256*b[3*i+1]+65536*b[3*i+2])
   return almanac=m}).catch(e=>{loading=null;throw e})
}
// What is known now, null before it has come.
export const known=()=>almanac??null
const glass=[.05,.09,.19]
// The Moon as the light of a street, for eyes that have waited: a full one high up is a
// tenth of a grey noon, half a Moon a third of that. Color of its light after the air.
function moonlight(moon,disc,alt,town){
 const up=max(0,sin(moon.seen)),mass=1/(up+.025*exp(-11*up)),share=min(1.3,disc.light/2.51e-6)**.7
 const k=.34*share*smooth(-.1,-.21,alt)*smooth(.015,.1,moon.seen)*(1-.55*town)
 return [.97,1,1.05].map((c,i)=>c*k*exp(-mass*glass[i]))
}
// How bright the lamps of a place make its air: 1 in the middle of a large city.
export const townOf=(s,city)=>(s.neon??1)*min(1,(city?.lamps?.length??0)/260)
// The light of the clear air for this height of the sun (dist/skylight.js). Kept while the sun
// moves by less than a twentieth of a degree.
let airKept,airSign,skyLux
function airWords(s){
 const haze=round(20*conditions(s).haze)/20,alt=round(s.alt*1146)/1146,sign=haze+' '+alt
 if(sign===airSign)return airKept
 const t=skyTable({alt,haze}),b=new Float32Array(1039+54)
 b.set(t.low);b.set(t.step,3);b.set(t.peak,6);b[9]=t.peakSize;b.set(t.table,12);b.set(t.sky,1036)
 b.set(skyMoments(t,alt),1039)
 skyLux=outside*photopic(t.ground)
 airSign=sign;return airKept=b
}
// The same atmosphere, before the camera gain and compression used
// to fit sunlight and the interiors of buildings into a single print.
export function openLux(s){
 if(!realAir(s)||!Number.isFinite(s.alt))return 75000*Math.max(0,Math.sin(s.alt??.6))
 airWords(s)
 return skyLux
}
// Now and then a star falls. Each eight seconds of the world have their own chance: an
// hour has 60 of them, more than a patient eye counts on a common night, and those of the
// great showers in their nights come on top. They fly away from where the shower comes from.
const chance=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296}
export function meteorAt(s,showers){
 const slot=floor((s.time||0)/8),r=k=>chance(slot*9973+k*7919+(s.seed|0)*31),rich=showers[0],all=60+(rich?.rate??0)
 if(r(1)>all*8/3600)return null
 const lasts=.35+.8*r(2),t=((s.time||0)-8*slot-r(3)*(8-lasts))/lasts
 if(t<=0||t>=1.25)return null
 const az=2*PI*r(4),up=asin(.3+.65*r(5)),a=[sin(az)*cos(up),sin(up),cos(az)*cos(up)]
 const from=rich&&r(6)<rich.rate/all?rich.dir:[sin(7*az),.4+r(7),cos(7*az)]
 // Along the great circle that leads away from there.
 const dot=a[0]*from[0]+a[1]*from[1]+a[2]*from[2],v=a.map((x,i)=>x*dot-from[i]),n=hypot(...v)||1,long=.12+.2*r(8)
 const at=x=>a.map((y,i)=>y*cos(x)+v[i]/n*sin(x)),magnitude=-2.5+3.5*r(9),glow=sin(PI*min(1,t/1.25))
 return [...at(long*max(0,t-.45)),...at(long*min(1,t)),glow*SKY*10**(-.4*magnitude)*9]
}
// The northern lights stand in a ring around the magnetic poles (IGRF 2025), which a storm on the
// sun widens: by two degrees for each step of Kp (Starkov 1994). A few nights are known to everybody
// who was out; the others have the quiet weather of most.
const storms={'1859-09-02':9,'1921-05-15':9,'1989-03-13':9,'2000-04-06':8.7,'2003-10-29':9,'2003-10-30':9,'2003-11-20':8.7,'2024-05-10':9,'2024-05-11':8.7,'2024-10-10':8.7}
export function auroraOf(s){
 const r=PI/180,north=s.lat>=0?1:-1,la=s.lat*r*north,lo=s.lon*r,A=(north>0?80.8:80.8)*r,B=(north>0?-72.8:107.2)*r
 const up=sin(la)*sin(A)+cos(la)*cos(A)*cos(lo-B),kp=storms[s.date]??1+3.5*chance((Date.parse(s.date)/864e5|0)*97+11)**2
 const gap=(68-1.9*kp-asin(min(1,up))/r)*111
 // The way to the magnetic pole.
 const x=cos(A)*sin(B-lo),z=(cos(la)*sin(A)-sin(la)*cos(A)*cos(B-lo))*north,n=hypot(x,z)||1
 // What glows 110 km high rises over a horizon 1200 km away, and the red tops of a great storm,
 // at 400 km, over one of 2250 km.
 const red=smooth(5,9,kp)
 return {kp,gap,strength:.012*exp(.33*(kp-3))*(1-smooth(700,1300+900*red,abs(gap))),to:[x/n,z/n],red}
}
// Puts tables behind the packet and their places into its words of the sky.
function append(a,tables){
 let size=a.length;for(const [,t] of tables)size+=t.length
 if(size===a.length||size>maxPacket)return a
 const b=new Float32Array(size);b.set(a);let at=a.length
 for(const [slot,t] of tables){b.set(t,at);b[cloudSlots+slot]=at;at+=t.length}
 return b
}
// Returns the packet, longer by the tables that this hour needs.
export function packNight(a,s,city){
 const K=cloudSlots,c=cloudsOf(s),tables=[]
 a.fill(0,K+13,K+32);a[K+7]=0
 a[K+23]=s.az
 if(c.halo>0&&s.alt>-.02){a[K+7]=c.halo;a[K+26]=.9*c.halo;a[K+27]=dogsAt(s.alt)}
 // The sky of a sun that stands 42 degrees high has no bow above the ground. 1/4: the
 // light of the sun is given as what a white wall sends back.
 if(c.bow>0&&s.alt>-.03&&s.alt<.94){tables.push([24,bowTable()]);a[K+25]=c.bow*bowTop/4/65025}
 if(!realAir(s)||!Number.isFinite(s.lat)||!Number.isFinite(s.lon))return append(a,tables)
 const alt=s.alt,town=townOf(s,city),dark=smooth(-.02,-.2,alt)
 a[K+13]=.045*town*dark
 // The light of a star of magnitude 0. Eyes in a bright street see fewer of them.
 a[K+17]=STAR*(1-.65*town)
 tables.push([16,airWords(s)])
 const lights=alt<-.12?auroraOf(s):null
 if(lights?.strength>1e-4)tables.push([31,[lights.strength*smooth(-.12,-.24,alt),...lights.to,lights.gap,s.time||0,lights.red]])
 if(!almanac)return append(a,tables)
 const moon=almanac.bodies(s)[1],disc=moon.seen>-.02?almanac.moonDisc(s):null
 if(alt<.05){const stars=almanac.starTable(s),all=new Float32Array(9+stars.length);all.set(almanac.turnOf(s));all.set(stars,9);tables.push([14,all])
   if(alt<-.12){
     if(milky){tables.push([28,milky]);a[K+30]=SKY/STAR*MILKY/65025/vega}
     const m=meteorAt(s,almanac.showers(s));if(m)tables.push([29,m])
   }
 }
 if(disc){
   // By day the Moon has its true share of the sun's light. A film that is exposed for the
   // night would lose its face, an eye does not.
   const h=cos(moon.seen),night=smooth(.05,-.12,alt)
   tables.push([15,Float32Array.from([sin(moon.az)*h,sin(moon.seen),cos(moon.az)*h,disc.radius,.3*(9**night),...disc.table])])
   const light=moonlight(moon,disc,alt,town)
   if(alt<-.1&&light[1]>.0005&&moon.seen>.02){
     a[K+18]=1;a[K+19]=alt;a.set(light,K+20)
     a[3]=moon.az>PI?moon.az-2*PI:moon.az;a[4]=moon.seen
   }
 }
 return append(a,tables)
}
