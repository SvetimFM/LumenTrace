// A director. It walks a place before the first picture is made, looks where the light
// is, who passes and what one can see from where, and chooses a few shots that belong
// together: the place, somebody in it, their face, a detail, and up over the roofs. The
// film is data. poseOf() turns it into a camera at any moment, for the finder, for a file
// and for the tests, so that all three show the same.
//
// What is seen is asked of the solids of the district (blockers.js), who walks where of
// the solver of the traffic over the seconds of the film. Nothing is judged by pixels.
// The same place, hour and take give the same film.
import {blockers} from './blockers.js?v=a24778a34563'
import {trafficAt,districtView,detailView} from './streets.js?v=a24778a34563'
import {mapOf} from './years.js?v=a24778a34563'
import {survey,landmarksOf} from './fabric.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {floorAt} from './pavement.js?v=a24778a34563'
import {personOf} from './people.js?v=a24778a34563'
import {climateOf} from './wardrobe.js?v=a24778a34563'
import {inside,sunlight} from './mapdata.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {pulse} from './score.js?v=a24778a34563'
import {smooth,cruise,mix,field,aimAt,axisOf,project,fit,along,hand} from './moves.js?v=a24778a34563'
const {max,min,abs,sin,cos,atan2,hypot,sqrt,floor,ceil,round,log,PI}=Math
const hz=8,add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]),far=1e4
const turn=a=>a-2*PI*round(a/(2*PI))

// --- the film as data -----------------------------------------------------
// A shot: at, long (seconds of the film), time, rate (of the world), lens [from, to], stop,
// eye {from, to, lead, ease}: a line, or an offset to somebody who walks (track),
// aim {from, to, track, frame, frameTo}, focus {on: 'track'|'aim', from?}, hand, seed.
const at=(shot,u)=>shot.track?[along(shot.track.x,u),along(shot.track.y,u),along(shot.track.z,u)]:[0,0,0]
// Where the subject really is: steps and pauses that the line of the camera leaves out.
export function subjectAt(shot,u){
 const {real}=shot.track??{}
 if(!real)return shot.aim.from
 const k=u*(real.x.length-1),i=min(real.x.length-2,floor(k)),f=k-i
 return [mix(real.x[i],real.x[i+1],f),mix(real.y[i],real.y[i+1],f),mix(real.z[i],real.z[i+1],f)]
}
// Hours that pass while a camera looks on. The sun goes its way over this place on this day,
// and the town goes on as at the hour when it began, only faster.
function daylight(film,{day},u){
 if(!film.hour&&film.hour!==0)return null
 const hour=((film.hour+(day?day.hours*smooth((u-day.wait)/(.97-day.wait)):0))%24+24)%24
 if(!day)return {hour,az:film.az,alt:film.alt}
 const sun={lat:film.lat,lon:film.lon,date:film.date,hour}
 sunlight(sun)
 return {hour,az:sun.az,alt:sun.alt,crowdHour:film.hour}
}
// The integral of smooth(): how far something is that gets up speed.
const sped=x=>{x=max(0,min(1,x));return x*x*x*x*(2.5+x*(x-3))}
export const shotAt=(film,t)=>film.shots.findLast(s=>t>=s.at-1e-9)??film.shots[0]
// still: for whoever does not want a picture that moves, the middle of every shot.
// shot: the shot that a frame belongs to, also for the moments of its shutter that lie
// beyond a cut.
export function poseOf(film,t,{still=false,shot=shotAt(film,t)}={}){
 if(still)t=shot.at+shot.long/2
 const u=max(0,min(1,(t-shot.at)/shot.long)),{eye,aim}=shot
 const walks=at(shot,u),way=cruise(u,...eye.ease??[.3,.3])
 const place=mix(eye.from,eye.to,way)
 // A crane goes up later than it goes back.
 if(eye.late)place[1]=mix(eye.from[1],eye.to[1],smooth((u-eye.late)/(1-eye.late)))
 const shake=hand(t,shot.seed,shot.hand??0)
 const target=place.map((v,i)=>v+(eye.lead?eye.lead(i,u,walks):eye.track?walks[i]:0)+shake.at[i])
 const lens=shot.lens[0]*(shot.lens[1]/shot.lens[0])**way
 const goes=smooth((u-(aim.wait??0))/((aim.until??1)-(aim.wait??0)))
 let point=aim.track?add(walks,aim.from):aim.from
 if(aim.to)point=mix(point,aim.to,goes)
 const frame=aim.frameTo?mix(aim.frame,aim.frameTo,goes):aim.frame
 const look=aimAt(target,point,frame,lens,film.aspect),axis=axisOf(look)
 const depth=p=>max(.3,(p[0]-target[0])*axis[0]+(p[1]-target[1])*axis[1]+(p[2]-target[2])*axis[2])
 // Focus on the eyes, not on the middle of the head.
 let focus=depth(shot.track?add(subjectAt(shot,u),aim.from):aim.from)-(shot.face?.09:0)
 if(aim.to)focus=1/mix(1/focus,1/depth(aim.to),goes)
 return {time:shot.time+(t-shot.at)*shot.rate+(shot.day?shot.day.haste*shot.long*sped((u-shot.day.wait)/(1-shot.day.wait))*(1-shot.day.wait):0),target,distance:0,
   yaw:look.yaw+shake.yaw,pitch:look.pitch+shake.pitch,lens,stop:shot.stop,focus:min(900,focus),
   ev:film.ev+(shot.ev??0),...daylight(film,shot,u)}
}

