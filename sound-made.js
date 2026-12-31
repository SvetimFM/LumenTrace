// What people place in the world and what it sounds like: a fire crackles, a fountain splashes, a
// clock ticks, a radio plays. A record of scene.made says it by its kind, or with
// does:{sound:'name'} (sounds below are the names). Only the nearest few are heard.
import {pascals,levelA} from './acoustics.js?v=a24778a34563'
import {chance} from './sound-impacts.js?v=a24778a34563'
import {splashes} from './onsets.js?v=a24778a34563'
import {waterPower} from './sound-nature.js?v=a24778a34563'
import {streetHeat,flowing} from './street-heat.js?v=a24778a34563'
import * as music from './sound-music.js?v=a24778a34563'
import * as bells from './sound-bells.js?v=a24778a34563'
const {hypot,min,max,floor,log10,sin,PI}=Math
const to=(row,level)=>{const k=level-levelA(row);return row.map(v=>v+k)}
// A camp fire: a low roar of the flames and the crack of sap that boils in the wood. 52 dB(A) at 1 m (assumed).
// The roar is strongest below 125 Hz and falls by 6 dB an octave (Crighton and others, Modern Methods in Analytical Acoustics, ch. 13).
const flames=to([60,55,50,44,38,33,28,22],52+8)
const each=(h,id,rate,work)=>{for(let n=floor(h.from*rate)-1;n<=h.until*rate;n++){const when=h.due((n+chance(id,n,1))/rate);if(when!==null)work(n,when)}}
export const sounds={
 fire(h,r,at,d,s){
   const source=s&&streetHeat(s).byRecord.get(r)
   const power=source?.power??1
   if(source&&(source.dx||source.dz))at=[at[0]+source.dx,at[1],at[2]+source.dz]
   if(power<=.0001)return null
   const flicker=1+.22*sin(5.3*h.time+r.id)+.15*sin(11.9*h.time+2*r.id),big=sizeOf(r)*Math.sqrt(power)
   h.place('m'+r.id,h.press(flames.map(v=>v+20*log10(big)),d,h.way(8e6+r.id,at[0],at[1]-h.ground,at[2])).map(v=>v*flicker),at,{seed:r.id*7+3,send:h.back(d)})
   if(d<40)each(h,r.id,9,(n,when)=>{
     if(chance(r.id,n,2)>.42*power)return
     const k=chance(r.id,n,3),p=pascals(44+22*k*k)
     h.shoot([at[0]+.3*(chance(r.id,n,4)-.5),at[1]+.2,at[2]+.3*(chance(r.id,n,5)-.5)],{when,bands:[0,.02,.1,.3,.8,1,.7,.3].map(v=>v*p),decay:.003+.006*chance(r.id,n,6),attack:.001,seed:r.id*991+n})
   })
   return ['fire',52+20*log10(big/max(1,d))]
 },
 fountain(h,r,at,d){
   h.place('m'+r.id,h.press(waterPower({kind:'fountain',size:2*sizeOf(r)}),d,h.way(8e6+r.id,at[0],1,at[2])),[at[0],at[1]+.5,at[2]],{seed:r.id*7+5,send:h.back(d)})
   return ['splash',72-20*log10(max(1,d))]
 },
 clock(h,r,at,d){
   if(d<9)for(let n=floor(h.from);n<=h.until;n++){
     const when=h.due(n),p=pascals(33)
     // The two sides of an escapement are never quite alike.
     if(when!==null)h.shoot(at,{when,bands:[0,0,.1,.3,.8,1,.5,.2].map(v=>v*p),decay:.004,tones:[[n&1?2350:2700,n&1?2350:2700,p,.012]],seed:n&1023})
   }
   return ['clock',22-20*log10(max(1,d))]
 },
 bell(h,r,at,d){
   for(let n=floor(h.from/4);n<=h.until/4;n++){const when=h.due(n*4+r.id%4);if(when!==null)bells.strike?.(h,{at,kg:60*sizeOf(r)**3,seed:r.id,when,loud:78})}
   return ['a bell',66-20*log10(max(1,d))]
 },
 radio(h,r,at,d,s){music.playAt?.(h,s,{at,seed:r.id*131+7,mood:['jazz','solo','dance'][r.id%3],loud:62});return null},
 hum(h,r,at,d){
   const p=pascals(40)/max(1,d)
   h.place('m'+r.id,Array(8).fill(0),at,{seed:r.id,tones:[[100,p],[200,p*.5],[300,p*.35],[400,p*.12]],send:h.back(d)})
   return ['hum',34-20*log10(max(1,d))]
 }
}
sounds.music=sounds.radio;sounds.water=sounds.fountain;sounds.campfire=sounds.fire;sounds.tick=sounds.clock
const own=[[/^fire:/,'fire'],[/^fountain:/,'fountain'],[/^thing:.*(clock)/,'clock'],[/^thing:.*(radio|record-player|gramophone|jukebox)/,'radio']]
export const words={slosh:'A splash',fire:'A fire crackles',splash:'A fountain',clock:'A clock ticks','a bell':'A bell',hum:'Something hums'}
export const soundOf=r=>Object.hasOwn(sounds,r.does?.sound??'')?r.does.sound:
 r.what?.startsWith('fountain:')&&!flowing(r)?null:own.find(([t])=>t.test(r.what??''))?.[1]??null
