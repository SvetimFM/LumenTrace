// What frightens the animals. Whoever walks into a flock, a ball that lands and a clap of
// thunder are written into the scene as `startles`: when, where and how loud. From then on
// the flight follows from the scene alone, so it can be stopped, sought and photographed.
import {flocksOf,voicesOf} from './animals.js?v=a24778a34563'
import {STRIDE,MODES} from './flock.js?v=a24778a34563'
import {speciesOf} from './species.js?v=a24778a34563'
const {hypot,min,max}=Math
const KEEP=24,LONG=500
const ground=new Set([MODES.stand,MODES.walk,MODES.peck,MODES.preen])
export function startle(s,at,loud,time=s.time){
 // What was long ago has no bird in the air any more.
 const list=(s.startles??[]).filter(q=>time-q.time<LONG&&q.time<=time)
 s.startles=[...list,{time,at:at.map(v=>+v.toFixed(2)),loud:+min(2,loud).toFixed(2)}].slice(-KEEP)
 return s.startles
}
let state=new Float32Array(64*STRIDE)
// The bird on the ground that is closest to a place of the picture: {d,row} or null.
export function nearest(s,city,[x,y,z],reach=12){
 if(!city?.roosts)return null
 const ox=s.ox||0,oz=s.oz||0
 let best=null
 for(const q of flocksOf(s,city,min(1.4,s.wildlife??1))){
   if(q.home.kind==='sky'||hypot(q.home.x-ox-x,q.home.z-oz-z)>q.home.r+reach)continue
   if(state.length<q.count*STRIDE)state=new Float32Array(q.count*STRIDE)
   q.flock.at(s.time,q.cues??s.startles??[],state)
   for(let i=0;i<q.count;i++){
     const j=i*STRIDE
     if(!ground.has(state[j+9]))continue
     const d=hypot(state[j]-ox-x,state[j+1]-y,state[j+2]-oz-z)
     if(d<reach&&(!best||d<best.d))best={d,row:q.row}
   }
 }
 return best
}
export function attach(world){
 // Whoever makes the sounds asks here who can be heard, many times a second.
 world.flocks=()=>{const s=world.scene(),city=world.city?.();return s&&city?voicesOf(s,city):[]}
 let last=null,rest=0,moved=0
 const scare=(at,loud)=>{const s=world.scene();if(!s||s.wildlife===0)return;startle(s,[at[0]+(s.ox||0),at[1],at[2]+(s.oz||0)],loud);world.redraw?.(true)}
 world.on('step',(s,_,seconds)=>{
   const now=[s.target[0]+(s.ox||0),s.target[1],s.target[2]+(s.oz||0)],before=last
   last=now;rest-=seconds
   // The eye can hang behind a vehicle or swing around it. Let the
   // actual wheels and horn disturb the birds, never a moving camera.
   if(s.riding&&!s.riding.afoot){moved=0;last=null;return}
   if(!before||!(seconds>0))return
   const way=hypot(now[0]-before[0],now[2]-before[2]),speed=way/seconds
   // A jump to another place is no step.
   if(speed>40)return
   moved=.8*moved+.2*speed
   if(rest>0||moved<.35)return
   const who=nearest(s,world.city?.(),[s.target[0],s.target[1]-1,s.target[2]])
   if(!who||who.d>(who.row.shy??3)*(.55+.25*min(2,moved)))return
   rest=2.5;scare([s.target[0],s.target[1]-1,s.target[2]],.15+.25*min(3,moved))
 })
 // Whatever lands says where and how hard.
 const place=e=>e?.at??(Number.isFinite(e?.x)?[e.x,e.y??0,e.z]:null)
 world.on('hit',e=>{
   const at=place(e),loud=e?.loud??max(.2,min(1.5,(e?.speed??e?.strength??3)/5))
   if(at&&rest<1.8){rest=2.2;scare(at,loud)}
 })
 // A tap says who it is and something that is good to know. The lens takes it as well.
 world.on('tap',({hit})=>{
   const who=hit?.animal
   if(who)world.tell?.([who.label,speciesOf(who.name)?.note].filter(Boolean).join(' · '),6000)
 })
 world.on('thunder',e=>{const s=world.scene();if(s)scare(place(e)??s.target,2)})
}
