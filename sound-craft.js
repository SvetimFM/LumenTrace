// What one hears in the craft that one flies: an engine and its propeller, four rotors, a
// burner, the air that goes by. In a balloon it is still, because it drifts with the wind.
// All pressures are those at the ear, dB over 20 micropascals.
import {levelA,pascals,p0} from './acoustics.js?v=e4181a4310c5'
const {log10,log2,max,min,round,sin,cos,sqrt,abs,PI}=Math
export const words={propeller:'The propeller',rotors:'Four rotors',burner:'The burner roars',slipstream:'The air goes by',stall:'The stall horn',wings:'Wings'}
// A shape over the octaves from 63 Hz to 8 kHz, as loud in dB(A) as is asked.
const as=(shape,loud)=>{const more=loud-levelA(shape);return shape.map(v=>v+more)}
const ROAR=[62,68,70,67,62,58,54,48],AIR=[70,70,67,63,59,54,48,40],HUM=[88,86,80,74,68,62,55,46],WHIRR=[20,34,46,56,60,60,56,48]
// Air that goes by grows with the sixth power of its speed, as noise of a flow over something
// solid does (Curle 1955). How loud it is at one speed is assumed, for each craft: a cabin
// keeps much of it out, feathers do as well.
const goesBy={plane:[76,57],glider:[64,28],gull:[60,12],drone:[48,15]}
// The cabin of a small plane: pilots read 91 to 93 dB(A) at cruise, older surveys of planes
// with one engine lie higher. Four strokes and four cylinders fire twice a turn, and two
// blades pass twice a turn: both make the same tone, 90 Hz at 2700 a minute.
const CABIN=91,CRUISE=2450
// A list of [what, dB in each octave, tones [hertz, share of the energy], where it comes from]
export function aloft(r){
 const out=[],v=abs(r.speed??0),power=max(0,min(1,r.power??0)),air=goesBy[r.craft]
 if(r.craft==='plane'){
   const revs=max(500,r.revs??0)
   out.push(['propeller',as(HUM,CABIN-18*(1-revs/CRUISE)-7*(.75-power)),[1,2,3,4].map(n=>[2*revs/60*n,[.5,.24,.12,.07][n-1]]),'ahead'])
   // A reed in the wing that sings before the wing lets go.
   if(r.warn)out.push(['stall',as(WHIRR,20),[[520,.6],[1040,.25],[1560,.15]],'left',86])
 }
 if(r.craft==='drone'&&!r.still){
   // Two blades on each of four motors that never turn quite alike. 72 dB(A) beside it is assumed.
   const hz=max(.35,(r.revs??0)/9000)*300
   out.push(['rotors',as(WHIRR,72+50*log10(hz/210)),[.985,.995,1.006,1.018].map(k=>[hz*k,.09]).concat([[hz*2.003,.12],[hz*3.01,.06]]),'below'])
 }
 // Assumed: a flame of 3 MW two metres over one's head, as loud as a shout into the ear.
 if(r.craft==='balloon'&&power>.02)out.push(['burner',as(ROAR,94+20*log10(power)),[],'above'])
 // The stroke down moves the air, the one up hardly does.
 if(r.craft==='gull'&&r.beat>.05)out.push(['wings',as(AIR,63+20*log10(r.beat*max(.05,-sin(r.flap??0)))),[],'ahead'])
 if(air&&v>3)out.push(['slipstream',as(AIR,air[0]+60*log10(v/air[1])),[],null])
 return out
}
export function craft(h,s){
 const r=s.riding
 if(!r?.craft||!(h.pace>0))return
 const [x,y,z]=h.at,a=r.yaw??0,d=sin(a),c=cos(a)
 const from={ahead:[x+2*d,y,z+2*c],left:[x+2*c+d,y,z-2*d+c],below:[x+.1*d,y-.5,z+.1*c],above:[x,y+2,z]}
 // Whoever drifts with the wind has none in the ears, and in a cabin it is the slipstream.
 const wind=h.voices.findIndex(q=>q.id==='air')
 if(wind>=0&&!r.still){
   const [old]=h.voices.splice(wind,1)
   for(let b=0;b<8;b++)h.total[b]=max(0,h.total[b]-old.l[b]**2)
   h.heard=h.heard.filter(q=>q[0]!=='wind')
 }
 for(const [what,level,tones,where,note] of aloft(r)){
   // Up where the air is thin there is less of it to shake.
   const thin=Math.exp(-max(0,y)/16000),p=Float64Array.from(level,v=>pascals(v)*thin),rest=Float64Array.from(p)
   const all=note?pascals(note)*thin:0,sings=tones.map(([hz,share])=>{
     const b=max(0,min(7,round(log2(hz/62.5))))
     if(all)return [hz,all*sqrt(share)]
     rest[b]=sqrt(max(0,rest[b]**2-p[b]**2*share))
     return [hz,p[b]*sqrt(share)]
   })
   if(where)h.place('craft-'+what,rest,from[where],{seed:what.length*7,tones:sings.length?sings:undefined})
   else{
     h.voices.push({id:'craft-'+what,seed:23,l:rest,r:rest,wide:true,send:0})
     for(let b=0;b<8;b++)h.total[b]+=rest[b]**2
   }
   h.say(what,note??levelA([...p].map(v=>20*log10(max(v,1e-12)/p0))),where&&from[where])
 }
}
