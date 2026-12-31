// Traffic has a map and a clock, never an observer. The solver knows only
// the whole ticks of a fixed lattice, and some of them are kept. A moment
// between two ticks lies on the line from the one to the next. So a foot
// that is down stays where it is, and the pictures between two ticks cost no
// step. Reuse across chart detail changes is keyed by map.
import {resolveTraffic,obstaclesKey,STRIDE} from './traffic.js?v=a24778a34563'
import {walkAt,newWalk,round} from './gait.js?v=a24778a34563'
import {dogAt,newTrot} from './dogs.js?v=a24778a34563'
import {circulate} from './circulation.js?v=a24778a34563'
import {seat,outlineOf} from './driving.js?v=a24778a34563'
import {sway} from './sway.js?v=a24778a34563'
import {lagOf} from './footways.js?v=a24778a34563'
import {replayEdits} from './world-edits.js?v=a24778a34563'
import {geometryKey} from './stage.js?v=a24778a34563'
import {bustle} from './rhythm.js?v=a24778a34563'
import {partOf} from './company.js?v=a24778a34563'
import {walkTogether} from './conversation.js?v=a24778a34563'
import {mapOf} from './years.js?v=a24778a34563'
import {shelterOf} from './weather.js?v=a24778a34563'
import {roadKey} from './traffic-weather.js?v=a24778a34563'
import {samples,trailBytes,resizeTrail,longOffset,longBytes,longSamples} from './tyre-tracks.js?v=a24778a34563'
export {trailOf} from './tyre-tracks.js?v=a24778a34563'
import {roadside,roadsideEdit,roadsideKey} from './roadside.js?v=a24778a34563'
import {takeOver} from './handover.js?v=a24778a34563'
import {outline,lay,known as written,tail,wordsOf,tapeOf} from './driven.js?v=a24778a34563'

const {min}=Math
const histories=new WeakMap()
const hz=8
const checkpointBytes=1024*1024
// Prop appearance and camera gestures are independent of collision history.
// Both frame reuse and the fixed-step solver must agree about the history,
// including obstacles removed before the current exposure.
const weatherInputs=['forecast','weatherStrength','snow','past','wind','warmer','record']
const inputs=['objects','people','traffic','walker','footStops',...weatherInputs]
function motionChanges(changes,s){
 const result={}
 let used=roadsideEdit(s,changes,result)
 for(const key of inputs)if(Object.hasOwn(changes,key)){
   result[key]=changes[key];used=true
 }
 return used?result:null
}
export function trafficState(s){
 const {key,seed,ox,oz,date,people,traffic,walker,footStops,objects,type,field,overlook,forecast,weatherStrength}=s
 // In a film where a day passes in seconds the crowd is that of one hour (director.js).
 if(s.crowdHour!=null)s={...s,hour:s.crowdHour}
 // How busy the hour is, in a few steps: within one of them the history stays.
 const busy=bustle(s,mapOf(s)),part=partOf(s.hour??12),initial={key,seed,ox,oz,date,people,traffic,type,field,overlook,forecast,weatherStrength,walker,footStops,objects,busy,part,drives:s.drives,
   snow:s.snow,past:s.past,wind:s.wind,warmer:s.warmer,record:s.record,lat:s.lat,hour:s.hour}
 const placed=roadside(s)
 if(placed)initial.roadside=placed
 let journal
 if(s.journal){
   const start=motionChanges(s.journal.initial,s)
   if(start){
     Object.assign(initial,start)
     const events=[]
     for(const event of s.journal.events){
       const changes=motionChanges(event.changes,s)
       if(changes)events.push({time:event.time,changes})
     }
     journal={initial:start,events}
   }
 }
 // An initially dry street can have snow in its future. Its melt will
 // depend on inputs that have no effect on today's dry surface.
 const weatherEdits=journal&&weatherInputs.some(k=>Object.hasOwn(journal.initial,k))
 const id=JSON.stringify([key,seed,ox,oz,date,initial.people,initial.traffic,
   shelterOf(initial),roadKey(initial,weatherEdits),initial.walker,initial.footStops,geometryKey(initial),roadsideKey(initial),journal,busy,part,...s.drives?.map(wordsOf)??[]])
 const cast=castOf(s,busy,part)
 if(cast)initial.cast=cast
 return {id:cast?id+cast.id:id,initial,journal}
}

