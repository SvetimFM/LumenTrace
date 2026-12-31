// Where people are who do not come by, but stay. A thing brings its places with it:
// `seats` and `stands` of its row in things.js or wares.js. Which of them somebody
// takes follows from the map, from the hour and from the weather, never from how
// long the film has been running: that moves their hands and heads, not them.
import {boxFree,clearOf,dryAt,onRoad} from './traffic.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {indoorsAt,nearbyFootprints} from './fabric.js?v=a24778a34563'
import {overhead,jetties,jettyTop} from './pavement.js?v=a24778a34563'
import {footfall,pulse} from './rhythm.js?v=a24778a34563'
import {coverAt} from './awning.js?v=a24778a34563'
import {conditions} from './weather.js?v=a24778a34563'
import {airOf,climateOf} from './wardrobe.js?v=a24778a34563'
import {pastime,gestures} from './postures.js?v=a24778a34563'
import {lotSeed,placeSeed} from './architecture.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {seatTogether,tableOf} from './conversation.js?v=a24778a34563'
const {min,max,sin,cos,floor,ceil,round,abs,hypot,PI}=Math,RAD=PI/180,REACH=285

// A line of places set back from the water and clear of the gate, the
// guide piles and the gangways. Keys belong to the map, even after a pan.
export function waitingPlaces(g,map,seed){
 const out=[]
 for(const {dock:q} of jetties(g,map)){
   if(!q)continue
   const {x,z,a,c,s,w,l,gate}=q,base=placeSeed(seed,g,x,z,843),floor=jettyTop(g)
   for(const side of [-1,1]){
     const width=w-side*gate-3.22
     if(width<0)continue
     const n=min(4,1+Math.floor(width/1.05))
     for(let i=0;i<n;i++){
       const key=lotSeed(base,side+1,i,844),r=rng(key)
       const u=gate+side*(2.12+width*(n===1?.5:i/(n-1))),v=l-.84-.5*r()
       out.push({x:x+c*u+s*v,z:z-s*u+c*v,y:floor,floor,yaw:a+.48*(r()-.5),
         act:'wait',kind:'busstop',is:'shelter',deck:q.label,key})
     }
   }
 }
 return out
}

const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
const serviceRange=spot=>spot.deck?50:36
export const serviceViews=(spots,map)=>nearbyFootprints(map,
 spots.filter(q=>q.kind==='busstop').map(q=>({x:q.x,z:q.z,range:serviceRange(q)})))

// A larger or approaching vehicle attracts more attention. Sum angular
// directions, so that passing buses exchange the gaze without a jump.
// Look just behind the current position of the cab for reaction time.
export function approaching(a,services,map){
 const boat=!!a.spot.deck,range=serviceRange(a.spot)
 let x=0,z=0,y=0,total=0
 for(const q of services){
   if((q.row.plan==='boat')!==boat)continue
   const lead=q.row.long*.29-(.15+.13*a.seed)*(q.speed??0)
   const X=q.x+q.d*lead-a.x,Z=q.z+q.c*lead-a.z,r=hypot(X,Z)
   if(r>=range||r<.1)continue
   const front=(X*a.d+Z*a.c)/r,closing=-(X*(q.vx??0)+Z*(q.vz??0))/r
   const high=(q.lift??0)+q.row.high*.65
   if(front<-.3||abs(high-a.spot.floor-1.5)>3)continue
   const size=q.row.long/(r+q.row.long*.35)
   let weight=size*size*smooth(1.75*(front+.3))*smooth((range-r)/(.5*range))*(.22+.78*smooth(.56+closing*.22))
   if(weight<.0001)continue
   if(map){
     for(let i=2;i<r-1;i+=2)if(indoorsAt(map,a.x+X*i/r,a.z+Z*i/r)){weight=0;break}
   }
   x+=weight*X/r;z+=weight*Z/r
   y+=weight*(high-a.spot.floor-1.5)/r;total+=weight
 }
 const amount=hypot(x,z)
 if(amount<.0001)return null
 const free=/^(phone|typing|call|reading)$/.test(a.act)?.23:1
 return {x,z,y,follow:free*amount/(total+.24)}
}