const sizeOf=r=>max(.3,min(3,typeof r.size==='number'?r.size:1))
const known=new WeakMap()
// An impact is known only at the physics step where the object reaches
// water. Check the interval actually heard, not the scheduler's lookahead.
// The pressure pulse is followed by a shorter, higher spray sound.
function splashSounds(h,s){
 for(const {began,loud,source:{x,y,z}} of splashes(s)){
   if(began<=(h.last??h.time-1e-6)||h.time-began>.25)continue
   const d=hypot(x-h.at[0],y-h.at[1],z-h.at[2])
   if(d>65)continue
   const seed=Math.imul(Math.round(began*4096),131)^Math.round(317*x+719*z)
   const p=pascals(71)*loud,when=h.now+.008,at=[x,y+.04,z]
   h.shoot(at,{when,travels:true,bands:[.15,.53,1,.88,.62,.48,.31,.08].map(v=>v*p),attack:.002,decay:.031+.018*loud,seed})
   h.shoot(at,{when:when+.034,travels:true,bands:[0,.02,.07,.14,.29,.35,.23,.12].map(v=>v*p),attack:.011,decay:.066+.03*loud,seed:seed^731})
   h.say('slosh',71+20*log10(loud/max(1,d)),at)
 }
}
export function made(h,s){
 if(!(h.pace>0))return
 if(s.ripples?.length||s.ripple)splashSounds(h,s)
 const list=s.made
 if(!list?.length)return
 let mine=known.get(list)
 if(!mine||mine.n!==list.length)known.set(list,mine={n:list.length,list:list.filter(r=>Array.isArray(r.at)&&soundOf(r))})
 const near=[]
 for(const r of mine.list){const d=hypot(r.at[0]-h.at[0],r.at[1]+.5-h.at[1],r.at[2]-h.at[2]);if(d<90)near.push([d,r])}
 for(const [d,r] of near.sort((a,b)=>a[0]-b[0]).slice(0,4)){
   const at=[r.at[0],r.at[1]+.4,r.at[2]],told=sounds[soundOf(r)](h,r,at,d,s)
   if(told&&told[1]>14)h.say(...told,at)
 }
}
// Whether somebody has put an open umbrella over the place of the ear.
export const covered=(s,at)=>!!s.umbrella||!!s.made?.some(r=>/^thing:umbrella$/.test(r.what)&&hypot(r.at[0]-at[0],r.at[2]-at[2])<.6&&r.at[1]<at[1]+.7&&r.at[1]>at[1]-2.2)
