// How whatever drives, sails or runs on rails goes on, one step at a time. A body
// only knows its way (ways.js), how far it has come, and what lies ahead: the one
// in front, a light, a stop, a zone that others cross.
//
// Nobody enters a zone without a permit, and nobody gets one before there is room
// behind the zone for the whole vehicle. So nobody ever has to stand in one, and
// since everybody leaves the map at the end of their way, nobody waits for good.
// A permit holds until the zone is left. Who has it is blocked only by bodies and
// by older permits.
import {cycle} from './scramble.js?v=a24778a34563'
import {gap,overlap} from './contact.js?v=a24778a34563'
import {overRoad} from './footways.js?v=a24778a34563'
import {gap as before,signalAt,stopping} from './junctions.js?v=a24778a34563'
import {rides,limitAt,reservations} from './ways.js?v=a24778a34563'
const {abs,min,max,cos,sin,sqrt,hypot,floor,ceil}=Math
// What the solver keeps of each vehicle behind the first eight numbers that all
// participants share: where a permit ends and begins and since when it holds, how
// long it has waited for one (or when it left the map), how long it still stands
// at a stop, how many stops it has left behind, whether it brakes, for whom it waits
// (1 more than their number, 0 for nobody), whether that is for room, and how its body
// stands on its springs (sway.js).
const words=['claim','gate','since','held','dwell','stop','brake','by','full','dive','diving','heel','heeling']
export const recall=(a,old,j)=>words.forEach((w,i)=>a[w]=old?old[j+8+i]:0)
export const record=(a,data,j)=>words.forEach((w,i)=>data[j+8+i]=a[w])
const share=(a,k)=>a.seed*k%1
// What follows from somebody's place and speed is worked out when it is needed.
const forget=a=>{a.over=a.firm=null;a.turns=undefined}
// Where a vehicle is, from how far it has come, and the ground that it fills there.
// Pictures only ask for the first.
export const outlineOf=a=>{const out=[];rides(a.line,a.row,a.travel,out);return out}
export function seat(a,bare=false){
 const p=bare?rides(a.line,a.row,a.travel):rides(a.line,a.row,a.travel,a.bodies??=[],true)
 a.x=p.x;a.z=p.z;a.angle=p.angle;a.steer=p.steer;a.folds=p.folds;a.way=p.way;a.drawn=p.drawn
 a.lift=p.lift;a.climb=p.climb;a.nods=p.nods
 a.c=cos(p.angle);a.d=sin(p.angle)
 forget(a)
 const {decks,loop,d}=a.line
 if(decks.length){
   const t=loop?a.travel-floor(a.travel/d)*d:a.travel
   a.bridge=decks.some(e=>t>=e[0]-1&&t<=e[1]+1)?1:0
 }
}
// The boxes that a vehicle fills between two places of its way, one every `step`
// metres and a little wider than itself. In a bend a corner reaches out between
// two boxes: there they are close enough for three degrees each. They are counted
// from the end: while it drives there the rest of them stays where it was, and who
// stands beside them does not find themselves inside.
function swept(a,from,to,step=2,more=0){
 const out=[],n=max(1,ceil((to-from)/step-1e-6))
 let last,before
 function add(s){
   const at=[]
   rides(a.line,a.row,s,at)
   for(const b of at){b.w+=more;b.l+=more;out.push(b)}
   return at
 }
 for(let i=0;i<=n;i++){
   const s=i?max(from,to-(n-i)*step):from,at=add(s)
   if(last){
     let turn=0
     for(let k=0;k<at.length;k++)turn=max(turn,abs(at[k].d*last[k].c-at[k].c*last[k].d))
     for(let k=1,m=ceil(turn/.052);k<m;k++)add(s-(s-before)*k/m)
   }
   last=at;before=s
 }
 return out
}
// The rectangle of the map that a list of boxes lies in, worked out once for each list.
// Most of those that are compared are far apart. rides() moves boxes and forgets it.
function frame(list){
 if(list.frame)return list.frame
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
 for(const {x,z,c,d,w,l,radius} of list){
   const u=radius||w*abs(c)+l*abs(d),v=radius||l*abs(c)+w*abs(d)
   x0=min(x0,x-u);x1=max(x1,x+u);z0=min(z0,z-v);z1=max(z1,z+v)
 }
 return list.frame={x0,x1,z0,z1}
}
const apart=(p,q)=>p.x0>q.x1||q.x0>p.x1||p.z0>q.z1||q.z0>p.z1
function outside({x,z,c,d,w,l,radius},f){
 const u=radius||w*abs(c)+l*abs(d),v=radius||l*abs(c)+w*abs(d)
 return x-u>f.x1||x+u<f.x0||z-v>f.z1||z+v<f.z0
}
function touches(list,others){
 const f=frame(others)
 if(apart(frame(list),f))return false
 for(const a of list)if(!outside(a,f))for(const b of others)if(overlap(a,b))return true
 return false
}
// The ground that somebody on foot needs: where they are and the rest of their way
// over the road, each piece with the metres to there. Who still stands at the kerb
// only counts after some seconds, much sooner at a crossing, and for whoever has
// waited less. Those who are still on their way to it are let through, but not by
// somebody who has waited for LONG.
const PATIENCE=6
export const LONG=8
export function strip(x,z,X,Z,at=0){
 const l=hypot(X-x,Z-z)
 return {x:(x+X)/2,z:(z+Z)/2,c:l>1e-6?(Z-z)/l:1,d:l>1e-6?(X-x)/l:0,w:.3,l:l/2+.1,at}
}
function course(o){
 if(o.course)return o.course
 const out=o.course=[o]
 const {lap,way}=o.route??{}
 if(!o.person||!o.road&&!(o.cruise&&(!o.wait||o.wait>(way?1:PATIENCE))))return out
 out.wait=o.road?Infinity:o.wait||LONG
 if(way)out.push(strip(o.x,o.z,...way[1]))
 else if(lap)overRoad(lap,o.at,1.2,(...piece)=>out.push(strip(...piece)))
 else{
   const x=(o.goalX??o.x)+2.4*(o.vx??0)-o.x,z=(o.goalZ??o.z)+2.4*(o.vz??0)-o.z,l=max(1e-6,hypot(x,z)),k=min(4.5,l)/l
   out.push(strip(o.x,o.z,o.x+x*k,o.z+z*k))
 }
 return out
}
const alike=(a,b)=>a.c*b.c+a.d*b.d>.5
// Which lane it is, or which way from one lane to another, somewhere on a line.
function stream({parts},s){
 const p=parts.find(p=>p.end>s)??parts.at(-1)
 return p?.lane??p?.after+'>'+p?.into
}
// Does b drive in front of somebody whose way leads over these streams?
const leader=(b,line,streams)=>b.line===line||streams.includes(stream(b.line,b.travel+b.half))&&streams.includes(stream(b.line,b.travel-b.half))
// What a vehicle has a permit for from here on.
function reserve(a){
 a.ahead=a.claim?swept(a,a.travel,max(a.travel,a.claim-a.half),1.25,.05):null
 spread(a)
}
// How far from its middle a vehicle, or the ground that it asks for, can be met.
function spread(a){
 a.reach=a.half+1
 for(const list of [a.ahead,a.intent,a.request,a.keep])if(list)for(const o of list){
   const x=o.x-a.x,z=o.z-a.z
   a.reach=max(a.reach,sqrt(x*x+z*z)+o.l+o.w)
 }
}
// How far somebody is certain to get before they have to wait for a permit or a
// stop: up to there, or as close to the one in front as that one leaves room when
// it has moved up itself. Between two zones nobody can come in from the side, so
// that this stays true. A permit only counts from the gate on: before it, one can
// still give it back.
function sure(a,all){
 if(a.sure!==undefined)return a.sure
 const {line,half}=a,front=a.travel+half,since=a.claim&&front>a.gate?max(front,a.claim):front
 a.sure=front
 let end=front+60
 const zone=zonesOf(a,since,end+4).find(z=>z.a>since-.1),stop=a.row.halts&&line.stops[a.stop]
 if(zone)end=min(end,max(since,zone.hold))
 if(stop&&stop.at>front)end=min(end,stop.at)
 const at=[]
 let s=a.travel+1
 const near=all.filter(b=>b!==a&&abs(b.x-a.x)<70+b.half&&abs(b.z-a.z)<70+b.half)
 for(;s+half<end&&near.length;s+=2){
   rides(line,a.row,s,at)
   for(let i=0;i<near.length;i++){
     const b=near[i],o=outside(at[0],frame(b.bodies))?null:b.bodies.find(o=>overlap(at[0],o))
     if(!o)continue
     end=min(end,s+half-2+(alike(at[0],o)?max(0,sure(b,all)-b.travel-b.half):0)-1.4)
     near.splice(i--,1)
   }
 }
 return a.sure=max(front,end)
}
// How somebody lies who has got as far as they can.
function rest(a,all){
 if(a.rest)return a.rest
 const s=sure(a,all)-a.half,at=[]
 rides(a.line,a.row,s,at)
 return a.rest=at
}
// The next seconds of whoever has the right of way somewhere, as far as the next
// light lets them go. Who is about to stop still needs the way to there.
function intent(a,time){
 a.intent=null
 if(a.speed<.05)return
 const front=a.travel+a.half,reach=front+min(a.speed<1.5?a.speed*a.speed/(2*softOf(a))+.8:3.2*a.speed,halt(a,time))
 for(const list of [a.line.prior,reservations(a.line,a.row)])for(const zone of zonesOf(a,front-2*a.half,reach,list)){
   const from=max(a.travel,zone.a-a.half),to=min(zone.b+a.half,reach-a.half)
   if(to>from)(a.intent??=[]).push(...swept(a,from,to))
 }
}
// The zones between two places. A loop has them again and again.
const none=[]
function zonesOf(a,from,to,zones=reservations(a.line,a.row)){
 const {line}=a
 if(!line.loop){
   let i=0,j
   while(i<zones.length&&zones[i].b<=from)i++
   for(j=i;j<zones.length&&zones[j].a<to;)j++
   return i===j?none:zones.slice(i,j)
 }
 const out=[],n=floor(from/line.d)
 for(let k=n-1;k<=n+1;k++)for(const z of zones)if(z.b+k*line.d>from&&z.a+k*line.d<to)
   out.push({...z,a:z.a+k*line.d,b:z.b+k*line.d,hold:z.hold+k*line.d,gate:z.gate+k*line.d})
 return out.sort((a,b)=>a.a-b.a)
}
// Does b stand because of somebody who stands because of … a? Then b goes nowhere
// before a does, and to let b go first would be to wait for good.
function waits(b,a){
 for(let k=0;b&&k<50;k++){
   if(b.speed>.05)return false
   b=b.next
   if(b===a)return true
 }
 return false
}
// May it enter? There has to be room behind the zone, or behind the next one if
// it does not fit in between, nobody may be crossing it, and whoever is in front
// has to be on their way as well. A permit ends where people get on and off: the
// ground behind the stop belongs to others until then. Whoever stands asks for the
// same ground again and again.
const asked=new WeakMap()
function region(a,zone){
 const {line,half,travel}=a
 if(!asked.has(line))asked.set(line,new Map())
 const last=asked.get(line).get(a.id)
 if(last?.travel===travel&&last.row===a.row&&last.from===zone.a&&last.stop===a.stop)return last
 let end=zone.b+2*half+.6
 for(const next of zonesOf(a,zone.b,end+60))if(next.a>zone.a&&next.a<end)end=next.b+2*half+.6
 if(!line.loop)end=min(end,line.d+half)
 const stop=a.row.halts&&line.stops[a.stop]
 if(stop&&stop.at>travel+half)end=min(end,stop.at+.05)
 const streams=[]
 for(let s=travel+half;s<end;s+=4)streams.push(stream(line,s))
 streams.push(stream(line,end))
 const out={travel,row:a.row,from:zone.a,stop:a.stop,end,streams,boxes:swept(a,travel+.5,end-half+1.5,1.25,.08)}
 asked.get(line).set(a.id,out)
 return out
}
// How long somebody needs for so many metres, at a pace for corners.
function needs(a,way){
 const v=a.speed,most=max(v,min(a.cruise,6)),up=(most*most-v*v)/(2*a.pull)
 return up>way?(sqrt(v*v+2*a.pull*way)-v)/a.pull:(most-v)/a.pull+(way-up)/most
}
function permit(a,zone,crowd,all,time){
 const {end,boxes,streams}=region(a,zone),front=a.travel+a.half
  // Several crossings can form a single zone. It may take longer to
  // reach the far light than a whole green phase. Let somebody approach
  // that light if it will be green when they arrive, with room to brake
  // if delayed. The stop line itself is always enforced by halt().
 for(const j of a.line.junctions){
   const way=j.at-before(j,1)-front
   a.met=null
    if(way<=-.1||front+way>=end)continue
    const arrival=signalAt(j.group,time+needs(a,max(0,way)))
    if(signalAt(j.group,time)==='green'){
      if(arrival==='red')return 'red'
    }else if(arrival!=='green'||way<max(6,a.speed*.5+a.speed*a.speed/(2*softOf(a))))return 'red'
 }
 const first=boxes[0],last=boxes.at(-1),x=(first.x+last.x)/2,z=(first.z+last.z)/2,field=frame(boxes)
 let r=0
 for(const b of boxes)r=max(r,sqrt((b.x-x)**2+(b.z-z)**2)+b.l)
 for(const b of all){
   if(b===a||(b.x-x)**2+(b.z-z)**2>(r+b.reach)**2)continue
   let leads=false
   a.met=b
   for(const list of [b.bodies,b.ahead&&!apart(frame(b.ahead),field)&&!waits(b,a)&&b.ahead])if(list)for(const o of list)if(!outside(o,field))for(const q of boxes)if(overlap(q,o)){
     if(!alike(q,o)||!leads&&!leader(b,a.line,streams))return 'crossed'
     leads=true
   }
   // Whoever goes the same way in front must be out of it when they have got to the
   // end of theirs.
   if(leads&&touches(boxes,rest(b,all)))return 'full'
   if(zone.yields&&b.intent&&touches(boxes,b.intent))return 'crossed'
   // Somebody else has waited longer. Who stands in their way gets out of it.
   if(b.request&&(b.turn>a.turn||b.turn===a.turn&&b.i<a.i)&&touches(boxes,b.request)&&!touches(a.bodies,b.request)&&!waits(b,a))return 'crossed'
 }
 // Nor is there one while somebody on foot is in there, or will be before one is
 // out again.
 const reach=2+1.4*needs(a,end-a.travel)
 for(const o of crowd(x,z,r+reach,a)){
   const way=course(o)
   for(const p of way)if((p===o||way.wait>a.turn&&p.at<reach)&&!outside(p,field)){
     if(boxes.some(b=>overlap(b,p))){a.met=o;return 'crossed'}
   }
 }
 a.claim=end;a.gate=zone.gate;return ''
}
// In a bend whoever is long comes over into the lane beside their own, with the front
// or with the rear end, so that two who drive side by side need the same ground there.
// All of it that somebody passes over in and before the next bend, as wide as the
// ground that a permit asks for: whoever keeps clear of it is in nobody's way. On a
// straight road nobody needs any but their own lane.
const bends=a=>a.over??=turns(a)?swept(a,a.travel+.5,a.travel+2*a.half+8+1.6*a.speed,2,.1):none
function turns(a){
 if(a.turns!==undefined)return a.turns
 const front=a.travel+a.half,far=8+1.6*a.speed
 return a.turns=[-2*a.half,-a.half,0,.33*far,.66*far,far].some(v=>limitAt(a.line,front+v)<29)
}
// The ground that they need to come to a stand with a firm foot.
const firm=a=>a.firm??=swept(a,a.travel,a.travel+a.speed*a.speed/(6.4*gripOf(a))+.3*a.speed)
// Do they drive beside one another, the same way but not in the same lane?
const beside=(a,b)=>alike(a.bodies[0],b.bodies[0])&&stream(a.line,a.travel)!==stream(b.line,b.travel)
// Can somebody still stop before that ground: gently enough, only just, or not at all?
const stops=(a,ground)=>touches(a.bodies,ground)?0:!touches(firm(a),ground)?2:touches(swept(a,a.travel,a.travel+a.speed*a.speed/(13*gripOf(a))+.1*a.speed),ground)?0:1
// Which of them waits for the other: who is better able to, or has no permit while the
// other one has, or is not as far.
function yields(a,b){
 if(!turns(a)&&!turns(b))return false
 const A=bends(a),B=bends(b),mine=stops(a,B),other=stops(b,A)
 if(!mine||mine!==other)return mine>other
 if(!a.claim!==!b.claim)return !a.claim
 const lead=((b.x-a.x)*(a.d+b.d)+(b.z-a.z)*(a.c+b.c))/2+b.half-a.half
 return lead>0||lead===0&&b.i<a.i
}
// Nobody may start where neither of them could.
const jammed=(a,b)=>beside(a,b)&&touches(a.bodies,bends(b))&&touches(b.bodies,bends(a))
// What others have a permit for: whoever already stands there is in front of them, and
// so is who got their own before.
const theirs=(a,b)=>(!a.claim||b.since<a.since||b.since===a.since&&b.i<a.i||!touches(a.ahead,b.ahead))&&!touches(a.bodies,b.ahead)&&!waits(b,a)
const turning=(a,b)=>yields(a,b)&&!waits(b,a)
const always=()=>true
// How far it is to the first body in the way, at most `reach`.
function clear(a,near,things,reach,all){
 const [head]=a.bodies,{line,row}=a,bend=abs(limitAt(line,a.travel)-30)>1||abs(limitAt(line,a.travel+reach)-30)>1||abs(a.steer)>.02||!!a.folds?.some(f=>abs(f)>.02)
 // What stands there, then the ground that others keep, and whose it is. Whether that
 // concerns this one is only asked when it is in the way.
 const list=[],whose=[],kept=[],claims=[],R=reach+a.half+a.w+1,field={x0:a.x-R,x1:a.x+R,z0:a.z-R,z1:a.z+R}
 let free=reach
 const close=o=>{const x=o.x-a.x,z=o.z-a.z,r=reach+a.half+(o.radius??o.w+o.l);return x*x+z*z<r*r}
 const add=(o,b=o)=>{if(close(o)){list.push(o);whose.push(b)}}
 const keep=(ground,b,rule)=>{
   if(apart(frame(ground),field))return
   const claim={b,rule,holds:undefined}
   for(const o of ground)if(close(o)){kept.push(o);claims.push(claim)}
 }
 a.met=null
 for(const b of near)if(b!==a){
   for(const o of b.bodies)add(o,b)
   if(b.ahead)keep(b.ahead,b,theirs)
   // One lets somebody in who has waited for long, if one can still stop for them
   // with a firm foot. So whoever has begun to brake gently also stops.
   const ask=b.request??b.keep
   if(ask&&b.turn>a.turn&&!a.claim&&!touches(a.bodies,ask)&&(b.request||touches(rest(a,all),ask))&&!touches(firm(a),ask)&&!waits(b,a))keep(ask,b,always)
   if(turns(b)&&beside(a,b))keep(bends(b),b,turning)
 }
 // Where somebody will be who is driven by a visitor. Whoever is there already, or cannot
 // stop before it, gets out of the way by going on.
 const late=new Map(),passes=ground=>{
   if(!late.has(ground))late.set(ground,!stops(a,ground))
   return late.get(ground)
 }
 for(const o of things)if(!o.sweep||!passes(o.sweep))add(o)
 const solid=list.length,n=solid+kept.length
 if(!n)return free
 list.push(...kept)
 const holds=i=>i<solid||(claims[i-solid].holds??=claims[i-solid].rule(a,claims[i-solid].b))
 const met=i=>i<solid?whose[i]:claims[i-solid].b
 if(!bend){
   for(let i=0;i<n;i++){
     const d=gap(head,list[i],free)
     if(d<free&&holds(i)){free=d;a.met=met(i)}
   }
   return max(0,free)
 }
 // The rear end of a long one keeps off the way of others as well, and what it pulls
 // cuts the corner: it must not get into whoever stands beside it. Who touches that
 // already has come too close themselves.
 const at=[],rim=new Float64Array(4*n)
 list.forEach((o,i)=>{const f=frame([o]);rim[4*i]=f.x0;rim[4*i+1]=f.x1;rim[4*i+2]=f.z0;rim[4*i+3]=f.z1})
 // Which of them it touches so many metres further on, -1 for none.
 function hit(s){
   const f=frame(rides(line,row,a.travel+s,at))
   for(let i=0,j=0;i<n;i++,j+=4)if(rim[j]<=f.x1&&rim[j+1]>=f.x0&&rim[j+2]<=f.z1&&rim[j+3]>=f.z0){
     const o=list[i]
     for(let k=0;k<at.length;k++)if(overlap(at[k],o)&&!(k&&i<solid&&overlap(a.bodies[k],o))&&holds(i))return i
   }
   return -1
 }
 let lo=0
 for(let s=.6;;s+=.6){
   if(s>free)s=free
   if(hit(s)>=0){
     let hi=s
     for(let i=0;i<4;i++){const m=(lo+hi)/2;if(hit(m)>=0)hi=m;else lo=m}
     a.met=met(hit(hi))
     return lo
   }
   lo=s
   if(s>=free)return free
 }
}
// The speed from which one can still stop in time, gently.
const softOf=a=>a.conditions?.brake??2.2
const gripOf=a=>a.conditions?.grip??1
const lookAhead=(a,v)=>v*v/(2*softOf(a))+v*(1.1+(a.conditions?.delay??0))
// End this step at speed u, with room to react for another "delay"
// seconds and then brake. Solve d = (v+u)dt/2 + u*delay + u²/(2b).
function braked(d,v,dt,a,delay=0){
 const b=softOf(a),t=dt/2+delay
 return d<=0?0:max(0,b*(-t+sqrt(max(0,t*t+2/b*(d-v*dt/2)))))
}
// The next place where the front has to stay, for a light or a stop.
// A driver approaching a large scramble estimates when the tail
// of their vehicle will clear it. Allow for turns, the wet surface
// and the time taken to pull away. Do not brake after committing.
function boxesIn(a,j,t,gap){
 const phase=t-cycle*floor(t/cycle),end=j.group===4?101:cycle
 const grip=gripOf(a),v=a.speed
 if(gap<v*.38+v*v/(12*grip)||end-phase>32)return false
 let time=0,speed=v
 const exit=j.exit+a.half,limit=min(8,a.cruise)
 for(let x=a.travel;x<exit;x+=2){
   const step=min(2,exit-x)
   const next=min(limit,limitAt(a.line,x)*sqrt(grip),sqrt(speed*speed+2*step*a.pull))
   time+=2*step/max(.5,next+speed)
   speed=next
 }
 return time+1.35>end-phase
}
function halt(a,time){
 const {line,half,row}=a,front=a.travel+half,v=a.speed,t=line.loop?a.travel-floor(a.travel/line.d)*line.d:a.travel
 let d=stopping(line,t,1,time,v,half,0,gripOf(a))
 for(const j of line.junctions)if(j.exit&&j.exit>front){
   const gap=j.at-before(j,1)-front
   if(gap>=0&&gap<40&&gap<d&&boxesIn(a,j,time,gap))d=gap
 }
 const next=line.stops[a.stop]
 if(row.halts&&next&&next.at-front<60)d=min(d,max(0,next.at-front))
 return d
}
export function advance(a,time,dt,near,things,crowd,all){
 const {line,half}=a,v=a.speed,front=a.travel+half,look=lookAhead(a,v)+3
 const red=halt(a,time)
 // A light can change before one has got there, and somebody can be held up. Who
 // is not in the zone yet gives the permit back.
 if(a.claim&&front<=a.gate&&(front+red<=a.gate+.3||v<.05&&time-a.since>5)){a.claim=0;reserve(a)}
 let stop=red,crossed=null
 if(red>0)for(const zone of zonesOf(a,front,front+look+2)){
   if(a.claim&&zone.b<a.claim||zone.gate<front-.05)continue
   const room=zone.hold-front
   if(room>look||room>=red-.6&&red<look)break
   const why=permit(a,zone,crowd,all,time)
   if(why){
     // A red light is nobody's fault.
     if(why!=='red')a.held=v<1?a.held+dt:max(0,a.held-dt/4)
     a.full=+(why==='full')
     stop=min(stop,max(0,room));crossed=why==='red'?null:a.met
     break
   }
   a.held=0;a.since=time;reserve(a)
 }
 const free=clear(a,near,things,min(look,stop+1),all),want=min(a.cruise,limitAt(line,a.travel+(a.row.front??0))*(a.row.long>9?.75:1)*sqrt(gripOf(a)))
 const room=min(stop-.12,free-1-share(a,37.7))
 let speed=min(want,braked(room,v,dt,a,a.met&&room<stop-.12?a.conditions?.delay:0))
 // Nobody creeps up on a gap of a few centimetres.
 if(v<.05&&room<.5)speed=0
 a.next=v<.05&&room<.5?(a.met&&free-1-share(a,37.7)<stop-.12?a.met:crossed??a.met)??null:null
 a.by=a.next?.id+1||0
 speed=min(v+dt*a.pull,max(v-dt*6.5*gripOf(a),speed))
 const step=min(dt*(v+speed)/2,max(0,free-.1))
 a.travel+=step
 a.speed=step<dt*(v+speed)/2-1e-9?step/dt:speed
 a.brake=+(a.speed<v-.05||a.speed<.2)
 if(a.claim&&a.travel+half>=a.claim-.05)a.claim=0
 const next=line.stops[a.stop]
 if(next&&a.row.halts&&a.speed<.05&&abs(next.at-a.travel-half)<1.6){
   a.dwell=a.dwell?a.dwell-dt:8+9*share(a,71.3)
   if(a.dwell<=0){a.dwell=0;a.stop++}
 }else if(next&&next.at<a.travel+half-1)a.stop++
}
// How briskly something gets going.
export const pullOf=row=>row.plan==='boat'?.35:row.plan==='cycle'&&row.crew?.[0]?.[0]!=='ride'?.9:row.long>8?1:1.7
// Everybody one step further. `crowd(x,z,r)` finds people and things near a place.
// cars: in the order in which they were drawn, `there` says who is on the map.
export function drive(cars,time,dt,crowd){
 const here=cars.filter(a=>a.there),order=here.slice()
 const known=new Map(here.map(a=>[a.id,a]))
 for(const a of here){a.rest=a.request=a.keep=null;a.sure=undefined;a.turn=a.held;a.next=known.get(a.by-1)??null;seat(a);intent(a,time);reserve(a)}
 // Whoever has waited long asks the others to let them through. While a light keeps
 // them there anyway, the others only have to keep the ground clear, and so at first
 // where there is no room behind the zone: it would help nobody if all of them stood.
 for(const a of here)if(a.held>LONG&&!a.claim){
   const front=a.travel+a.half,[zone]=zonesOf(a,front,front+4)
   if(zone){
     const {boxes,end}=region(a,zone)
     // A merged zone can extend through a second junction. A driver
     // stopped on its approach cannot reserve a pedestrian scramble
     // while that whole arm is shut, however long the queue.
     const closed=a.line.junctions.some(j=>j.exit&&j.at-before(j,1)>=front&&j.at-before(j,1)<end&&
       signalAt(j.group,time)!=='green'&&signalAt(j.group,time+6)!=='green')
     const ask=!closed&&(!a.full||a.held>5*LONG)&&(halt(a,time)>2||halt(a,time+6)>2)
     a[ask?'request':'keep']=boxes
   }
   spread(a)
 }
 // Whoever is in their way, or in front of somebody who is, goes before them, so
 // that nobody waits for somebody who waits for them. That holds as well when both
 // have come by the same turn, because both are in the way of a third.
 for(const b of here.filter(b=>b.request).sort((a,b)=>b.turn-a.turn||a.i-b.i)){
   const list=here.filter(a=>a!==b&&a.turn<=b.turn&&abs(a.x-b.x)<60&&abs(a.z-b.z)<60&&(touches(a.bodies,b.request)||a.ahead&&touches(a.ahead,b.request)))
   for(const a of list){
     a.turn=b.turn+.001
     const ahead=swept(a,a.travel+.5,a.travel+3.5)
     for(const c of here)if(c!==a&&c!==b&&c.turn<=b.turn&&abs(c.x-a.x)<30&&abs(c.z-a.z)<30&&touches(c.bodies,ahead)&&list.length<20&&!list.includes(c))list.push(c)
   }
 }
 // Where they are and how far they reach, side by side: everybody looks at all the others.
 const left=new Set(),n=order.length,X=new Float64Array(n),Z=new Float64Array(n),W=new Float64Array(n)
 const note=(a,i)=>{X[i]=a.x;Z[i]=a.z;W[i]=a.reach}
 order.forEach(note)
 function around(a,r){
   const out=[],{x,z}=a
   for(let i=0;i<n;i++)if(abs(X[i]-x)<r+W[i]&&abs(Z[i]-z)<r+W[i]&&order[i]!==a)out.push(order[i])
   return out
 }
 for(const [i,a] of order.entries()){
   const v=a.speed,r=a.half+lookAhead(a,v)+4
   advance(a,time,dt,around(a,r+a.half),crowd(a.x+a.d*r/2,a.z+a.c*r/2,r/2+a.half+2,a),crowd,here)
   a.rest=null;a.sure=undefined
   if(!a.line.loop&&a.travel+a.half>=a.line.d-.05){
     // Out of the map. Somebody comes in for them after a while.
     a.there=false;a.claim=0;a.held=time+1+5*share(a,53.9);a.stop=0;a.dwell=0
     here.splice(here.indexOf(a),1);left.add(a);X[i]=Infinity
     continue
   }
   seat(a);reserve(a);note(a,i)
 }
 for(const a of cars)if(!a.there&&!left.has(a)&&time>=a.held)enter(a,time,here,crowd)
}
// In at the beginning of a way, as soon as there is room.
function enter(a,time,here,crowd){
 a.travel=a.half;a.speed=0;a.claim=a.stop=a.dwell=a.by=a.full=a.dive=a.diving=a.heel=a.heeling=0;a.next=null
 const wait=a.held
 a.held=a.turn=0
 seat(a)
 const near=here.filter(b=>abs(b.x-a.x)<40+b.reach&&abs(b.z-a.z)<40+b.reach),things=crowd(a.x,a.z,a.half+6,a)
 const taken=near.some(b=>touches(a.bodies,b.bodies)||b.ahead&&touches(a.bodies,b.ahead)||jammed(a,b))||things.some(o=>touches(a.bodies,[o]))
 const [zone]=taken?[]:zonesOf(a,0,2*a.half+.5)
 if(taken||zone&&permit(a,zone,crowd,here,time)){a.held=wait;return}
 a.since=time;reserve(a)
 a.speed=min(a.cruise,limitAt(a.line,a.travel)*sqrt(gripOf(a)),braked(min(halt(a,time),clear(a,near,things,30,here))-1.8,0,0,a,a.met?a.conditions?.delay:0))
 forget(a)
 a.there=a.new=true
 here.push(a)
}
// At the beginning of time: everybody at their place along the way or a little
// before it, but nobody in a zone.
export function place(cars,time,crowd,here=[]){
 for(const a of cars){
   a.there=false;a.claim=a.gate=a.since=a.held=a.dwell=a.brake=a.by=a.full=0;a.next=null
   const {line,half}=a,start=a.travel
   for(let k=0;k<40&&!a.there;k++){
     const at=a.travel,zone=zonesOf(a,at-half,at+half+.2)[0]
     if(!line.loop&&at<half)break
     if(zone){a.travel=zone.hold-half-.3;if(a.travel>at-.01)a.travel=at-1.5;continue}
     seat(a)
     const near=here.filter(b=>abs(b.x-a.x)<a.half+b.half+3&&abs(b.z-a.z)<a.half+b.half+3)
     const wide=a.bodies.map(b=>({...b,l:b.l+.9}))
     if(near.some(b=>touches(wide,b.bodies)||jammed(a,b))||crowd(a.x,a.z,half+2,a).some(o=>touches(wide,[o])))a.travel-=1.7
     else a.there=true
   }
   if(!a.there||line.loop&&start-a.travel>line.d){a.there=false;a.held=time+8*share(a,53.9);a.travel=start;continue}
   a.stop=line.stops.filter(k=>k.at<a.travel+half).length
   a.ahead=a.intent=a.request=a.keep=null;spread(a)
   here.push(a)
 }
 for(const a of cars)if(a.there){
   const near=here.filter(b=>b!==a&&abs(b.x-a.x)<50&&abs(b.z-a.z)<50),front=a.travel+a.half
   let room=min(halt(a,time)-.2,clear(a,near,crowd(a.x+15*a.d,a.z+15*a.c,20,a),36,here)-1.8)
   const [zone]=zonesOf(a,front,front+40)
   if(zone)room=min(room,zone.hold-front-.2)
   a.speed=max(0,min(a.cruise,limitAt(a.line,a.travel)*sqrt(gripOf(a)),braked(room,0,0,a,a.met?a.conditions?.delay:0)))
   forget(a)
 }
}