// Keep moments of a conversation intact across a seek. Only copy a
// table when one of its members looks towards a bus in this picture.
export function waitingForService(people,traffic,map){
 const buses=traffic.filter(q=>q.car&&q.row?.halts)
 if(!buses.length)return people
 const copies=new Map()
 for(const a of people){
   if(a.spot.kind!=='busstop')continue
   const gaze=approaching(a,buses,map)
   if(!gaze)continue
   if(!copies.has(a))for(const p of tableOf(a)?.people??[a])copies.set(p,{...p})
   copies.get(a).arrival=gaze
 }
 if(!copies.size)return people
 seatTogether([...copies.values()])
 return people.map(a=>copies.get(a)??a)
}

// Some stand on the thing itself, on the floor of a cart or a step.
const underfoot=(row,u,v)=>row.solids.reduce((y,p)=>p.shape==='box'&&!p.tilt&&abs(u-p.u)<p.w&&abs(v-p.v)<p.l&&p.y+p.h<.45?max(y,p.y+p.h):y,0)
// The places that settled things bring (contract: {x, y, z, yaw, act, kind, key}).
// y is the height of a seat or of what is under a pair of feet, floor always the
// latter. Copies stand beside one another as placeThings() draws them.
export function spotsOf(list,height=()=>0){
 const out=[]
 for(const q of list){
   const {row,yaw,su=1,sv=1,copies=1}=q
   if(!row?.seats&&!row?.stands)continue
   const c=cos(yaw),d=sin(yaw),base=height(q),tall=(q.high??row.high)/row.high
   for(let n=0;n<copies;n++){
     const shift=(n-(copies-1)/2)*(row.repeat?.[0]??0)
     const add=(u,h,v,turn,act,i)=>{
       u=u*su+shift;v*=sv
       const is=q.kind==='busstop'&&q.f?.shelter?'shelter':q.f?.is
       out.push({x:q.x+c*u+d*v,y:base+h*tall,z:q.z-d*u+c*v,yaw:yaw+turn*RAD,act,kind:q.kind,key:lotSeed(q.seed,n,i,815),floor:act==='sit'?base:base+h*tall,group:lotSeed(q.seed,n,0,816),...(is&&{is}),...(q.f?.canopy&&{canopy:q.f.canopy})})
     }
     row.seats?.forEach(([u,h,v,turn=0],i)=>add(u,h,v,turn,'sit',i))
     row.stands?.forEach(([u,v,turn=0,act='look'],i)=>add(u,underfoot(row,u,v),v,turn,act,50+i))
   }
 }
 return out
}
// What somebody fills who is there: the legs of whoever sits reach out before the
// seat. The rounds of all others lead around it, taken or not.
export function bodyOf({x,z,yaw,act}){
 const c=cos(yaw),d=sin(yaw),[m,l,w]=act==='sit'?[.26,.36,.27]:[.02,.26,.28]
 return {x:x+d*m,z:z+c*m,w,l,c,d}
}
// Those in the street that can be used: nothing else stands there, no wall, no
// water and no lane. They belong to the map. Only how high they lie is a matter of
// the view.
const usable=new WeakMap()
export function outdoors(city,list){
 let all=usable.get(list)
 if(!all){
   usable.set(list,all=[])
   // Things may share a number, people may not.
   const seen=new Map(),own=q=>{const n=seen.get(q.seed)??0;seen.set(q.seed,n+1);return n?{...q,seed:lotSeed(q.seed,n,0,821)}:q}
   for(const q of list)for(const p of q.row?.seats||q.row?.stands?spotsOf([own(q)]):[]){
     const box=bodyOf(p),around=[[0,0],[-1,-1],[-1,1],[1,-1],[1,1]].map(([u,v])=>[box.x+u*box.w*box.c+v*box.l*box.d,box.z-u*box.w*box.d+v*box.l*box.c])
     // What stands on a roof has the roof to itself.
     if(q.f.over==null&&!(boxFree(city,box,q)&&around.every(([x,z])=>dryAt(city,x,z)&&!onRoad(city,x,z)&&!indoorsAt(city.survey,x,z))))continue
     all.push({p,box,q})
   }
 }
 return all
}

