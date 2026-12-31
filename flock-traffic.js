// A driver leaves the measured path of the vehicle on an 8 Hz tape.
// Use the same committed rows the traffic sees, including the horn ticks.
// Never infer an approach from how far a car moved between two pictures.
import {HZ,WIDTH} from './driven.js?v=a24778a34563'
import {clearOf,dryAt} from './traffic.js?v=a24778a34563'
import {onsets} from './onsets.js?v=a24778a34563'
const {abs,hypot,min,max,ceil}=Math
const tapes=new WeakMap()

// A horn or a sudden splash carries over a railing or a parked car.
// Check the building outlines in that case, falling back to the complete
// barrier map where there are no outlines. All points here are local.
function reaches(city,x,z,u,y,v,d,sound){
 const ground=city.floorAt,top=ground(x,z)+.3,n=ceil(d/.4)
 if(abs(y-top)>2.5)return false
 for(let k=0;k<n;k++){
   const f=k/n,X=u+(x-u)*f,Z=v+(z-v)*f
   const open=sound&&city.houses?.length?dryAt(city,X,Z,true):clearOf(city,X,Z,.21,.4)
   if(!open||ground(X,Z)>y+(top-y)*f)return false
 }
 return true
}

function roadside(tape,city,home,shy){
 const {from,rows,horn}=tape,{ox=0,oz=0}=city.roosts
 const x=home.x-ox,z=home.z-oz,ground=city.floorAt
 // Committed rows are append-only. A different map supplies new homes, a
 // replacement tape new rows. Test one new segment per tick on a live drive.
 let homes=tapes.get(rows)
 if(!homes)tapes.set(rows,homes=new WeakMap())
 let record=homes.get(home)
 if(!record||record.city!==city||record.shy!==shy||record.from!==from||record.n>rows.length)
   homes.set(home,record={city,shy,from,n:0,events:[]})
 const {events}=record
 function warn(i,loud,sound){
   const u=rows[i],v=rows[i+1],d=hypot(x-u,z-v)
   if(d>shy*(1+loud)+(sound?home.r:0))return
   const y=ground(u,v)+.65
   if(!reaches(city,x,z,u,y,v,d,sound))return
   const time=(from+i/WIDTH)/HZ+(sound?d/343:0)
   return {time,at:[u+ox,y,v+oz],loud}
 }
 for(let i=max(WIDTH,record.n);i<rows.length;i+=WIDTH){
   const dx=x-rows[i],dz=z-rows[i+1],d2=dx*dx+dz*dz
   if(d2>6.25*shy*shy||(from+i/WIDTH)/HZ<(events.at(-1)?.time??-Infinity)+3)continue
   const vx=(rows[i]-rows[i-WIDTH])*HZ,vz=(rows[i+1]-rows[i-WIDTH+1])*HZ
   const speed=hypot(vx,vz)
   if(speed<4||speed>65||dx*vx+dz*vz<2*Math.sqrt(d2))continue
   const event=warn(i,min(1.5,.35+.09*speed),false)
   if(event)events.push(event)
 }
 record.n=rows.length
 if(!horn?.length)return events
 const both=events.slice()
 for(const tick of horn){
   const i=(tick-from)*WIDTH
   if(i>=0&&i<rows.length){
     const event=warn(i,2,true)
     if(event)both.push(event)
   }
 }
 return both
}

// Keep these derived cues out of the shareable, player-authored fright
// list. Seeking back before the tape starts must be the unedited scene.
export function roadAlarms(s,city,home,row,starts){
 const afloat=home.kind==='water'
 if(!afloat&&home.kind!=='square'&&home.kind!=='lawn')return
 starts??=onsets(s)
 if(afloat&&!starts.length)return
 if(!s.drives?.length&&!starts.length)return
 let result
 if(!afloat)for(const tape of s.drives??[]){
   if(!tape.rows.length||s.time*HZ<tape.from)continue
   for(const event of roadside(tape,city,home,row.shy??3)){
     if(event.time>s.time||event.time*HZ>=(tape.to??Infinity))continue
     result??=s.startles?.slice()??[]
     result.push(event)
   }
 }
 for(const {began,source:p,loud} of starts){
   const x=p.x+(s.ox||0),z=p.z+(s.oz||0),d=hypot(x-home.x,z-home.z)
   // A bird on the water hears the impact at its own position.
   const time=afloat?began:began+d/343
   if(time>s.time||loud<.1||d>(1+loud)*(row.shy??3)+home.r)continue
   const {ox=0,oz=0}=city.roosts,y=p.y+.2
   if(!reaches(city,home.x-ox,home.z-oz,x-ox,y,z-oz,d,true))continue
   result??=s.startles?.slice()??[]
   result.push(afloat?{time,at:[x,y,z],loud,travels:true}:{time,at:[x,y,z],loud})
 }
 return result?.sort((a,b)=>a.time-b.time)
}