// The crowds that were taken over at a change of map, by the word that the scene has for
// them (s.cast). A picture from there, or a step back, has the same people. Whoever asks
// for more of them, or for another hour, gets those of the new map, and so does
// a link: it does not say which way somebody came.
const casts=new Map()
const castOf=(s,busy,part)=>{
 const c=s.cast&&casts.get(s.cast)
 return c&&c.key===s.key&&s.time*hz>=c.since&&c.people===s.people&&c.traffic===s.traffic&&c.date===s.date&&c.part===part&&c.busy===busy.join()?c.told:null
}
// The scene has come from one map to the next, whose origin lies dx, dz metres from the
// old one: whoever is near goes on there.
export function handOver(s,from,map,city,dx,dz,sample){
 delete s.cast
 if(!(s.people||s.traffic)||!Number.isFinite(s.time)||quiet(city))return null
 const last=histories.get(from)?.shown?.base,old=last?.transit&&Math.abs(last.tick-s.time*hz)<5*hz?last:null
 // Nobody has seen the street yet: the people of the new map can be there from the beginning.
 if(!old)return null
 const since=old.tick,state=trafficState(s),chart=chartOf(city)
 const {people,cars,gone,data,...found}=takeOver(old,chart,state.initial,[s.target[0],s.target[2]],[dx,dz],sample,since)
 const id=' cast '+s.key+' '+since+' '+(++crowds),{busy,part}=state.initial
 const told={id,since,people,cars,gone,transit:{key:[s.key,s.seed,s.people,s.traffic].join('/'),tile:'/',time:since/hz,data,obstacles:obstaclesKey(state.initial)}}
 casts.set(id,{told,key:s.key,since,people:s.people,traffic:s.traffic,date:s.date,part,busy:busy.join()})
 if(casts.size>6)casts.delete(casts.keys().next().value)
 s.cast=id
 line(map,trafficState(s),city,null,chart)
 return {...found,people:people.length,cars:cars.length}
}
// Whether a vehicle came along at the last change of the map. Its first step there is still to come.
export const cameAlong=(s,seed)=>!!casts.get(s.cast)?.told.cars.some(c=>Math.fround(c.seed)===Math.fround(seed))
let crowds=0
// Preserve a coarse grid over the entire seekable interval and keep recent
// shutter ticks in the remaining slots. Doubling the spacing only discards
// existing samples. It never changes an integration step or its order.
function remember(history,tick,transit,last){
 const {ticks}=history
 const bytes=transit?.data.buffer.byteLength||0
 history.maxBytes=Math.max(bytes,history.maxBytes)
 const limit=Math.min(32,Math.floor(checkpointBytes/Math.max(1,history.maxBytes)))
 if(!limit){ticks.clear();return}
 while(history.spacing*Math.max(1,limit>>1)<last)history.spacing*=2
 const anchor=t=>t>0&&t%history.spacing===0
 if(tick!==last&&!anchor(tick)&&tick%hz)return
 ticks.set(tick,transit)
 while(ticks.size>limit){
   let victim=ticks.keys().next().value
   for(const t of ticks.keys())if(!anchor(t)&&t!==tick){victim=t;break}
   ticks.delete(victim)
 }
}
export function trafficWork(map){
 let bytes=0,steps=0,records=0
 for(const h of histories.get(map)?.values()??[]){
   steps+=h.steps
   for(const transit of h.ticks.values()){records++;bytes+=transit?.data.buffer.byteLength||0}
 }
 return {bytes,steps,records}
}
// What the solver is told, and from when on.
function chapters({initial,journal}){
 const told={...initial},taken=[]
 for(const t of initial.drives??[])for(const [tick,word] of [[t.from,wordsOf({...t,to:0})],[t.to,'gone '+t.seed]])
   if(tick)taken.push({time:tick/hz,changes:{},word})
 const events=[...journal?.events??[],...taken].sort((a,b)=>a.time-b.time),drives=[]
 const text=()=>JSON.stringify([told.key,told.seed,told.ox,told.oz,told.date,told.people,told.traffic,shelterOf(told),roadKey(told),told.walker,told.footStops,geometryKey(told),roadsideKey(told),told.busy,told.part,...drives])
 const out=[[0,text()]]
 for(const {time,changes,word} of events){Object.assign(told,changes);if(word)drives.push(word);out.push([time,text()])}
 if(initial.cast)for(const q of out)q[1]+=initial.cast.id
 return out
}
// Until when two of them are told the same.
function parting(a,b){
 let i=0
 while(a[i]&&b[i]&&a[i][0]===b[i][0]&&a[i][1]===b[i][1])i++
 return Math.min(a[i]?.[0]??Infinity,b[i]?.[0]??Infinity)
}
// Retain collision geometry, never the mesh or its camera traversal.
function chartOf(city){
 const {routes,crosses,boundaries,houses,water,left,fleet,country,plan}=city
 return {routes,crosses,boundaries,houses,water,left,fleet,country,plan,static:boundaries?null:city.static}
}
function line(map,state,city,archive,chart=null){
 const key=state.id
 let charts=histories.get(map)
 if(!charts)histories.set(map,charts=new Map())
 let history=charts.get(key)
 if(!history){
   chart??=chartOf(city)
   history={ticks:new Map(),coming:new Map(),spacing:1,maxBytes:0,...archive,steps:0,chart,state,told:chapters(state)}
   // Whatever somebody changes, everything before it stays as it was.
   for(const other of charts.values()){
     const until=parting(history.told,other.told)*hz
     for(const list of ['ticks','coming'])for(const [t,data] of other[list])if(t<until&&!history[list].has(t))history[list].set(t,data)
     if(until)history.spacing=Math.max(history.spacing,other.spacing)
   }
   charts.set(key,history)
   if(charts.size>4)charts.delete(charts.keys().next().value)
 }
 // A tape goes on while somebody drives, and whoever edits the scene has a copy of it.
 history.state.initial.drives=state.initial.drives
 return history
}
// Cold links can start many seconds into the simulation. Advance the same
// solver in the district worker while the map is being built. Transfer
// only its lattice checkpoints. A warm chart or a new LOD needs no replay.
// The step after the first picture comes along, so that the next one waits for none.
export function trafficJob(s,map){
 if(!(s.people||s.traffic)||!Number.isFinite(s.time))return
 const state=trafficState(s)
 if(histories.get(map)?.has(state.id))return
 return {state,time:(Math.floor(Math.max(0,s.time)*hz)+.5)/hz,people:s.people,traffic:s.traffic}
}
// A map without a street, a crossing, a path or a canal.
const quiet=({routes,crosses,plan})=>!routes?.length&&!crosses?.length&&!plan?.tracks.length&&!plan?.laps.length
export function prepareTraffic(job,city,sample){
 if(quiet(city))return
 population(job,city,sample,city,job.state)
 const {ticks,maxBytes,spacing,ahead}=histories.get(city).get(job.state.id)
 return {ticks,coming:new Map([[ahead.tick,ahead.transit]]),maxBytes,spacing}
}
export function acceptTraffic(map,job,city){
 if(city.checkpoints){
   const archive=city.checkpoints
   delete city.checkpoints
   // A pick or a more recent request may have populated this same key
   // in the meantime. Never replace its progress with an older timeline.
   line(map,job.state,city,archive)
 }
 return city
}

