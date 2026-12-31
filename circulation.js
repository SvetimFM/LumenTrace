import {lotSeed} from './architecture.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {cycle,walk,clear,waitingHere} from './scramble.js?v=a24778a34563'
import {pedestrian,wait} from './junctions.js?v=a24778a34563'
import {onLap} from './footways.js?v=a24778a34563'
import {fits} from './ways.js?v=a24778a34563'
import {vehicles as rows} from './vehicles.js?v=a24778a34563'
import {fleetAt,vehicleFor} from './fleets.js?v=a24778a34563'
import {childish,groupOf,outingOf,paceIn,running,usual} from './company.js?v=a24778a34563'
import {breedOf,lagOfFeet} from './dogs.js?v=a24778a34563'
import {clearOf} from './traffic.js?v=a24778a34563'
import {shelterOf} from './weather.js?v=a24778a34563'

const {sin,cos,sqrt,log,atan2,floor,round,min,max,PI}=Math
const sat=x=>min(1,max(0,x))
// How many of n are out at this hour. When there are fewer, whether the last one is
// among them is decided by lot: else nobody would be anywhere at night.
// Groups are few, so that is so for them at any hour.
const out=(n,share,seed,groups)=>groups||share<1?floor(n*min(1,share)+rng(seed)()):round(n)
// How fast somebody walks who has room: Weidmann 1993 has 1.34 m/s on average
// with a deviation of .26.
export function paceOf(r){
 const z=sqrt(-2*log(max(1e-9,1-r())))*cos(2*PI*r())
 return max(.78,min(1.95,1.34+.26*z))
}
// Where one can walk straight over a crossing: three rows on each half of it, how far
// from its middle, with nothing in the way from behind the one kerb to behind the other.
// A post that stands on a row moves it on, and where one half has no room at all its
// people go over on the other.
export function rowsOf(city,{x,z,a,w}){
 const half=w*.56+2,free=b=>{for(let u=-half;u<half+.2;u+=.2)if(!clearOf(city,x+u*cos(a)+b*sin(a),z-u*sin(a)+b*cos(a),.27))return false;return true}
 return [-1,1].map(way=>{
   const rows=[],look=(from,to,step)=>{for(let b=from;rows.length<3&&(to-b)*step>0;)if(free(way*b)){rows.push(b);b+=3.9*step}else b+=step}
   look(.24,1.9,.1);look(-.15,-1.9,-.1)
   while(rows.length<3)rows.push(.24+.39*rows.length)
   return rows
 })
}
// Fit non-overlapping files through both kerbs and along the painted
// road. Start on each side of the centre line. Beyond the first waiting
// row the queue can fan out around buildings and furniture.
function files(city,{x,z,w,a,deep}){
 const h=w*.56,c=cos(a),d=sin(a)
 const room=b=>{
   for(let t=-h-1.58;t<h+1.58;t+=.23){
     if(!clearOf(city,x+t*c+b*d,z-t*d+b*c,.455))return false
   }
   return true
 }
 const out=[]
 for(const m of [-1,1]){
   const files=[]
   for(let b=.54;b<=deep-.31;b+=.09)if(room(m*b)){
     files.push(m*b)
     b+=.83
   }
   out.push(files)
 }
 return out
}
// The queue fans out over the available width of the zebra. A row
// that set off first goes furthest up the opposite pavement so the
// people behind can get off the road too. Contact, delays and stride
// length are resolved by traffic.js as on any other walking route.
function together(s,city,cross,side,walker){
 const {x,z,a,w,approach}=cross,h=w*.56,c=cos(a),d=sin(a)
 const seed=lotSeed(s.seed,round((x+(s.ox||0))*10),round((z+(s.oz||0))*10),912)
 const r=rng(seed),paths=cross.files??=files(city,cross)
 const lanes=min(paths[0].length,paths[1].length)
 if(!lanes)return
 const count=min(10*lanes,out(s.people*(approach?23:52),s.busy[0],seed+1))
 const ranks=Math.ceil(count/(2*lanes)),stride=.97
 for(let i=0;i<count;i++){
   const k=r(),file=floor(i/2)%lanes,rank=floor(i/(2*lanes))
   const away=.18*(r()-.5),extra=.87+.42*r()
   const line=2*(h+extra)+(ranks-1)*stride
   const pace=paceOf(r),start=.16+1.6*r()
   const own=s.time-walker.late(k),wave=floor(own/cycle)
   const step=1.44+2.12*(k*41.2%1)**3
   const leave=back=>start+step*back
   const speed=back=>max(pace,line/(walk-1-leave(back)))
   const begin=wave%2?ranks-1-rank:rank
   const first=wave*cycle+leave(begin),duration=line/speed(begin)
   // Keep the actual arrival time while turning on the pavement.
   // The next green, not the moment of arrival, clears a delay.
   const late=own>=first+duration&&s.time>=(wave+1)*cycle?0:s.time-own
   const t=s.time-late,n=floor(t/cycle),back=n%2?ranks-1-rank:rank
   const dir=(i%2?-1:1)*(n%2?-1:1),elapsed=t-n*cycle-leave(back)
   const v=speed(back),past=elapsed-line/v,f=sat(elapsed*v/line)
   // Watch the same signal as the drivers. If there is little margin
   // to finish, pick up the pace. The ground, crowd and actual stride
   // still determine how much of a delay can be made up.
   const tLeft=clear-(s.time-n*cycle)
   const urge=sat((walk+2-tLeft)/12)*sat((8-past-tLeft)/6)
   const hurry=min(.44,max(0,1.86-v))*urge
   const u=dir*(line*f-h-extra-back*stride)
   // Return to the other half after the rest of the file comes through.
   const shift=sat((past-6-1.77*(ranks-1-back))/4)
   const way=+(side*dir<0),on=shift*shift*(3-2*shift)
   // On the open road people choose a line through the remaining
   // width. Near the kerb the posts and waiting queue constrain it.
   const loose=sat((h-Math.abs(u))*.34)
   const free=cross.deep*(.076+.82*(k*83.1%1))
   const b=paths[way][file]*(1-on-loose)+paths[1-way][file]*on+away+(way?free:-free)*loose
   // Choose a stable place in the third row from the station.
   const companion=!approach&&!(i%2)&&rank===2&&file===1
   const at=u=>[x+u*c+b*d,z-u*d+b*c],edge=dir*h
   walker(...at(u),a+(f<1?dir:-dir)*PI/2,k,f>0&&f<1?v+hurry:0,
     {crossing:true,scramble:true,diagonal:!approach,hurry:hurry/v,late,way:[at(-edge),at(edge)],
       turn:s.time-past,companion,pausing:!approach&&waitingHere(s,k)})
 }
}
// People who cross at one crossing, now this way and now back. Everybody keeps to
// their half of it: the right one where people drive on the right.
function crossing(s,city,cross,side,walker){
 if(cross.group===6)return together(s,city,cross,side,walker)
 const {x,z,a,w,group}=cross,cycle=group?40:28,rows=cross.rows??=rowsOf(city,cross)
 const seed=lotSeed(s.seed,round((x+(s.ox||0))*10),round((z+(s.oz||0))*10),912)
 const r=rng(seed)
 for(let i=0,n=out(s.people*(cross.circuit?1.7:group?6:10),s.busy[0],seed+1);i<n;i++){
   const k=r(),row=(i>>1)%3,aside=.07*(r()-.5)
   const delay=.97*floor(i/6)+.6*r(),v=paceOf(r)
   const span=w*1.12+2.11+delay,duration=min(11.6,span/v)
   const own=s.time-walker.late(k),n=floor(own/cycle)
   const late=wait(s.time,s.time-own,n*cycle+delay+duration,(n+1)*cycle,cycle),t=s.time-late
   const dir=(i%2===0?1:-1)*(floor(t/cycle)%2?-1:1)
   const f=sat((t-floor(t/cycle)*cycle-delay)/duration),speed=f>0&&f<1?span/duration:0,u=(f-.5)*span*dir
   // Once over there they line up for the way back.
   const way=side*dir*(f<1?-1:1),b=way*(rows[+(way>0)][row]+aside)
   const at=u=>[x+u*cos(a)+b*sin(a),z-u*sin(a)+b*cos(a)],kerb=(w*.56+.3)*dir
   walker(...at(u),a+(f<1?dir:-dir)*PI/2,k,speed,{crossing:true,late,way:[at(-kerb),at(kerb)]})
 }
}
// Everybody on one round. Few of them where nobody looks: the laps that pass near
// the middle of the map have the most. Whoever is with somebody goes where that one
// goes (traffic.js), and so does a dog.
function strollers(s,city,lap,walker){
 const path=city.routes[lap.route],seed=path?lotSeed(path.seed,lap.m,round((lap.xz[0]+(s.ox||0))*10),801+lap.k):lap.seed,r=rng(seed)
 const crowd=path?.circuit?.24:lap.near>40?.18:.5,day=new Date(s.date).getUTCDay(),mean=lap.room?usual(day):1
 const n=min(path?.circuit?99:Math.round(15/mean),out(s.people*crowd*min(lap.length,path?.circuit?1e9:240)/12/mean,s.busy[0],seed+1,!!lap.room))
 for(let i=0;i<n;i++){
   const k=r(),v=paceOf(r),fraction=(i+r()*.74)/n,out=lap.room&&outingOf(k*533.71%1,{part:s.part,park:lap.park,steps:lap.steps,ease:lap.ease,wide:lap.wide,wet:shelterOf(s)>.3,year:new Date(s.date).getUTCFullYear()})
   const people=!lap.room||out?.alone?1:groupOf(day,k*377.17%1),kids=Array.from({length:people},(_,m)=>m>0&&childish(s.part,k*(271.3+m*41.7)%1))
   const pace=out?.runs?running(v):v*paceIn(people)*(out?.pace??1)*(kids.includes(true)?.86:1)
   const own=[],aside=[]
   for(let member=0;member<people+(out?.pet?1:0);member++){own.push(member?r():k);aside.push(.1*(r()-.5))}
   party(s,city,lap,{k,pace,fraction,out,people,kids,own,aside},walker)
 }
}
// Those who go together, or somebody alone. who: all that tells them from others.
function party(s,city,lap,who,walker,late){
 const {k,pace,fraction,out,people,kids,own,aside}=who,path=city.routes[lap.route],size=own.length
 const w=pedestrian(lap,s.time,pace,fraction,k*.63,walker.late(k,late)),[x,z,a,bridge,high]=onLap(lap,w.q)
 own.forEach((seed,member)=>{
   const pet=member===people?breedOf(seed,city.country):undefined
   walker(x+cos(a)*aside[member],z-sin(a)*aside[member],a,seed,w.speed,{bridge:path?bridge:0,over:bridge,high,late:member?0:w.late,...(lap.room&&{lap,q:w.q,member,size,who}),
     ...(pet?{pet,with:pet,lag:lagOfFeet(pace,pet.tall)}:member?kids[member]&&{role:'child'}:out&&{role:out.role,with:out})})
 })
}
// Everything that drives on one lane that comes into the map. Everybody has one of
// the ways that begin there for good.
function vehicles(s,city,entry,car){
 const {m,k,of,lines}=entry,path=city.routes[entry.route],density=path.circuit?.48:path.best>40?.36:1
 const ways=lines.map(i=>city.plan.lines[i]),d=max(...ways.map(l=>l.d)),rides=entry.cycles?.map(i=>city.plan.lines[i])
 const n=min(28,out(s.traffic*d/22*density,s.busy[1],lotSeed(path.seed,m,k,804)))
 // The available map layer does not encode individual speed-limit signs.
 // Width sets the route speed. The live road surface and sight limit it in traffic.js.
 const r=rng(lotSeed(path.seed,m,k,802)),offset=r(),flow=min(11,path.w*.94+1.1)*(.88+.16*r())
 const cast=entry.cast??=[]
 for(let i=k;i<n;i+=of){
   const seed=r(),v=flow*(.92+.16*r()),turn=r(),own=ways[floor(turn*ways.length)]
   const who=cast[i]??=vehicleFor(city.fleet,seed,'kinds',row=>fits(row,own))
   if(!who)continue
   // Bicycles keep to the kerb where they can.
   const line=rides&&pedal(rows[who.kind])?rides[floor(turn*rides.length)]:own
   car(0,0,0,seed,min(v,topOf(who.kind)),{path,line,travel:(i+offset)/n*line.d,cruise:min(v,topOf(who.kind)),...who})
 }
}
// What keeps to a way of its own: bicycles on the cycle paths, trams on their rails,
// boats on the canals. How many metres each has to itself where s.traffic is 1.
const apart={cycle:45,tram:900,water:90}
const pedal=row=>row.plan==='cycle'&&!!row.top
function onTracks(s,city,track,car){
 // The half-service bias keeps short tram and ferry lines useful at
 // light traffic. It must not create a service when traffic is off.
 if(!s.traffic)return
 const line=city.plan.lines[track.line],{kind}=track,r=rng(track.seed),n=min(28,out(s.traffic*line.d/apart[kind]+(kind==='cycle'?0:.5),s.busy[1],track.seed+1)),offset=r()
 for(let i=0;i<n;i++){
   const seed=r(),pace=.85+.3*r()
   // The first boat on every canal that has room for it is a water bus.
   const fit=track.fit&&(row=>track.fit.has(row.id))
   const who=(track.cast??=[])[i]??=!i&&fit&&vehicleFor(city.fleet,seed,'bus',fit)||vehicleFor(city.fleet,seed,kind==='cycle'?'kinds':kind,kind==='cycle'?pedal:fit)
   if(!who)continue
   const v=topOf(who.kind)*pace
   car(0,0,0,seed,v,{line,travel:(i+offset)/n*line.d,cruise:v,...who})
 }
}
// The buses of the lanes that lead past a stop.
function buses(s,city,entry,car){
 if(!entry.buses||!s.traffic)return
 const ways=entry.buses.map(i=>city.plan.lines[i])
 const path=city.routes[entry.route],r=rng(lotSeed(path.seed,entry.m,803)),n=Math.ceil(s.traffic*s.busy[1]*ways[0].d/500),offset=r()
 for(let i=0;i<n;i++){
   const seed=r(),line=ways[floor(r()*ways.length)],v=min(11,path.w*.94+1.1)*(.88+.12*r())
   const who=(entry.busy??=[])[i]??=vehicleFor(city.fleet,seed,'bus',row=>fits(row,line))
   if(who)car(0,0,0,seed,min(v,topOf(who.kind)),{path,line,travel:(i+offset)/n*line.d,cruise:min(v,topOf(who.kind)),...who})
 }
}
const topOf=kind=>rows[kind].top??30
// Independent RNGs per round, lane, agent type and crossing. Adding a crossing or
// changing crowd density cannot reshuffle car models.
export function circulate(s,city,sample,walker,car){
 const {traffic}=fleetAt(city.fleet)??{}
 // Other years had more or less of it.
 if(traffic!==undefined)s={...s,traffic:s.traffic*traffic}
 for(const cross of city.crosses)crossing(s,city,cross,city.left?-1:1,walker)
 for(const lap of city.plan.laps)strollers(s,city,lap,walker)
 for(const entry of city.plan.entries){
   vehicles(s,city,entry,car)
   buses(s,city,entry,car)
 }
 for(const track of city.plan.tracks)onTracks(s,city,track,car)
 // Whoever was here before the map changed (handover.js).
 for(const {lap,late,who} of s.cast?.people??[])party(s,city,city.plan.laps[lap],who,walker,late)
 for(const {line,travel,seed,who} of s.cast?.cars??[])car(0,0,0,seed,who.cruise,{...who,line:city.plan.lines[line],travel})
}