// What people do together where there is room: on the squares of a map, in its parks
// and where a pavement is wide. A row: each of them as [to the right, ahead, turn,
// what they do], and how often it is met beside the others. The map knows nothing of
// it. All of it is assumed.
export const scenes={
 'two who talk':{often:10,people:[[-.42,0,84,'talk'],[.42,.06,-92,'listen']]},
 'three who talk':{often:5,people:[[0,.52,180,'talk'],[-.48,-.24,60,'listen'],[.47,-.27,-60,'listen']]},
 'two with one telephone':{often:3,people:[[-.24,0,14,'show'],[.32,.02,-24,'watch']]},
 'somebody waits':{often:7,people:[[0,0,0,'wait']]},
 'somebody takes a picture':{often:4,people:[[0,0,0,'photograph']]},
 'a picture of a friend':{often:4,people:[[0,-1.25,0,'photograph'],[.05,1.25,180,'pose']]},
 'a picture of three':{often:2,people:[[0,-1.6,0,'photograph'],[-.55,1.3,176,'pose'],[0,1.34,180,'pose'],[.55,1.28,-176,'pose']]},
 'which way':{often:4,people:[[-.3,0,24,'map'],[.36,.1,-40,'point']]},
 'a guided tour':{often:.7,people:[[0,1.7,180,'guide'],[-.9,-.1,24,'listen'],[-.3,.1,8,'listen'],[.35,.05,-10,'listen'],[.95,-.15,-26,'listen'],[-.6,-.75,16,'watch'],[.05,-.65,0,'listen'],[.7,-.8,-18,'watch']]},
 'music':{often:.8,people:[[0,1.9,180,'play'],[-1.15,-.3,28,'listen'],[-.35,-.5,9,'watch'],[.45,-.35,-12,'listen'],[1.2,-.2,-32,'film']]},
}
// Where people meet, and how: about one place in a few, clear of everything by the
// width of somebody who walks by. Where that is belongs to the world, not to the square
// of the map that is loaded: a street has its places where it crosses lines that lie 13 m
// apart, whatever end of it the map knows. So they are still there when one walks on into
// the next square.
const EVERY=13
export function gatherings(city,map,{seed=1,ox=0,oz=0},taken=[]){
 const all=Object.entries(scenes),often=all.reduce((n,[,q])=>n+q.often,0)
 const out=[],near=(x,z,r)=>out.concat(taken).some(o=>abs(o.box.x-x)<r&&abs(o.box.z-z)<r&&(o.box.x-x)**2+(o.box.z-z)**2<r*r)
 // The carriageways of all streets, also of those that have no traffic of their own.
 const streets=(city.ways??[]).filter(p=>p.w>=3.5&&!p.facts?.shut),lanes=new Map(),cell=(x,z)=>floor(x/16)*4096+floor(z/16)
 for(const {w,tx} of streets)for(const e of tx){
   const c=cos(e.a),d=sin(e.a),lane=[e.x,e.z,c,d,e.l,w/2],cells=new Set()
   for(let v=0;v<e.l+8;v+=8)for(const a of [-9,0,9])for(const b of [-9,0,9])cells.add(cell(e.x+d*min(v,e.l)+a,e.z+c*min(v,e.l)+b))
   for(const k of cells){const list=lanes.get(k);if(list)list.push(lane);else lanes.set(k,[lane])}
 }
 const driven=(x,z)=>lanes.get(cell(x,z))?.some(([X,Z,c,d,l,h])=>{const u=x-X,v=z-Z,t=u*d+v*c;return t>-h&&t<l+h&&abs(u*c-v*d)<h})
 const open=(x,z,r)=>clearOf(city,x,z,r)&&dryAt(city,x,z)&&!onRoad(city,x,z)&&!driven(x,z)&&!indoorsAt(city.survey,x,z)
 // Steps, and bridges too low to stand under. Nobody stops there to talk.
 const low=overhead(map,city.survey).filter(q=>q.low<2.3),climbs=(x,z,r)=>low.some(q=>{const X=x-q.x,Z=z-q.z,v=X*q.dx+Z*q.dz;return v>-r&&v<q.l+r&&abs(X*q.dz-Z*q.dx)<q.half+r})
 function meet(x,z,share,yaw){
   if(max(abs(x),abs(z))>REACH)return
   const r=rng(lotSeed(seed,round((x+ox)*10),round((z+oz)*10),817))
   if(r()>share)return
   let pick=r()*often
   const [name,row]=all.find(([,q])=>(pick-=q.often)<0),reach=max(...row.people.map(([u,v])=>hypot(u,v)))+.35,key=floor(r()*2**32)
   yaw??=r()*2*PI
   if(near(x,z,reach+2.4)||climbs(x,z,reach+.9))return
   for(let k=0;k<12;k++){const a=k*PI/6;if(!open(x+sin(a)*(reach+.55),z+cos(a)*(reach+.55),.34))return}
   const c=cos(yaw),d=sin(yaw)
   const list=row.people.map(([u,v,turn,act],i)=>({x:x+c*u+d*v,y:0,z:z-d*u+c*v,yaw:yaw+turn*RAD,act,kind:'scene.'+name,key:lotSeed(key,i,0,818),floor:0,group:key}))
   if(!list.every(p=>open(p.x,p.z,.3)))return
   for(const p of list)out.push({p,box:bodyOf(p),q:{x:p.x,z:p.z,f:{}}})
 }
 // Who comes first keeps others away, so the order is the same in every square too.
 const step=9,tries=[]
 for(const [kind,p] of [...map.areas??[],...(map.green??[]).map(([,p])=>['park',p])])if(/^(pedestrian|square|footway|park|pier)$/.test(kind)){
   let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
   for(let i=0;i<p.length;i+=2){x0=min(x0,p[i]);x1=max(x1,p[i]);z0=min(z0,p[i+1]);z1=max(z1,p[i+1])}
   for(let i=floor((max(-REACH,x0)+ox)/step);i*step-ox<min(REACH,x1);i++)for(let j=floor((max(-REACH,z0)+oz)/step);j*step-oz<min(REACH,z1);j++){
     const key=lotSeed(seed,i,j,819),r=rng(key),x=(i+r())*step-ox,z=(j+r())*step-oz
     if(inside(x,z,p))tries.push([key,()=>meet(x,z,kind==='park'?.15:.32)])
   }
 }
 // Every street of the map, also one that is too far from the middle for traffic.
 for(const path of streets){
   const whole=path.tx.reduce((n,e)=>n+e.l,0)
   let gone=0
   for(const e of path.tx){
     const c=cos(e.a),d=sin(e.a),along=abs(d)>abs(c),from=along?e.x+ox:e.z+oz,to=along?d:c,ahead=to>0?1:-1
     for(let k=ceil(min(from,from+to*e.l)/EVERY);k*EVERY<=max(from,from+to*e.l);k++){
       const t=(k*EVERY-from)/to
       if(gone+t<7||gone+t>whole-7)continue
       const across=round((along?e.z+c*t+oz:e.x+d*t+ox)/4+.37)
       for(const m of [1,-1]){
         const key=lotSeed(seed,2*k+along,across,820+(m*ahead>0))
         tries.push([key,()=>{
           const r=rng(key),by=max(0,min(e.l,t+ahead*6*r()))
           for(let far=1.6;far<7;far+=.7){
             const side=m*(path.w*.56+far+r()),n=out.length
             meet(e.x+d*by+c*side,e.z+c*by-d*side,.09,e.a+(ahead<0)*PI+(r()<.5?PI/2:-PI/2)*(r()<.7?1:0))
             if(out.length>n)break
           }
         }])
       }
     }
     gone+=e.l
   }
 }
 for(const [,attempt] of tries.sort((a,b)=>a[0]-b[0]))attempt()
 return out
}
// How many places are taken when a place is busy, whose rhythm they follow, and
// between which hours. The first row that fits counts. Assumed, all of it.
// More than so many are never there at once: every one of them is drawn.
const MOST=400
const habits=[
 {kind:/^(busstop|taxi|shelter)/,share:.4,like:'work'},
 {act:'serve',share:1,hours:[8,19.5]},
 {kind:/^scene/,share:.6,like:'shops',fair:true,whole:true},
 {kind:/^(seating|table)/,share:.5,like:'evening',fair:true},
 {act:'sit',share:.32,like:'shops',fair:true},
 {act:'queue',share:.45,like:'shops',hours:[8,19.5]},
 {act:/./,share:.22,like:'shops',fair:true},
]
const fits=(rule,word)=>!rule||(rule.test?.(word)??rule===word)
// Whoever is there now, as those who walk are listed, with the place in `spot`.
// Seated company belongs to the weather at arrival. Resolve weather
// edits at that instant only. A gust later in the take cannot empty
// every table. This snapshot only controls the choice of place.
const arrivalKeys=['rain','weather','wind','forecast','weatherStrength','past','snow','warmer','record']
export function arrivalWeather(s){
 const tape=s.journal
 if(!tape||!arrivalKeys.some(key=>Object.hasOwn(tape.initial,key)))return s
 const start={...s}
 const use=values=>{
   for(const key of arrivalKeys)if(Object.hasOwn(values,key))start[key]=values[key]
 }
 use(tape.initial)
 for(const e of tape.events){
   if(e.time>0)break
   use(e.changes)
 }
 return start
}
export function residents(s,spots,map,rooms){
 if(!spots?.length||!s.people)return []
 // The weather of the hour, not of the moment: nobody vanishes from a table when it
 // begins to rain on the film.
 const start={...arrivalWeather(s),time:0}
 const sky=conditions(start),air=airOf(start),many=min(1.4,s.people/.7),busy=footfall(start,map),climate=climateOf(start),out=[]
 // Few sit outside where it rains or is cold.
 const mild=min(1,max(.12,(air-2)/14)),pleasant=max(.03,1-3*sky.wet)*mild
 const inside=new Map((rooms??[]).map(r=>[r.i,r])),street=[],indoors=[]
 for(const q of spots){
   const room=q.room!=null&&inside.get(q.room),h=habits.find(h=>fits(h.act,q.act)&&fits(h.kind,q.kind))
   if(q.room!=null&&(!room||room.dark))continue
   // Nobody lies down, or kneels on the floor.
   if(q.act==='sit'&&(/^bed/.test(q.kind)||q.y-(q.floor??room?.y??0)<.3))continue
   const hour=s.hour??12
   if(!room&&h.hours&&(hour<h.hours[0]||hour>=h.hours[1]))continue
   const protectedSeat=q.canopy?coverAt(q.canopy,sky,q.x,q.y+.84,q.z):0
   const comfort=pleasant+.92*protectedSeat*(mild-pleasant)
   const share=h.share*(q.act==='serve'?1:min(1.2,h.like==='shops'?busy:.5*busy+.7*pulse(h.like,start)))*(h.fair&&!room&&!q.is?.match(/shelter/)?comfort:1)
   const list=room?indoors:street
   list.push({q,h,room,share:min(1,share)})
 }
 // The street belongs to the map. Reserve a tenth of the drawing
 // budget for interiors, then give them the unused part as well.
 // Opening a door must never empty a table across the street.
 const demand=list=>max(1,list.reduce((n,o)=>n+o.share,0))
 const outside=min(1,.9*MOST/demand(street))
 for(const list of [street,indoors]){
   const density=list===street?outside:min(1,(MOST-out.length)/demand(list))
   for(const o of list){
     if(out.length>=MOST)break
     // Normalise at the usual crowd size. Turning up the crowd must
     // never lower the chance of finding somebody at an existing seat.
     const {q,h,room}=o,share=min(1,density*o.share*(q.act==='serve'?1:many)),r=rng(q.key)
     // Who sits at a table has company: tables fill up before the next one does.
     const lot=q.group==null?r():rng(q.group)(),own=r(),joint=min(1,q.group==null?1:h.whole?share:1.4*share)
     if(q.group!=null&&lot>=joint||own>=share/joint)continue
     const seed=r(),c=cos(q.yaw),d=sin(q.yaw),base=q.floor??room.y,act=pastime(actOf(q),seed,climate)
     // Two things may have their places side by side. Then the first one has it.
     if(out.some(a=>abs(a.x-q.x)<.52&&abs(a.z-q.z)<.52&&abs(a.spot.floor-base)<1.5&&(a.x-q.x)**2+(a.z-q.z)**2<.27))continue
     out.push({seed,car:false,x:q.x,z:q.z,angle:q.yaw,speed:0,vx:0,vz:0,w:.27,l:.27,radius:.27,c,d,person:true,ground:()=>base,
       spot:{...q,floor:base,room:!!room,...room&&{enclosure:room.i}},climate:room?climate.replace(/^\w+/,w=>w==='hot'||w==='warm'?'warm':'mild'):climate,act,
       role:[q.act==='serve'?/bar|glasses|bottles|pastry|deli|gelato|sushi|ramen|food/.test(q.kind)?'waiter':'seller':'',room?'bare':q.act==='sit'||q.act==='play'?'free':'',q.act==='sit'?'sits':'',gestures[act]?.holds??''].join(' ')})
   }
 }
 seatTogether(out,rooms)
 return out
}
const actOf=({act,kind,deck})=>deck?'boarding':act==='sit'&&/^(seating|table)/.test(kind)?'table':act