// Somebody in a picture. How they set their feet and what ground a vehicle fills is
// only worked out for whoever asks. step: from which states to which, and how far. In
// moving pictures they stay the same object from one to the next (kept: how they were
// drawn), and what else the drawing finds out about them holds until the next tick.
class Passing{
 from=null;kept=null
 go(a,step){
   if(this.from!==a){
     const {id,i,seed,car,route,radius,person,kind,row,line,half,w,l,brake}=this.from=a
     this.id=id;this.i=i;this.seed=seed;this.car=car;this.route=route;this.radius=radius;this.person=person
     this.kind=kind;this.row=row;this.line=line;this.half=half;this.w=w;this.l=l;this.brake=brake;this.free=a.free
     this.floor=this.ground=this.climate=this.crew=this.tint=this.coat=this.cartKind=this.dress=this.aim=this.at=undefined
   }
   this.x=a.x;this.z=a.z;this.angle=a.angle;this.speed=a.speed;this.vx=a.vx;this.vz=a.vz
   this.step=step;this.gait=this.outline=null
   return this
 }
 get bodies(){return this.car?this.outline??=(this.free?outline:outlineOf)(this):undefined}
 get walk(){
   if(this.gait||this.car)return this.gait
   const {step:{p,q,f},i,route}=this,{pet,lag}=route??{}
   return this.gait=pet?dogAt(newTrot(),p,q,i,f,pet,lag):walkAt(newWalk(),p,q,i,f)
 }
}
// How far a vehicle has rolled in a part of a tick. Its speed goes on from the one
// before without a step: whoever sits inside would feel eight of them a second.
export const rolled=(way,from,to,f)=>f*(from+f*(3*way-2*from-to+f*(from+to-2*way)))
// Everybody at `f` of the way from one tick to the next. Whoever is not there
// any more at the next one goes on for the rest of this one.
// known: the people of the last picture, for the next one of a film.
function between(from,to,p,q,f,known=[],trail,time){
 const next=[],out=[],here=[],goes={p,q,f,trail,time},stays={p,q:p,f:0,trail,time}
 for(const b of to)next[b.id]=b
 for(const a of from){
   const b=next[a.id],on=!!(b&&b.seed===a.seed&&b.hasPast),{car,route}=a
   let c=known[a.id]
   if(c?.seed!==a.seed||c.car!==car)c=known[a.id]=new Passing()
   c.go(a,on?goes:stays);here[a.id]=c
   if(on){
     c.x+=f*(b.x-a.x);c.z+=f*(b.z-a.z);c.angle+=f*round(b.angle-a.angle);c.speed+=f*(b.speed-a.speed)
     c.vx=(b.x-a.x)*hz;c.vz=(b.z-a.z)*hz
   }else{c.x+=f/hz*a.vx;c.z+=f/hz*a.vz}
   if(a.free);
   else if(car){
     // On its way, not on the straight line between two places of it.
     c.bridge=0;c.dive=a.dive;c.diving=a.diving;c.heel=a.heel;c.heeling=a.heeling
     if(f&&on)sway(c,a.row,a,a.speed,b,1/hz,f/hz)
     c.travel=a.travel+(on?rolled(b.travel-a.travel,a.speed/hz,b.speed/hz,f):f*a.speed/hz);seat(c,true)
   }else if(route?.with){
     c.aim=a.aim;c.at=a.at
     if(on){c.aim+=f*round(b.aim-a.aim);c.at+=f*lagOf(route.lap,b.at,a.at)}
   }
   out.push(c)
 }
 // Whoever holds the lead.
 for(const a of out)if(a.route?.pet)a.owner=here[a.id-a.route.member]
 walkTogether(out)
 return out
}
// On foot the same bytes hold six actual heel strikes, newest first.
// gait.js writes the planted foot at each integer of phase, alternating
// sides. No contact is generated by the passage of time alone.
const printAngle=2*Math.PI/256
function footprint(trail,k,data,i,side,age){
 const at=i+9+side*3
 trail.copyWithin(k+5,k+1,k+21)
 trail[k]=min(6,trail[k]+1)
 trail[k+1]=Math.round(data[at]*64);trail[k+2]=Math.round(data[at+1]*64)
 trail[k+3]=Math.round(data[at+2]/printAngle);trail[k+4]=age
}
function prints(trail,k,data,i,before){
 const phase=data[i+8],n=Math.floor(phase),side=n&1
 if(!before||n>Math.floor(before[i+8])+1){
   trail[k]=0
   footprint(trail,k,data,i,1-side,0);footprint(trail,k,data,i,side,0)
   return
 }
 // Age in 1/32 seconds, four units per solver tick. Discard an old
 // footprint before the counter would wrap back to a fresh one.
 for(let j=1;j<=trail[k];j++){
   if(trail[k+4*j]>251){trail[k]=j-1;break}
   trail[k+4*j]+=4
 }
 if(n>Math.floor(before[i+8])){
   const a=i+9+side*3,b=i+9+(1-side)*3
   // A large correction by the contact solver can break the chain.
   if(Math.abs(data[a]-data[b])>1.95||Math.abs(data[a+1]-data[b+1])>1.95)trail[k]=0
   footprint(trail,k,data,i,side,Math.round(4*(phase-n)/(phase-before[i+8])))
 }
}
function leaveTracks(poses,tick,prev,next){
 const {data}=next,trail=next.trail=new Uint8Array(data.buffer,data.byteLength)
 const old=prev?.trail,before=prev?.data,write=!(tick%2)
 let end=data.length/STRIDE*trailBytes
 if(old)trail.set(old.subarray(0,min(end,before.length/STRIDE*trailBytes)))
 for(const {id,i,hasPast,car,route,row} of poses){
   let k=id*trailBytes,capacity=samples
   const x=data[i+1],z=data[i+2]
   const continuous=old&&hasPast&&before[i]===data[i]&&before[i+7]===data[i+7]&&
      Math.abs(x-before[i+1])<=3.9&&Math.abs(z-before[i+2])<=3.9
   if(car&&(row?.plan==='boat'||next.snowy)&&end+longBytes<=trail.length){
     resizeTrail(trail,k,end,continuous&&old,tick)
     k=end;end+=longBytes;capacity=longSamples
   }else if(!continuous)trail[k]=0
   else if(longOffset(trail,k))resizeTrail(trail,k,0,old,tick)
   if(!car){
     if(!route?.pet)prints(trail,k,data,i,continuous&&before)
     continue
   }
   if(write){
     const slot=1+tick/2%capacity*2
     trail[k]=min(capacity,trail[k]+1)
     trail[k+slot]=Math.round(x*16);trail[k+slot+1]=Math.round(z*16)
   }
 }
}
export function footfallsOf(a,time,visit){
 if(a.car||a.route?.pet||!a.step?.trail)return
 const {p,q,f,trail}=a.step,i=a.i,k=a.id*trailBytes,phase=p[i+8],last=Math.floor(phase),n=Math.floor(q[i+8])
 const elapsed=time-Math.floor(time*hz)/hz
 let limit=6
 // A shutter between two ticks can already see the next foot come down.
 if(n>last&&phase+f*(q[i+8]-phase)>=n-1e-9){
   const j=i+9+3*(n&1)
   visit(q[j],q[j+1],q[j+2],Math.max(0,(f-(n-phase)/(q[i+8]-phase))/hz),n&1)
   limit--
 }
 let x,z
 for(let m=0;m<min(limit,trail[k]);m++){
   const j=k+1+m*4,side=(last-m)&1,at=i+9+side*3
   // Both current soles are still available in full precision. Older
   // prints are rounded within 8 mm on each axis, modulo four metres.
   x=m<2?Math.round(p[at]*64):x+(((trail[j]-x+128)&255)-128)
   z=m<2?Math.round(p[at+1]*64):z+(((trail[j+1]-z+128)&255)-128)
   const yaw=m<2?p[at+2]:((trail[j+2]+128)%256-128)*printAngle
   visit(m<2?p[at]:x/64,m<2?p[at+1]:z/64,yaw,trail[j+3]/32+elapsed,side)
 }
}
// One tick: whoever is on the map at that time, a step on from where they were at the
// one before. From the same tick again it only finds everybody at their places.
function solve({initial,journal},chart,sample,time,transit){
 const scene={...initial,time,transit,journal}
 if(journal)replayEdits(scene,time)
 const queue=[],before=transit?.data
 let id=0
 const gone=initial.cast?.gone
 const add=car=>(x,z,angle,seed,speed,route)=>gone?.[id]?id++:queue.push({x,z,angle,seed,speed,car,route,id:id++})
 const walker=add(false)
 // How far the next walker is behind the clock. A number may stay free.
 walker.late=(seed,first=0)=>before?.[id*STRIDE]===Math.fround(seed)&&before[id*STRIDE+7]===1?before[id*STRIDE+3]:first
 walker.nobody=()=>{id++}
 circulate(scene,chart,sample,walker,add(true))
 const poses=resolveTraffic(scene,chart,queue,trailBytes)
 if(scene.transit&&scene.transit!==transit)leaveTracks(poses,time*hz,transit,scene.transit)
 return {poses,transit:scene.transit}
}
// The steps that come next are worked out beforehand by somebody else (stream.js asks
// the worker), so that no picture has to wait for them. What is not there in time is
// solved here: the same steps, so nobody can tell. Not more of them at once than are
// done between two pictures or two. alone: whoever was asked could not help.
const most=4*hz,near=2*hz
let helper=null
export const helpWith=f=>{helper=f}
export function solveAhead({state,tick,transit,until},chart,sample){
 const ticks=[]
 while(tick<until){({transit}=solve(state,chart,sample,++tick/hz,transit));ticks.push([tick,transit])}
 return ticks
}
function ask(s,map,history,tick,transit,until){
 if(!helper||history.asked||history.alone||tick>=until)return
 history.asked=true
 const {state}=history,{drives}=state.initial
 helper(s,map,{state:drives?{...state,initial:{...state.initial,drives:tail(drives,tick)}}:state,tick,transit,until:Math.min(until,tick+most)}).catch(()=>null).then(ticks=>{
   for(const [t,data] of ticks??[])history.coming.set(t,data)
   history.asked=false;history.alone=!ticks
 })
}
export function population(s,city,sample,map=city,state=trafficState(s),live=false){
 if(!(s.people||s.traffic)||quiet(city))return []
 if(!Number.isFinite(s.time))throw RangeError('Invalid traffic time')
 const history=line(map,state,city)
 const {chart,ticks,coming}=history
 const end=Math.max(0,s.time),last=Math.floor(end*hz)
 if(history.time===end)return history.poses
 const plays=end>history.time&&end<history.time+1
 let tick=-1,transit=null
 const {cast}=state.initial
 if(cast&&last>=cast.since){tick=cast.since;transit=cast.transit}
 for(const list of [ticks,coming])for(const [t,data] of list)if(t<=last&&t>tick){tick=t;transit=data}
 for(const [t,data] of coming)if(t<=tick){remember(history,t,data,last);if(t<tick)coming.delete(t)}
 // Whoever changes what the whole past depends on, the hour for example, sees the
 // people of before until it has been worked out.
 if(live&&helper&&!history.alone&&last-tick>hz){
   ask(s,map,history,tick,transit,last+hz)
   const {shown}=histories.get(map)
   if(shown&&shown!==history)return population({...shown.state.initial,time:end},city,sample,map,shown.state)
 }
 histories.get(map).shown=history
 const step=(tick,transit)=>{
   if(transit?.time!==tick/hz)history.steps++
   return solve(state,chart,sample,tick/hz,transit)
 }
 let base=history.base
 while(tick<last){
   // The tick after the last picture may be there already.
   if(tick===history.ahead?.tick-1&&history.ahead.from===transit)base=history.ahead
   else base={tick:tick+1,...step(tick+1,transit)}
   ;({tick,transit}=base)
   remember(history,tick,transit,last)
 }
 if(base?.tick!==last||base.transit!==transit){
   const {ahead}=history
   base=ahead?.tick===last&&ahead.transit===transit?ahead:{tick:last,transit,poses:step(last,transit).poses}
 }
 history.base=base
 const f=end*hz-last,known=live?history.known??=[]:undefined
 let poses
 if(f>0){
   if(history.ahead?.tick!==last+1||history.ahead.from!==base.transit){
     const next=coming.get(last+1)
     history.ahead={tick:last+1,from:base.transit,...next?{transit:next,poses:step(last+1,next).poses}:step(last+1,base.transit)}
   }
   poses=between(base.poses,history.ahead.poses,base.transit?.data,history.ahead.transit?.data,f,known,base.transit?.trail,end)
 }else poses=between(base.poses,[],base.transit?.data,null,0,known,base.transit?.trail,end)
 if(plays){
   // From the last of those that are there without a gap.
   let to=last,from=base.transit
   if(history.ahead?.from===from){to++;from=history.ahead.transit}
   while(coming.has(to+1))from=coming.get(++to)
   if(to<last+hz)ask(s,map,history,to,from,min(last+near,s.drives?written(s):Infinity))
 }
 if(s.drives)for(const a of poses)if(a.free)lay(a,tapeOf(s,a.seed),end)
 history.time=end;history.poses=poses
 return poses
}
