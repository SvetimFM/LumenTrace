// Everything that sounds, put together: the street of hearing.js and what lives in modules of
// its own, and the blows and flashes that other parts of the page tell of (world.emit).
import {Hearing,causes,words,phrases} from './hearing.js?v=a24778a34563'
import * as bells from './sound-bells.js?v=a24778a34563'
import * as music from './sound-music.js?v=a24778a34563'
import * as nature from './sound-nature.js?v=a24778a34563'
import * as impacts from './sound-impacts.js?v=a24778a34563'
import * as rooms from './sound-rooms.js?v=a24778a34563'
import * as voices from './sound-voices.js?v=a24778a34563'
import * as placed from './sound-made.js?v=a24778a34563'
import * as tram from './sound-rails.js?v=a24778a34563'
import * as sirens from './sound-sirens.js?v=a24778a34563'
import * as flown from './sound-craft.js?v=a24778a34563'
import * as church from './sound-organ.js?v=a24778a34563'
import {stepEnergy,groundOf} from './sound-causes.js?v=a24778a34563'
import {canopyOnFoot} from './actors.js?v=a24778a34563'
import {beneath,catchment} from './rain-cloth.js?v=a24778a34563'
const all=[bells,music,nature,impacts,rooms,voices,placed,tram,sirens,flown,church]
for(const {words:more} of all)Object.assign(words,more)
causes.push(bells.bells,music.music,nature.nature,voices.voices,placed.made,sirens.sirens,sirens.horns,flown.craft,church.organ,overhead)
// Local receivers under moving cloth. The pose includes both the
// shift to avoid other pedestrians and ducking under a shop awning.
// Use a few metres around the ears even when the camera looks away.
export function rainAbove(h,s,city){
 const {at,sky}=h
 if(!city?.population||!(sky?.fall>0)||!sky?.shelter)return
 const nearby=[],caps=[]
 for(const a of city.population){
   if(a.car||a.route?.pet||Math.abs(a.x-at[0])>1.95||Math.abs(a.z-at[2])>1.95)continue
   const q=canopyOnFoot(s,a,sky)
   if(!q||q[1]+.48<at[1]||q[1]-1.1>at[1])continue
   nearby.push(q)
   const on=beneath(q,...at)
   if(on)caps.push({q,on})
 }
 if(!caps.length)return
 const shades=city.shades?.filter(l=>Math.hypot(l.x-at[0],l.z-at[2])<l.w+l.out+3)
 let area=0,energy=0
 for(const {q,on} of caps){
   const r=catchment(q,sky,shades,nearby,at)
   area+=on*r.area
   energy+=on*r.energy
 }
 return {area,energy}
}
function overhead(h,s,around){
 if(h.room)return
 rooms.drip(h,s,around)
 if(placed.covered(s,h.at))rooms.umbrella(h,{...s,umbrella:true})
 else{
   const cloth=rainAbove(h,s,around.city)
   if(cloth)rooms.umbrella(h,s,{cloth})
 }
}
// What calls somebody is picked out of the noise (Hearing.pick), each kind by its loudest.
bells.bells.call='bell';music.music.call='music';nature.nature.call='animal';voices.voices.call='voice';church.organ.call='organ'
export {phrases}
// The first picture of the hearing takes ten times as long as all others, because nothing of it
// has run before. Somebody listens unheard, one cause at a time, while the page has a moment.
export function *warm(s,around){
 const nobody=new Listener(),all=nobody.causes
 for(const some of [[],...all.map(f=>[f]),all]){nobody.causes=some;nobody.hear(s,around);yield}
}
export class Listener extends Hearing{
 constructor(){
   super()
   const blows=impacts.impacts(),told=[]
   // What others tell of comes between two pictures, and is heard in the next one.
   const cause=h=>{
     for(const [what,e] of told.splice(0)){
       if(what==='foot'){const {energy,ring}=stepEnergy(groundOf(e.ground??'stone'),{sole:'leather',wet:h.sky.wet});h.step(e.seed??1,energy,ring,e.at,h.now+.02)}
       else blows[what](h,what==='thunder'?{...e,time:h.time+(e.delay??0)}:e)
     }
     blows.cause(h)
   }
   cause.forget=()=>{told.length=0;blows.forget()}
   const rails=tram.rails()
   cause.call='blow';rails.call='signal'
   this.causes.push(cause,rails)
   this.tell=(what,e)=>{if(Array.isArray(e?.at)&&e.at.every(Number.isFinite)&&told.length<24)told.push([what,e])}
 }
}
