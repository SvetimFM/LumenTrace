// Everything that sounds, put together: the street of hearing.js and what lives in modules of
// its own, and the blows and flashes that other parts of the page tell of (world.emit).
import {Hearing,causes,words,phrases} from './hearing.js?v=e4181a4310c5'
import * as bells from './sound-bells.js?v=e4181a4310c5'
import * as music from './sound-music.js?v=e4181a4310c5'
import * as nature from './sound-nature.js?v=e4181a4310c5'
import * as impacts from './sound-impacts.js?v=e4181a4310c5'
import * as rooms from './sound-rooms.js?v=e4181a4310c5'
import * as voices from './sound-voices.js?v=e4181a4310c5'
import * as placed from './sound-made.js?v=e4181a4310c5'
import * as tram from './sound-rails.js?v=e4181a4310c5'
import * as sirens from './sound-sirens.js?v=e4181a4310c5'
import * as flown from './sound-craft.js?v=e4181a4310c5'
import * as church from './sound-organ.js?v=e4181a4310c5'
import {stepEnergy,groundOf} from './sound-causes.js?v=e4181a4310c5'
const all=[bells,music,nature,impacts,rooms,voices,placed,tram,sirens,flown,church]
for(const {words:more} of all)Object.assign(words,more)
causes.push(bells.bells,music.music,nature.nature,voices.voices,placed.made,sirens.sirens,sirens.horns,flown.craft,church.organ,
 // Under a roof there are neither drops from the eaves nor an umbrella.
 (h,s)=>{if(h.room)return;rooms.drip(h,s);if(placed.covered(s,h.at))rooms.umbrella(h,{...s,umbrella:true})})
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
