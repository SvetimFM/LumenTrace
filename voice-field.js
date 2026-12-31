// Squared pressure at the ear divided by that at 45 dB(A). A separate
// system for each connected set of conversations. No camera, microphone,
// audio callbacks or previous-frame iterates enter this calculation.
import {canvasShare,rainOn,rateOf} from './rain-sound.js?v=a24778a34563'
import {levelA} from './acoustics.js?v=a24778a34563'
const {min,max,sqrt,log10}=Math
export const normal=57.4
const base=10**((normal-45)/10),limit=10**1.2
// ISO 9921 annex A and Rindel, Applied Acoustics 71 (2010) 1156.
// Use 0.5 dB/dB above 45 and cap the increase at 12 dB.
export const effort=noise=>normal+min(12,.5*max(0,(noise??0)-45))
const canvas=10**((levelA(rainOn('awning',40))-45)/10)
const rainRate=q=>(q?.fall<0?0:q?.rain||rateOf(q?.fall))/40
// A quiet 32 dB(A) background and 55.5 dB(A) over stone at 40 mm/h.
const quiet=10**(-1.3),patter=10**((55.5-45)/10)
export function outdoors(sky){
 return effort(45+10*log10(max(quiet,patter*rainRate(sky))))
}

// Let y be emitted power relative to normal speech. Each row of
// links holds pairs of (source index, nonnegative pressure gain).
// y_i = clamp(sqrt(background_i + sum_j gain_ij duty_j y_j)).
// In log power the slope sum is at most 1/2, even in a full room.
// Two in-place buffers, always starting from normal speech. 12 steps
// bound the error by 12/4096 dB independently of the initial noise.
export function equilibrium(rows,background,duty,y,work){
 y.fill(1)
 let p=y,q=work
 for(let pass=0;pass<12;pass++){
   let change=0
   for(let i=0;i<rows.length;i++){
     let e=background[i]
     const links=rows[i]
     for(let k=0;k<links.length;k+=2){
       const j=links[k]
       e+=links[k+1]*duty[j]*p[j]
     }
     const v=q[i]=min(limit,sqrt(max(1,e)))
     change=max(change,v-p[i])
   }
   if(change<.0002){if(q!==y)y.set(q);break}
   const r=p;p=q;q=r
 }
 return y
}
const places=new WeakMap()
function table(g){
 let x=0,y=0,z=0
 for(const a of g.people){
   x+=a.x;z+=a.z
   y+=a.spot.act==='sit'?a.spot.y+.78:(a.spot.floor??0)+1.55
 }
 const n=g.people.length,seat=g.people[0].spot
 return {g,x:x/n,y:y/n,z:z/n,roof:seat.canopy,room:seat.room?(seat.enclosure??true):null,links:[]}
}
// Include the actual single seats. A guest who has no companion
// contributes no speech unless somebody greets them. A tagged room
// has a diffuse term, estimated from its surface and occupancy.
export function neighbours(groups,rooms,activity){
 const seats=groups.filter(g=>g.talk||g.people[0].spot.act==='sit').map(table)
 const area=new Map()
 if(rooms)for(const r of rooms){
   const w=r.b-r.a
   area.set(r.i,2*.18*(r.d*w+(r.d+w)*r.top))
 }
 for(const a of seats)if(area.has(a.room))area.set(a.room,area.get(a.room)+.45*a.g.people.length)
 for(let i=1;i<seats.length;i++){
   const a=seats[i]
   for(let j=0;j<i;j++){
     const b=seats[j]
     if(a.room!==b.room)continue
     const d=(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2
     // Average across source directions. Smoothly taper the direct
     // term over the last few metres of a 14 m neighbourhood.
     const direct=.55*max(0,min(1,(196-d)/96))/max(1,d)
     const A=area.get(a.room)
     const gain=base*(direct+(A>0?4*10**.8/A:0))
     if(gain>0){
       const aim=base*direct/sqrt(max(.01,d))
       a.links.push(b,gain,aim);b.links.push(a,gain,aim)
     }
   }
 }
 // Solve only islands that somebody actually asks about. This includes
 // offscreen neighbours, up to the last link in each component.
 for(const seed of seats){
   if(seed.island)continue
   const group=[seed],rows=[],island={group,rows,activity}
   seed.island=island;seed.index=0
   for(const a of group){
     const row=[]
     for(let k=0;k<a.links.length;k+=3){
       const b=a.links[k]
       if(!b.island){b.island=island;b.index=group.length;group.push(b)}
       row.push(b.index,a.links[k+1])
     }
     rows.push(row)
     places.set(a.g,a)
   }
   const vector=()=>new Float64Array(group.length)
   Object.assign(island,{noise:vector(),duty:vector(),power:vector(),work:vector()})
 }
}
export function speakingLevel(g,time,sky,greeting){
 const a=places.get(g)
 if(!a)return outdoors(sky)
 const state=a.island,rate=rainRate(sky),drift=sky?.drift??0
 if(state.time!==time||state.rate!==rate||state.drift!==drift||state.greeting!==greeting){
   const {group,rows,noise,duty,power,work,activity}=state
   const rain=patter*rate,cloth=canvas*rate**1.63
   for(let i=0;i<group.length;i++){
     const t=group[i]
     const share=cloth&&t.roof?canvasShare(t.roof,t.x,t.y,t.z,drift):0
     noise[i]=quiet+rain*(t.room!=null?.01:1)+cloth*share
     duty[i]=activity(t.g,time,greeting)
   }
   equilibrium(rows,noise,duty,power,work)
   state.time=time;state.rate=rate;state.drift=drift;state.greeting=greeting
 }
 return normal+10*log10(state.power[a.index])
}

// A free listener can turn toward neighbouring voices without
// recognising words or seeing the speaker. Compare directional
// energy to the whole local background, diffuse energy included.
// Opposite directions cancel continuously as speakers trade places.
export function overheard(g,time,sky,greeting){
 const a=places.get(g)
 if(!a||!a.links.length)return null
 speakingLevel(g,time,sky,greeting)
 const {power,duty,noise}=a.island
 let x=0,y=0,z=0,total=noise[a.index]+.8
 for(let k=0;k<a.links.length;k+=3){
   const b=a.links[k],dutyPower=duty[b.index]*power[b.index]
   const direct=a.links[k+2]*dutyPower
   total+=a.links[k+1]*dutyPower
   x+=direct*(b.x-a.x);z+=direct*(b.z-a.z)
   y+=direct*(b.y-a.y)
 }
 const length=sqrt(x*x+z*z)
 if(length<1e-6)return null
 return {x:x/length,y:y/length,z:z/length,weight:length/total}
}