// --- the scouting ---------------------------------------------------------
// Everybody who comes by while the film runs, at every step of the solver.
async function whoComes(s,city,from,seconds,near,breathe,tell){
 const n=ceil(seconds*hz)+1,climate=climateOf(s),all=new Map(),scene={...s,time:from}
 // The solver begins at zero. A little at a time, so that the page stays awake.
 for(let t=0;t<from;t+=.5){scene.time=t;trafficAt(scene,city);tell?.(.15*t/from);await breathe()}
 for(let i=0;i<n;i++){
   scene.time=from+i/hz
   for(const a of trafficAt(scene,city)){
     const id=(a.car?'car ':a.spot?'spot ':'')+a.seed
     let q=all.get(id)
     if(!q){
       if(!near(a.x,a.z))continue
       q={id,seed:a.seed,car:!!a.car,stays:!!a.spot,act:a.act,x:new Float64Array(n),y:new Float64Array(n),z:new Float64Array(n),turn:new Float64Array(n),speed:new Float64Array(n),there:0,first:i,row:a.row,pet:!!a.route?.pet,
         wide:a.car?hypot(a.w??1,(a.l??2)*.55):.32,tall:a.car?a.row?.high??1.6:0,cart:a.cartKind!==undefined&&a.cartKind>=0}
       if(!a.car&&!q.pet)q.tall=personOf(a.seed,a.climate??climate,a.role??a.route?.role)?.s.stature??1.68
       all.set(id,q)
     }
     if(q.first+q.there!==i)continue
     q.there++
     q.x[i]=a.x;q.z[i]=a.z;q.turn[i]=a.angle??0;q.speed[i]=a.speed??0
     q.y[i]=a.car?a.lift||0:(a.spot?a.spot.floor??0:a.ground?.(a.x,a.z)??0)
   }
   tell?.(.15+.45*i/n);await breathe()
 }
 return {n,from,list:[...all.values()]}
}
// The points of all streets and paths near a place.
function ways(g,[X,Z],reach,step=11){
 const out=[]
 for(const [rows,k,road] of [[g.roads,1,1],[g.paths,2,0]])for(const row of rows??[]){
   const p=row[k]
   if(road&&row[3])continue
   for(let i=2;i<p.length;i+=2){
     const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],l=hypot(dx,dz),n=ceil(l/step)
     for(let j=0;j<n;j++){
       const x=p[i-2]+dx*(j+.5)/n,z=p[i-1]+dz*(j+.5)/n
       if(hypot(x-X,z-Z)<reach)out.push({x,z,turn:atan2(dx,dz),road:!!road,wide:road?row[0]:2})
     }
   }
 }
 return out
}
// What is worth a picture from afar: what somebody drew by hand, then what is high and has a name.
function sights(g,s,[X,Z]){
 const map=survey(g),out=[],has=new Set()
 for(const q of landmarksOf(g,s.seed,map)??[]){
   const h=max(...q.lots.map(l=>l.h),...q.solids.map(p=>p.y+p.h),4),r=max(4,...q.lots.map(l=>hypot(l.X-q.x,l.Z-q.z)+l.reach))
   const d=hypot(q.x-X,q.z-Z)
   if(d<900&&h>7){out.push({name:q.name,x:q.x,z:q.z,h,r:min(r,90),worth:1.4,d});has.add(q.name)}
 }
 const named=new Map()
 for(const l of map.lots){
   const {name}=l.f
   if(!name||has.has(name)||l.f.open)continue
   const old=named.get(name)
   if(!old||l.h>old.h)named.set(name,{name,x:l.X,z:l.Z,h:l.h,r:min(60,l.reach),d:hypot(l.X-X,l.Z-Z),
     worth:min(1,l.h/90)+(/church|cathedral|temple|tower|palace|museum|theatre|station|shrine/.test([l.f.use,l.kind].join())?.5:0)})
 }
 out.push(...[...named.values()].filter(q=>q.d<420&&q.h>14).sort((a,b)=>b.worth-a.worth).slice(0,8))
 return out.sort((a,b)=>b.worth*(1+30/(30+b.d))-a.worth*(1+30/(30+a.d))).slice(0,9)
}

