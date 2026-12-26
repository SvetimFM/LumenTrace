// The bell of a tram: two strokes when it pulls away from its stop, for whoever still stands
// before it. What its wheels say is in sound-causes.js.
import {pascals} from './acoustics.js?v=1f299a82ae99'
const {hypot,max,log10}=Math
export const words={gong:'A tram rings and pulls away'}
// A steel shell of a hand's width under the floor, struck by a hammer: the partials of a small
// gong and how long each rings, s (assumed, as is the level: 76 dB at 7.5 m).
const PARTIALS=[[1,.34,1.1],[1.51,.3,.8],[2.02,.22,.6],[2.74,.2,.4],[3.76,.1,.22]],LOUD=76+20*log10(7.5)
const rows=PARTIALS.reduce((n,q)=>n+q[1]**2,0)**.5
export function rails(){
 let stood=new Map()
 const cause=(h,s,{city}={})=>{
   for(const a of city?.population??[]){
     if(a.row?.name!=='streetcar')continue
     const x=a.x,z=a.z,d=hypot(x-h.at[0],z-h.at[2]),id=a.seed+(a.id??0)*7
     if(d>160){stood.delete(id);continue}
     const still=Math.abs(a.speed||0)<.35
     if(!still&&stood.get(id)){
       const from=[x,h.ground+.6,z],more=h.way(id,x,.6,z),hz=690+a.seed%7*22
       // It has to be off before the ear knows: the two strokes follow at once.
       for(const k of [0,.27])h.shoot(from,{when:h.now+.03+k/max(.05,h.pace),more,attack:.003,tones:PARTIALS.map(([n,p,ring])=>[hz*n,hz*n,pascals(LOUD-(k?1.5:0))*p/rows,ring])})
       h.say('gong',76-20*log10(max(1,d/7.5))-(more>0?10:0),from)
     }
     stood.set(id,still)
   }
 }
 cause.forget=()=>{stood=new Map()}
 return cause
}
