import {cloudSlots,cloudsOf,dogsAt} from './clouds.js?v=e4181a4310c5'
import {bowTable,bowTop} from './bow.js?v=e4181a4310c5'
import {realAir} from './air.js?v=e4181a4310c5'
import {maxPacket} from './practical.js?v=e4181a4310c5'
// The lights of the night in the packet that both kernels read: the stars and planets where
// they stand, the face of the Moon and its light on the street, and the glow over a town.
// The almanac (dist/heavens.js) and its catalogue come after the first picture (dist/sky.js).
let almanac,loading
const {min,max,sin,cos,exp,PI}=Math
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
export function heavens(given){
 return loading??=import('./heavens.js?v=e4181a4310c5').then(async m=>{await m.ready(given);return almanac=m}).catch(e=>{loading=null;throw e})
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
 a[K+17]=2.3e-5*(1-.65*town)
 if(!almanac)return append(a,tables)
 const moon=almanac.bodies(s)[1],disc=moon.seen>-.02?almanac.moonDisc(s):null
 if(alt<.05){const stars=almanac.starTable(s),all=new Float32Array(9+stars.length);all.set(almanac.turnOf(s));all.set(stars,9);tables.push([14,all])}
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