// From now to the end of the evening light, or from the night to the morning sun.
function hoursTo(s){
 const at=h=>{const q={lat:s.lat,lon:s.lon,date:s.date,hour:(s.hour+h)%24};sunlight(q);return q.alt},night=at(0)<-.02
 for(let h=.25;h<24;h+=.25)if(night?at(h)>.12:at(h)<-.13)return h
 return 12
}
// What the music has to know of a place: its light, its weather, how full and how near to water.
function moodOf(s,wet,[X,Z]){
 let n=0
 for(let i=0;i<48;i++)n+=wet(X+90*sqrt(i/48)*cos(i*2.4),Z+90*sqrt(i/48)*sin(i*2.4))
 const month=(+(s.date??'').slice(5,7)||6)+((s.lat??0)<0?6:0),snow=s.forecast===3
 return {hour:s.hour??12,rain:snow?0:max(s.rain??0,s.forecast===2||s.forecast===4?.8:0),snow:snow?1:0,people:s.people??.3,traffic:s.traffic??.3,
   water:min(1,n/12),lat:s.lat??0,lon:s.lon??0,season:['winter','spring','summer','autumn'][floor(month%12/3)]}
}
// What a film tells, and how long each part of it lasts in a film of 20 seconds.
const stories=[
 [['wide',4.25],['walk',3],['face',2.5],['feet',2.25],['crane',8]],
 [['wide',4.25],['feet',2.25],['walk',3],['face',2.5],['crane',8]]
]
// Six pictures of one place: views, somebody, a face, and one from above.
const album=[['wide',2],['face',2],['wide',2],['walk',2],['wide',2],['crane',10]]
// solids: the district as it is built for a scene. Every place has a mesh of its own, with
// the trees and posts near it, and that is the one that a camera must not touch.
export async function direct(s,city,{take=0,aspect=16/9,seconds=20,stills=false,breathe=async()=>{},tell=()=>{},solids=async s=>districtView(s)}={}){
 const g=mapOf(s),map=survey(g)
 const centre=[round(s.target[0]/24)*24,round(s.target[2]/24)*24]
 // Wherever in the square somebody asks, the scout starts from its middle.
 const scout={...s,target:[centre[0],heightAt(g.ground,...centre)+1.65,centre[1]],distance:0,lens:35,inspect:null}
 city=await solids(scout)??city
 let see=blockers(city.static)
 const views=new Map([[detailView(scout).key,see]])
 const seed=((s.seed>>>0)^(centre[0]*73856093)^(centre[1]*19349663)^((take+1)*83492791))>>>0,random=rng(seed)
 // A film has a clock of its own, near the start of the solver's, but after everything that
 // somebody has done here: what was placed at noon stands in the film too.
 const from=max(8+take%5*7,ceil((s.journal?.events.at(-1)?.time??0)+1))
 const base={...s,time:from}
 // Cuts fall between two frames of a film of 24 a second.
 // The order in which an editor would tell it: from the whole to the face, or feet first.
 // rate: how fast the world goes. Steps in slow motion show how somebody walks.
 const story=stills?album:stories[floor(random()*stories.length)],clock={feet:.5}
 const waters=(g.water??[]).map(([,p])=>p).filter(p=>p?.length>5)
 const wet=(x,z)=>waters.some(p=>inside(x,z,p))
 // It cuts on the beat of the music that is written for it.
 const mood=moodOf(s,wet,centre),{beats}=pulse({seconds,seed,mood})
 const onBeat=t=>beats.reduce((a,b)=>abs(b-t)<abs(a-t)?b:a)
 let start=0,since=0,told=0
 const lay=story.map(([kind,long])=>{
   told+=long*seconds/20
   const slot={kind,long:round((stills?told:onBeat(told))*24)/24-start,at:start,rate:clock[kind]??1,since}
   start+=slot.long;since+=slot.long*slot.rate
   return slot
 })
 lay.at(-1).long=seconds-lay.at(-1).at
 // What everybody knows a city by is worth a walk: places from where it fills a frame.
 const targets=sights(g,s,centre)
 const outside=targets.filter(q=>q.worth>=1.3).slice(0,2).flatMap(q=>ways(g,[q.x,q.z],q.r+2.4*q.h,17)
   .filter(p=>hypot(p.x-q.x,p.z-q.z)>q.r*.6+.7*q.h&&hypot(p.x-centre[0],p.z-centre[1])>125&&hypot(p.x-centre[0],p.z-centre[1])<520)
   .map(p=>({p,k:random()})).sort((a,b)=>a.k-b.k).slice(0,18).map(q=>q.p))
 const near=(x,z)=>hypot(x-centre[0],z-centre[1])<150||outside.some(p=>hypot(p.x-x,p.z-z)<32)
 const crowd=await whoComes(base,city,from,lay.reduce((n,q)=>n+q.long*q.rate,.5),near,breathe,tell)
 const span=q=>[round(q.since*hz),min(crowd.n-1,round((q.since+q.long*q.rate)*hz))]
 const land=(x,z)=>heightAt(g.ground,x,z)+floorAt(city.floor,x,z)
 const sun={az:s.az??0,alt:s.alt??0},ray=[sin(sun.az)*cos(sun.alt),sin(sun.alt),cos(sun.az)*cos(sun.alt)]
 const [,tallest]=field(28,aspect)

 // Is there room for a camera, now and while everybody walks?
 function stands(p,i,but=null,apart=.7){
   if(p[1]<land(p[0],p[2])+.12||see.room(p,.34)<.33)return false
   for(const q of crowd.list){
     if(q===but||i<q.first||i>=q.first+q.there||p[1]>q.y[i]+q.tall+.5)continue
     if(hypot(q.x[i]-p[0],q.z[i]-p[2])<apart+q.wide)return false
   }
   return true
 }
 // How much of the picture is taken by who drives and stands about, as the largest share of
 // one of them. A box around the body is fair enough for a lorry before the lens.
 const parked=(city.plan?.parked??[]).filter(a=>near(a.x,a.z)).map(a=>({x:a.x,y:land(a.x,a.z),z:a.z,wide:1.6,tall:a.row?.high??1.7}))
 function crowded(eye,look,lens,i,but=null,within=1e9){
   const [h,v]=field(lens,aspect)
   let most=0
   const box=(o,x,y,z)=>{
     if(abs(x-eye[0])+abs(z-eye[2])>60)return
     const m=project(eye,look,[x,y+o.tall/2,z],lens,aspect)
     if(m.depth<-.3*o.wide||m.depth>within)return
     // Beside the lens and nearly behind it, a long body still reaches into the picture.
     const depth=max(.4,m.depth),k=m.depth/depth,X=.5+(m.x-.5)*k,Y=.5+(m.y-.5)*k
     const w=o.wide/depth/h/2,t=o.tall/2/depth/v/2
     most=max(most,max(0,min(1,X+w)-max(0,X-w))*max(0,min(1,Y+t)-max(0,Y-t)))
   }
   for(const o of crowd.list)if(o!==but&&i>=o.first&&i<o.first+o.there)box(o,o.x[i],o.y[i],o.z[i])
   for(const o of parked)box(o,o.x,o.y,o.z)
   return most
 }
 // Does somebody step between the camera and the subject?
 function covered(p,q,i,but){
   const dx=q[0]-p[0],dz=q[2]-p[2],l2=dx*dx+dz*dz||1
   for(const o of crowd.list){
     if(o===but||i<o.first||i>=o.first+o.there)continue
     const x=o.x[i]-p[0],z=o.z[i]-p[2],t=(x*dx+z*dz)/l2
     if(t<.02||t>.93)continue
     if(abs(x*dz-z*dx)/sqrt(l2)<o.wide+.05&&p[1]+(q[1]-p[1])*t<o.y[i]+o.tall)return true
   }
   return false
 }
 // What a frame shows, from a net of rays: how much sky, how much wall in front of the
 // lens, how many layers of depth, how much water.
 function composition(eye,look,lens,columns=13,rows=8,close=4.5){
   const [h,v]=field(lens,aspect),c=cos(look.yaw),b=sin(look.yaw),t=cos(look.pitch),u=sin(look.pitch)
   let sky=0,near=0,water=0,sum=0,sq=0
   for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
     const X=h*(2*(i+.5)/columns-1),Y=v*(1-2*(j+.5)/rows),d=[b*t+c*X+b*u*Y,-u+t*Y,c*t-b*X+c*u*Y]
     const l=hypot(...d),reach=d[1]<-1e-4?(eye[1]-land(eye[0],eye[2]))/-d[1]*l:900
     const free=see.first(eye,add(eye,d),{far:min(900,reach)})
     if(free===Infinity&&d[1]>=-1e-4){sky++;continue}
     const m=min(free,reach)
     if(free<close)near++
     if(free===Infinity&&wet(eye[0]+d[0]/l*m,eye[2]+d[2]/l*m))water++
     const q=log(max(1,m));sum+=q;sq+=q*q
   }
   const n=columns*rows,solid=max(1,n-sky)
   return {sky:sky/n,near:near/n,water:water/n,deep:sum/solid,layers:sqrt(max(0,sq/solid-(sum/solid)**2))}
 }
 // Light from the side models, light from ahead glows when it is low, light from behind is flat.
 const lit=yaw=>{
   if(sun.alt<.02)return 0
   const a=abs(turn(yaw-sun.az))
   return sun.alt<.3&&a<1?.45:.5*abs(sin(a))-(a<.6?.15:0)
 }
 const liked=q=>-1.5*abs(q.sky-.3)-3.5*q.near+.55*min(1.6,q.layers)+.16*min(5,q.deep)+min(.5,2*q.water)

 // A shot was found among the solids around the middle. Does it hold among those that
 // will stand there when it is made?
 async function holds(slot,shot){
   const q={...shot,...slot,hand:0,seed:0,time:0},film={aspect,ev:0,shots:[q]}
   let last=null
   for(const u of [.02,.2,.4,.6,.8,.98]){
     const p=poseOf(film,q.at+q.long*u,{shot:q}),scene={...base,...p,time:from,inspect:null},{key}=detailView(scene)
     if(!views.has(key)){const c=await solids(scene);await breathe();views.set(key,c?blockers(c.static):see)}
     const here=views.get(key)
     if(here.room(p.target,.34)<.33||last&&!here.free(last,p.target,.34))return false
     if(q.track&&q.kind!=='crane'&&here.first(p.target,add(subjectAt(q,u),q.aim.from),{but:.45})<Infinity)return false
     if(here!==see){
       const old=see;see=here
       const c=composition(p.target,p,p.lens,11,7,q.kind==='wide'||q.kind==='crane'?4.5:.8*p.focus),lost=q.goal&&visible(p.target,q.goal)<.5
       see=old
       if(u>.1&&(c.near>.2||lost&&(q.kind==='wide'||u>.9)))return false
     }
     last=p.target
   }
   return true
 }
 // --- 1. The place ---
 const all=ways(g,centre,125),wides=[]
 const visible=(eye,q)=>{
   let n=0
   const dx=q.x-eye[0],dz=q.z-eye[2],d=hypot(dx,dz)||1,edge=max(2,d-q.r-1),points=[[0,.9],[0,.62],[0,.35],[.45,.6],[-.45,.6]]
   for(const [w,h] of points){
     const p=[q.x+dz/d*q.r*w,q.h*h,q.z-dx/d*q.r*w]
     if(see.first(eye,p)>edge*hypot(d,p[1]-eye[1])/d-3)n++
   }
   return n/points.length
 }
 // A spread of places to stand, always the same for a seed.
 const stations=all.map(p=>({p,k:random()})).sort((a,b)=>a.k-b.k).slice(0,56).map(q=>q.p).concat(outside)
 for(const [index,p] of stations.entries()){
   for(const high of [1.65,4.5]){
     const eye=[p.x,land(p.x,p.z)+high,p.z]
     if(!stands(eye,8,null,1.2))continue
     const options=targets.map(q=>{
       const d=hypot(q.x-eye[0],q.z-eye[2])
       if(d<q.r+max(9,.55*q.h))return null
       // The whole of it in six tenths of the frame, or as much as a normal lens can.
       const lens=max(22,min(50,.62*2*tallest*28*d/max(q.h,2.4*q.r/aspect,9))),share=visible(eye,q)
       // Nobody wants half a tower: closer than this its head is out of the picture.
       return share<.6||q.h-eye[1]>1.7*tallest*28/lens*d?null:{q,lens,share,look:aimAt(eye,[q.x,min(q.h*.5,eye[1]+d*.3),q.z],[index%2?.38:.62,.46],lens,aspect)}
     }).filter(Boolean).sort((a,b)=>b.q.worth*b.share-a.q.worth*a.share).slice(0,2)
     // Or down the street, as far as it goes.
     for(const back of [0,PI])options.push({q:null,lens:28,share:0,look:{yaw:p.turn+back,pitch:-.03}})
     // The first picture says where we are: what the place is known for comes before any fine house.
     for(const o of options){
       const c=composition(eye,o.look,o.lens)
       if(c.near>.2||c.sky>.75)continue
       let company=0,parked=0
       for(const a of city.plan?.parked??[]){const v=project(eye,o.look,[a.x,.7,a.z],o.lens,aspect);if(v.depth>2&&v.depth<32&&v.x>0&&v.x<1&&v.y<1)parked++}
       for(const a of crowd.list)if(!a.stays&&a.first<9&&a.there>10){const v=project(eye,o.look,[a.x[8],1,a.z[8]],o.lens,aspect);if(v.depth>3&&v.depth<45&&v.x>.05&&v.x<.95)company++}
       wides.push({eye,...o,c,score:liked(c)+(o.q?o.share*(1.1*min(1.4,.5+o.q.worth)+(o.q.worth>=1.3?1:0)):0)+lit(o.look.yaw)+min(.5,.07*company)-min(.7,.12*parked)+(high<2?.08:0)+.2*random()})
     }
   }
   if(index%4===3){tell(.6+.2*index/stations.length);await breathe()}
 }
 wides.sort((a,b)=>b.score-a.score)
 // Cars far away first. In a street that is full of them a nearer one is better than no film.
 const wide=async(slot,used=[])=>await wideWith(slot,used,.1)??await wideWith(slot,used,.22)
 async function wideWith(slot,used,most){
   let asked=0
   const {long}=slot,[i,j]=span(slot)
   for(const o of wides.slice(0,60)){
     if(used.some(u=>hypot(u.eye[0]-o.eye[0],u.eye[2]-o.eye[2])<14||u.q&&u.q===o.q))continue
     // A camera of some weight needs its time to get going, however short the shot is.
     const axis=axisOf(o.look),side=[axis[2],0,-axis[0]],l=hypot(axis[0],axis[2])||1
     // The peak second derivative of our speed ramp is 10 / sqrt(3).
     // Limit jerk to 1.95 m/s³ even for a brief cutaway replacing a close-up.
     const ease=min(.5,1.3/long),step=long*min(.42,1.95*(long*ease)**2*(1-ease/2)*Math.sqrt(3)/10)
     // Past something near, or towards what it is about. Never up and down.
     for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,0,1],[0,.6,.5],[0,0,0]]){
       const go=[(side[0]*dx+axis[0]*dz)/l*step,dy*step,(side[2]*dx+axis[2]*dz)/l*step]
       const a=add(o.eye,go,-.5),b=add(o.eye,go,.5)
       // Lift the dolly as a whole above the quay. Moving just one end
       // changes its speed and makes it dive at a steep bank.
       const lift=max(0,land(a[0],a[2])+1.2-a[1],land(b[0],b[2])+1.2-b[1])
       a[1]+=lift;b[1]+=lift
       if(!see.free(a,b,.34))continue
       let ok=true
       for(let k=i;k<=j&&ok;k+=2)ok=stands(mix(a,b,(k-i)/(j-i||1)),k,null,.9)
       for(let k=i;k<=j&&ok;k+=3)ok=crowded(mix(a,b,(k-i)/(j-i||1)),o.look,o.lens,k)<most
       if(!ok)continue
       const d=o.q?hypot(o.q.x-o.eye[0],o.q.z-o.eye[2]):60,aim=add(o.eye,axis,d)
       const shot={kind:'wide',goal:o.q,about:o.q?.name??null,eye:{from:a,to:b,ease:[ease,0]},aim:{from:aim,frame:[.5,.5]},lens:[o.lens,o.lens*(dz?1.03:1)],stop:5.6,hand:.12,score:o.score}
       if(!await holds(slot,shot)){if(++asked>9)return null;break}
       used.push(o)
       return shot
     }
   }
   return null
 }

 // --- 2. Somebody ---
 const lead=(track,i,j)=>{
   const cut=k=>Array.from(track[k].subarray(i,j+1)),x=cut('x'),y=cut('y'),z=cut('z')
   return {x:fit(x,3),y:fit(y,1),z:fit(z,3),real:{x,y,z}}
 }
 // One way to go along with somebody. off: from how far to the side of straight ahead the
 // lens looks at them, in radians.
 function company(q,slot,{off,range,high,aim,lens,frame,stop,kind,drift=0,face=false}){
   const [i,j]=span(slot)
   if(i<q.first||j>=q.first+q.there)return null
   const heading=atan2(q.x[j]-q.x[i],q.z[j]-q.z[i]),gone=hypot(q.x[j]-q.x[i],q.z[j]-q.z[i])
   const front=gone>.8?heading:q.turn[i+j>>1]
   const place=a=>[sin(front+a)*range,high,cos(front+a)*range]
   const track=lead(q,i,j),head=[0,aim,0],from=place(off-drift/2),to=place(off+drift/2)
   let score=0
   const n=6
   for(let k=0;k<=n;k++){
     const u=k/n,m=i+round((j-i)*u),w=[along(track.x,u),along(track.y,u),along(track.z,u)],eye=add(w,mix(from,to,u))
     // The line of the camera may leave whoever walks only by so much.
     const real=[q.x[m],q.y[m],q.z[m]],miss=hypot(w[0]-real[0],w[2]-real[2])
     if(miss>.12*range)return null
     const body=add(real,head)
     if(!stands(eye,m,q,.55))return null
     if(see.first(eye,body,{but:.45})<Infinity||covered(eye,body,m,q))return null
     if(face){
       const away=abs(turn(q.turn[m]-front))
       if(away>.7)return null
       if(sun.alt>.02&&see.first(body,add(body,ray),{far:90})===Infinity)score+=.09
     }
     const back=min(60,see.first(eye,add(eye,add(body,eye,-1),1),{far:60,skip:()=>false}))
     score+=.05*log(max(1,back))
   }
   const look=front+off+PI,here=[along(track.x,.5),along(track.y,.5),along(track.z,.5)],eye=add(here,mix(from,to,.5))
   score+=.6*lit(look)+(face?.9*cos(off):0)
   // A post or a wall at the edge that is nearer than the subject, or a stranger who fills the frame.
   const view=composition(eye,aimAt(eye,add(here,head),frame,lens,aspect),lens,11,7,.86*range)
   if(view.near>.14)return null
   score+=.4*liked(view)-2*view.near
   // Asked at three moments, as they come and go.
   for(const u of [.1,.5,.9]){
     const w=[along(track.x,u),along(track.y,u),along(track.z,u)],p=add(w,mix(from,to,u))
     const size=crowded(p,aimAt(p,add(w,head),frame,lens,aspect),lens,i+round((j-i)*u),q,face?2.2*range:range+2.5)
     if(size>.3)return null
     score-=1.6*size
   }
   const sunny=sun.alt>.02&&see.first(add(here,head),add(add(here,head),ray),{far:90})===Infinity
   // The meter reads the whole picture. By night the lamps in it would leave a face dark.
   return {ev:sunny?0:sun.alt<-.05?1.2:.6,kind,face,who:q.id,track,eye:{from,to,track:true,ease:[0,0]},aim:{from:head,track:true,frame},lens:[lens,lens],stop,score,front,off}
 }
 const sizes=(q,share,part,lens)=>part/(2*field(lens,aspect)[1]*share)
 function person(q,plan){
   const h=q.tall,out={},upright=aspect<1
   const best=(slot,list)=>{
     let top=null
     for(const o of list){const r=company(q,slot,o);if(r&&(!top||r.score>top.score))top=r}
     return top
   }
   // The camera stays on one side of the line that somebody walks.
   for(const side of [1,-1]){
     const r={}
     r.walk=best(plan.walk,[.35,.6,.9].flatMap(a=>[.62,.5].map(share=>({kind:'walk',off:side*a,drift:side*.12,range:sizes(q,share,h*.62,upright?35:50),high:h*.86,aim:h*.74,lens:upright?35:50,frame:[side>0?.42:.58,.4],stop:2.8}))))
     if(!r.walk)continue
     r.face=best(plan.face,[.12,.3,.5,.8].map(a=>({kind:'face',face:true,off:side*a,drift:-side*.1,range:max(1.5,sizes(q,.62,.42,upright?70:85)),high:h*.93,aim:h*.925,lens:upright?70:85,frame:[side>0?.44:.56,.42],stop:2})).filter(o=>abs(abs(o.off)-abs(r.walk.off))>.3))
     r.feet=plan.feet&&best(plan.feet,[1.57,1.2,1.9,.5].map(a=>({kind:'feet',off:side*a,drift:side*.1,range:2.4,high:.26,aim:.34,lens:upright?28:40,frame:[side>0?.4:.6,.56],stop:4})))
     const total=1.2*r.walk.score+(r.face?1.4+r.face.score:0)+(r.feet?.7+r.feet.score:0)
     if(!out.total||total>out.total)Object.assign(out,{face:null,feet:null},r,{total})
   }
   return out.total?out:null
 }
 const plan=Object.fromEntries(lay.map(q=>[q.kind,q]))
 const until=plan.crane.since,walkers=crowd.list.filter(q=>!q.car&&!q.pet&&!q.cart&&q.tall>1.35&&q.first===0&&q.there>=crowd.n-1&&hypot(q.x[0]-centre[0],q.z[0]-centre[1])<95)
 const quick=q=>{
   const i=round(min(...['walk','face','feet'].map(k=>plan[k]?.since??1e9))*hz),j=round(until*hz),gone=hypot(q.x[j]-q.x[i],q.z[j]-q.z[i])
   let bent=0,slow=0
   for(let k=i;k<j;k+=4){bent+=abs(turn(q.turn[k+4]-q.turn[k]));slow+=q.speed[k]<.4}
   return (q.stays?-.9:min(1,gone/8))-.4*min(3,bent)-.06*slow+.25*random()
 }
 const found=[]
 for(const [n,{q}] of walkers.map(q=>({q,k:quick(q)})).sort((a,b)=>b.k-a.k).slice(0,48).entries()){
   const r=person(q,plan)
   if(r)found.push({...r,q})
   if(n%3===2){tell(.8+.15*n/48);await breathe()}
 }

 let hero=null,other=null
 for(const r of found.sort((a,b)=>b.total-a.total).slice(0,6)){
   if(!await holds(plan.walk,r.walk))continue
   if(r.face&&!await holds(plan.face,r.face))r.face=null
   if(r.feet&&!await holds(plan.feet,r.feet))r.feet=null
   if(!hero||!hero.face&&r.face){other=hero??other;hero=r}
   else other??=r
   if(hero.face&&(other||!stills))break
 }

 // --- 3. Up over the roofs ---
 async function crane(slot,q){
   const [i,j]=span(slot),rises=[]
   const starts=q?[[q.x[i],q.y[i],q.z[i]]]:wides.slice(0,6).map(o=>[o.eye[0],land(o.eye[0],o.eye[2]),o.eye[2]])
   const heading=q?(hypot(q.x[j]-q.x[i],q.z[j]-q.z[i])>1?atan2(q.x[j]-q.x[i],q.z[j]-q.z[i]):q.turn[i]):0
   const turns=q?[0,.45,-.45,.9,-.9,1.5,-1.5]:Array.from({length:12},(_,k)=>k*PI/6)
   for(const o of starts)for(const a of turns)for(const up of [32,24,15])for(const back of [16,7]){
     const y=heading+a,d=[sin(y),0,cos(y)],eye=[o[0]-d[0]*3.4,o[1]+(q?q.tall*.95:1.7),o[2]-d[2]*3.4],end=[eye[0]-d[0]*back,o[1]+up,eye[2]-d[2]*back]
     const way={from:eye,to:end,ease:[.35,.3],late:.08}
     let ok=stands(eye,i,q,.5),last=eye
     for(let k=1;k<=14&&ok;k++){
       const u=k/14,p=mix(eye,end,cruise(u,...way.ease));p[1]=mix(eye[1],end[1],smooth((u-way.late)/(1-way.late)))
       ok=see.free(last,p,.55)&&stands(p,min(j,i+round((j-i)*u)),q,.5);last=p
     }
     if(!ok)continue
     // Where the look goes in the end: to what one knows, else as far as one sees.
     const goals=targets.filter(t=>abs(turn(atan2(t.x-end[0],t.z-end[2])-y))<.9&&hypot(t.x-end[0],t.z-end[2])>t.r+25).slice(0,3).map(t=>({t,p:[t.x,min(t.h*.55,up+20),t.z]}))
     goals.push({t:null,p:[end[0]+d[0]*160,min(8,up*.3),end[2]+d[2]*160]})
     for(const {t,p} of goals){
       const look=aimAt(end,p,[.5,t?.42:.4],24,aspect),c=composition(end,look,24)
       const score=liked(c)+.3*min(5,c.deep)+(t?.9*visible(end,t)*min(1.4,.4+t.worth):0)+up/60+lit(look.yaw)*.6+.1*random()
       if(c.near<.05)rises.push({kind:'crane',goal:t,about:t?.name??null,who:q?.id??null,eye:way,aim:{from:q?[0,q.tall*.85,0]:add(eye,d,9),track:!!q,to:p,wait:.12,until:.72,frame:[.5,.5],frameTo:[.5,t?.42:.4]},
         lens:[28,24],stop:5.6,hand:0,score,...q&&{track:lead(q,i,j)}})
     }
   }
   for(const r of rises.sort((a,b)=>b.score-a.score).slice(0,5))if(await holds(slot,r))return r
   return null
 }
 const used=[],picked={walk:(stills&&other||hero)?.walk,face:hero?.face,feet:hero?.feet,crane:await crane(plan.crane,hero?.q)??(hero?await crane(plan.crane,null):null)}
 // Nobody to follow, no room to rise: other views of the place, which there always are.
 const shots=[]
 for(const slot of lay){
   const shot=picked[slot.kind]??await wide(slot,used)
   if(shot)shots.push({...shot,...slot,kind:shot.kind,})
 }
 if(!shots.length)throw Error('Nothing to film here.')
 shots[0].at=0
 for(const [i,q] of shots.entries()){
   // Without one of them the others hold a little longer.
   q.long=(shots[i+1]?.at??seconds)-q.at
   q.time=from+q.since;q.seed=seed%997+i*13
   // It ends as the lights go on, and by night with the morning.
   if(q.kind==='crane'&&s.sunMode!==6&&Number.isFinite(s.lat))q.day={hours:hoursTo(s),wait:.5,haste:3}
   q.hand??=q.kind==='face'?.8:q.kind==='walk'?1:.5
 }
 tell(1)
 return {version:1,key:s.key,ev:s.ev??0,...s.sunMode!==6&&Number.isFinite(s.lat)&&{hour:s.hour,date:s.date,lat:s.lat,lon:s.lon,az:s.az,alt:s.alt},take,seed,mood,aspect,seconds,from,shots,place:centre,hero:hero?.q.id??null,about:shots.find(q=>q.about)?.about??null}
}
// The districts that a film needs, one for each place where it stands, so that they can be
// there before it starts.
export const standpoints=(film,s)=>film.shots.flatMap(q=>[0,.999].map(u=>({...s,...poseOf(film,q.at+q.long*u)})))
// The film for a file: one pose for every frame and for every moment of its shutter.
export const framesOf=(film,fps)=>i=>{
 const k=max(0,min(film.seconds*fps-1,round(i)))
 return poseOf(film,i/fps,{shot:shotAt(film,k/fps)})
}
// The six frames of an album, each at its best moment.
export const framesFrom=album=>album.shots.map(q=>({kind:q.kind,about:q.about??null,...poseOf(album,q.at+q.long*(q.kind==='crane'?.999:.5),{shot:{...q,day:null,hand:0}})}))
