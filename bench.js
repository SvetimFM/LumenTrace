// The camera rides the same hull as the passengers. Its design
// waterline already includes the usual crew. A visitor occupying a
// vacant place adds weight. Taking somebody's place adds none.
import {waterline} from './waterline.js?v=a24778a34563'
import {roadY,trailOf,WAKE} from './tyre-tracks.js?v=a24778a34563'
const {abs,atan,cos,sin,exp,min,sqrt,PI}=Math
const taken={car:.3,truck:.4,bus:.55,tram:.5,boat:.6,hitch:.4}
export function passenger(who,k,plan,optional){
 const seed=(who*613.71+k*.61803+.137)%1
 return optional&&seed*97.31%1>(taken[plan]??.5)?null:seed
}

const mass=70,rho=1025,g=9.81,span=.218,hold=1.18
// A seated person moves towards a point on the bench like a critically
// damped mass. Roll responds to that moving load as a second oscillator.
// Take the design centre of gravity at the centre of buoyancy. Effective
// moving depth, gyration radius (including entrained water), damping
// and the passenger's response time are estimates, not vessel data.
const modes=new WeakMap()
export function response(row){
 let mode=modes.get(row)
 if(mode)return mode
 const {area,xx}=waterline(row),depth=.14*row.wide,radius=.39*row.wide
 const inertia=rho*area*depth*radius**2
 const w2=rho*g*xx/inertia,a=.36*sqrt(w2),b=sqrt(w2-a*a)
 // For unit shift, x(t) = 1 - (1 + qt) exp(-qt).
 // R'' + 2a R' + w² R = w² x. Match the exp(-qt) terms,
 // then add the free motion required for zero initial velocity.
 const q=10,d=q*q-2*a*q+w2,B=-q*w2/d,A=(-w2+2*(q-a)*B)/d
 const C=-1-A,D=(q*A-B+a*C)/b
 const gain=mass/(rho*xx)
 const slide=t=>t<=0?0:1-(1+q*t)*exp(-q*t)
 const roll=t=>t<=0?0:gain*(1+(A+B*t)*exp(-q*t)+exp(-a*t)*(C*cos(b*t)+D*sin(b*t)))
 modes.set(row,mode={slide,roll,w2,a,gain})
 return mode
}

// One tap leans over and comes back. A second tap can change the
// destination in mid-move. It leaves the position and velocity intact.
export function shiftSeat(s,a,side){
 if(a?.row?.name!=='sandolo'||s.riding?.actor?.[0]!==a.seed||s.riding.seat!==1||side!==1&&side!==-1)return false
 // At most 13 s of ring-down and 9.75 s of travel after release.
 const t=s.time,prior=s.seatShifts?.filter(e=>e[0]<t&&e[0]>=t-24)??[]
 s.seatShifts=[...prior,[t,a.seed,side]]
 return true
}
const schedules=new WeakMap()
function schedule(list,seed,row){
 if(!list?.length)return
 let index=schedules.get(list)
 if(!index)schedules.set(list,index=new Map())
 if(index.has(seed))return index.get(seed)
 let tr
 for(const [time,who,dir] of list){
   if(who!==seed||!Number.isFinite(time)||dir!==1&&dir!==-1)continue
   tr??={events:[],mode:response(row),samples:new Map()}
   const prev=tr.events.at(-1)
   if(prev)prev.end=min(time,prev.end)
   tr.events.push({time,end:time+hold,amount:dir*span})
 }
 index.set(seed,tr)
 return tr
}
function at(track,t,step){
 let sum=0
 for(const {time,end,amount} of track.events){
   if(time>=t)break
   if(t-end<13)sum+=amount*(step(t-time)-step(t-end))
 }
 return sum
}
export function seatLoad(s,a,row){
 const guest=s?.riding,aboard=guest&&guest.actor?.[0]===a.seed&&!guest.out&&Number.isInteger(guest.seat)
 const track=row.name==='sandolo'?schedule(s?.seatShifts,a.seed,row):null
 if(!track&&!aboard)return null
 let heave=0,pitch=0,heel=0,u=0
 if(aboard){
   const k=guest.seat,c=row.crew?.[k]
   if(c&&passenger(a.look??a.seed,k,row.plan,c[0].endsWith('*'))===null){
     const f=waterline(row),volume=mass/rho
     heave=-volume/f.area
     pitch=atan(-volume*c[3]/f.zz)
     heel=atan(volume*c[1]/f.xx)
   }
 }
 if(track){
   u=at(track,s.time,track.mode.slide)
   heel+=at(track,s.time,track.mode.roll)
 }
 return {track,u,heel,pitch,heave}
}

// A quarter-second sample of the changing immersion. Each source
// releases as much water as its partner draws in. Start at the actual
// trail point so a wake is left behind as the boat moves on.
function turn(track,k){
 const found=track.samples.get(k)
 if(found!==undefined)return found
 const t=k*.25
 if(t<=track.events[0].time||t>track.events.at(-1).end+13)return 0
 const angle=at(track,t,track.mode.roll)
 track.samples.set(k,angle)
 return angle
}
export function rollWash(a,time,emit){
 const track=a.trim?.track
 if(!track)return
 const {B,u,v,transfer}=waterline(a.row),r=1.16*B
 // An equivalent Gaussian column with the initial width used by
 // packetInto. Its integral is π width² / .86 times its amplitude.
 const scale=.5*transfer*.86/(PI*(.75*r)**2*.067*r)
 let x,z,k
 const y=roadY(a)
 trailOf(a,time,(X,Z,age)=>{
   if(k!==undefined){
     const t=time-.25*k,change=turn(track,k)-turn(track,k-1)
     if(t>=0&&t<9.75&&abs(change)>1e-6){
       const h=Math.hypot(x-X,z-Z)
       const c=h?(z-Z)/h:cos(a.angle),d=h?(x-X)/h:sin(a.angle)
       for(let side=-1;side<=1;side+=2)for(let end=-1;end<=1;end+=2){
         emit(x+side*u*c+end*v*d,y,z-side*u*d+end*v*c,0,1,0,change*side<0?1:-1,
           r,t,0,abs(change)*scale,WAKE,a)
       }
     }
   }
   x=X;z=Z;k=Math.round((time-age)*4)
 })
}
