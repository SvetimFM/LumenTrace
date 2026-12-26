// Moving pictures draw everybody who is in the frame, or whose shadow is, as a still
// does, and save work on all others: who is out of the frame or far away keeps a
// posture for some pictures. The tree over it all has every part once, inside of all
// of its boxes.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {street,attach,buildCity,moving} from '../dist/streets.js'
import {actorFrame} from '../dist/actor-frame.js'
import {trafficState} from '../dist/traffic-time.js'
import {geometrySide as side} from '../dist/spatial.js'
import {tagActor} from '../dist/actor-id.js'
import {vehicles} from '../dist/vehicles.js'
import {crowdLimit} from '../dist/budget.js'
import {extents,rolled,reachOf} from '../dist/solids.js'
import {SKIN} from '../dist/skin-words.js'
import {sunlight} from '../dist/mapdata.js'
import {formats} from '../dist/world.js'
const {abs,max,min,sin,cos,tan,hypot}=Math
// Who the parts belong to: seed, vehicle, joint, and which of those that share it.
function partsOf(packet){
 const start=packet[1],out=[],times=new Map()
 for(let k=start;k<packet.length;k+=16){
   const hit=[];tagActor(packet,hit,k)
   if(!hit.actor)continue
   const [seed,car,joint]=hit.actor,id=[seed,car].join(),its=id+','+joint+','+packet[k+3],n=times.get(its)??0
   times.set(its,n+1)
   out.push({id,name:its+','+n,sheet:car&&joint>0&&joint<500&&packet[k+3]===25,q:packet.subarray(k,k+16),k})
 }
 return out
}
function sound(packet){
 const [count,start]=packet,parts=(packet.length-start)/16,seen=new Uint8Array(parts),open=[]
 let slack=0
 for(let i=0;i<count;i++){
   const j=4+8*i,next=packet[j+3],leaf=packet[j+7]
   while(open.length&&packet[open.at(-1)+3]<=i)open.pop()
   assert(next>i&&next<=count,'a box ends behind itself')
   for(const o of open){
     assert(next<=packet[o+3],'boxes lie in one another')
     for(let c=0;c<3;c++)assert(packet[j+c]>=packet[o+c]-1e-4&&packet[j+4+c]<=packet[o+4+c]+1e-4,'whoever is in a box is within it')
   }
   if(leaf){
     assert.equal(next,i+1);assert.equal((leaf-start)%16,0)
     const p=(leaf-start)/16,q=packet.subarray(leaf,leaf+16),[w,h,l]=extents(q)
     assert(!seen[p]++,'a part is there once')
     // The skin of an animal names its three corners.
     if(q[3]===SKIN){
       for(const corner of [[0,1,2],[4,5,6],[8,12,13]])for(const [c,at] of corner.entries())assert(q[at]>=packet[j+c]-1e-4&&q[at]<=packet[j+4+c]+1e-4,'a box holds its piece of skin')
       continue
     }
     // Upright boxes of it, turned and tilted.
     const C=abs(q[7]),S=abs(q[8]),e=abs(q[14]),t=e?abs(q[15]):1,dz=l*t+h*e,need=rolled(q)?reachOf(q):[C*w+S*dz,h*t+l*e,S*w+C*dz]
     for(let c=0;c<3;c++){
       const low=q[c]-need[c]-packet[j+c],high=packet[j+4+c]-q[c]-need[c]
       assert(low>-1e-4&&high>-1e-4,'a box holds its part');slack=max(slack,low,high)
     }
   }else open.push(j)
 }
 assert(seen.every(v=>v===1),'every part is in the tree')
 return slack
}
const [,W,H]=formats[0],high=s=>1/tan(s.alt)
// Compares a moving picture with a still of the same moment.
let films=0,near=0,far=0,worst=0,wide=0,turned=0,late=0,shades=0,lamps=0,figures=0,front=0
const saved=[]
function compare(key,s,film,{photo,rigid}){
 const drawn=new Map(partsOf(film).map(p=>[p.name,p])),people=new Set([...drawn.values()].map(p=>p.id)),all=partsOf(photo)
 films++;saved.push(drawn.size/all.length)
 const [x,y,z]=s.target,c=cos(s.yaw),d=sin(s.yaw),t=sin(s.pitch),k=cos(s.pitch),scale=side*s.lens/W,first=new Map()
 // Is a point on the film?
 const seen=(X,Y,Z)=>{
   X-=x;Y-=y;Z-=z
   const deep=X*d*k-Y*t+Z*c*k,u=X*c-Z*d,v=X*d*t+Y*k+Z*c*t
   return deep>.05&&abs(u/deep*s.lens)<W/2&&abs(v/deep*s.lens)<H/2
 }
 for(const p of all){
   const [X,Y,Z]=p.q
   if(!first.has(p.id))first.set(p.id,p)
   const q=drawn.get(p.name)
   const own=seen(X,Y,Z),shade=!own&&s.alt>.05&&seen(X-Y*high(s)*sin(s.az),0,Z-Y*high(s)*cos(s.az))
   if(!own&&!shade){
     if(!q)continue
     const off=hypot(p.q[0]-q.q[0],p.q[2]-q.q[2])
     // The sheets of a car are where it is and as it is turned, seen or not, and
     // nobody holds still for long.
     if(p.sheet&&rigid.has(p.id)){
       const turn=hypot(p.q[7]-q.q[7],p.q[8]-q.q[8])
       assert(off<.03&&turn<.012,`${key}: a vehicle out of the frame is ${off} m and ${turn} off: ${p.name}`);turned++
     }
     if(p.id.endsWith(',0'))late=max(late,off)
     continue
   }
   shades+=shade
   assert(q,`${key}: somebody in the frame lacks a part: ${p.name}`)
   // How far off it is, and how many points of the film a metre takes there.
   const off=max(hypot(p.q[0]-q.q[0],p.q[1]-q.q[1],p.q[2]-q.q[2]),...[4,5,6].map(i=>abs(p.q[i]-q.q[i]))),large=scale/hypot(X-x,Y-y,Z-z)
   assert.equal(q.q[9],p.q[9],`${key}: ${p.name} has the colour of another moment`)
   if(large>=11){
     assert(off<1e-4,`${key}: ${p.name} is ${off} m off, ${large.toFixed(0)} points a metre`)
     near++
   }else{worst=max(worst,off*large);far++}
 }
 // Every car has its lights on or none has, wherever it is.
 const lit=list=>new Set(list.filter(p=>p.q[3]===13&&p.q[10]===0&&rigid.has(p.id)).map(p=>p.id)),here=lit([...drawn.values()]),there=lit(all)
 for(const id of rigid)if(people.has(id)){assert.equal(here.has(id),there.has(id),`${key}: ${id} has the lights of another hour`);lamps++}
 // Whoever is left out is far away.
 for(const [id,{q}] of first)if(!people.has(id))assert(scale/hypot(q[0]-x,q[2]-z)<8.6,`${key}: ${id} is missing`)
 return {drawn,all}
}
for(const [key,hour,turn,rain,people] of [['tokyo',9,-.02,0,.7],['paris',15.5,.004,0,.4],['venice',12,.03,0,.7],['nyc',18.6,.01,.7,.4]]){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 let followed
 // The same way through the same time, as often as it is asked for. take(s, compared)
 // draws one picture of it.
 function tour(take,city){
   const s=street(key,key,'2026-06-17',hour);Object.assign(s,{rain,people})
   // So many pictures more, and which of them are looked at.
   let i=140
   const go=(n,looked=()=>true,how)=>{
     for(let k=0;k<n;k++){
       s.time=i++/60;s.yaw+=turn;s.target=s.target.map((v,c)=>c===1?v:v+.01*[sin(s.yaw),0,cos(s.yaw)][c])
       take(s,looked(k),how)
     }
   }
   go(1,undefined,'opening');go(36,()=>false);go(34,k=>k%3===0)
   // While time stands still a moment has one picture, and the camera looks about. Those
   // who come into the frame have faces and fingers a dozen of pictures later.
   take(s,true,'twice')
   const {yaw}=s,look=to=>{for(let i=12;i>=0;i--){s.yaw=to+1e-6*i;take(s,!i)}}
   for(let i=1;i<4;i++)look(yaw+1.7*i)
   look(yaw)
   // Whoever is looked for is drawn whole, in the frame or not.
   const [x,,z]=s.target
   followed??=city.bodies.filter(a=>!a.car&&!a.route?.pet&&a.id>=0&&(a.x-x)*sin(yaw)+(a.z-z)*cos(yaw)<-5).sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z))[3].seed
   s.observedSite={actor:[followed,0]}
   go(6,undefined,'followed')
   delete s.observedSite
   // Another hour and another weather: other clothes, which take a moment. Then dusk,
   // when everybody drives on with light.
   s.hour=(s.hour+5)%24;s.rain=rain?0:.6;sunlight(s)
   go(24,k=>k>20)
   if(key!=='nyc')return
   for(s.hour=19,sunlight(s);s.alt>=.25;sunlight(s))s.hour+=.02
   s.hour-=.04;sunlight(s);assert(s.alt>.25)
   const {id}=trafficState(s)
   go(24,k=>k>20)
   s.hour+=.05;sunlight(s);assert(s.alt<.25);assert.equal(trafficState(s).id,id)
   go(2)
   // Those behind the camera throw long shadows into its frame.
   for(;s.alt>.1;sunlight(s))s.hour+=.02
   s.yaw=s.az+2.3
   go(16,k=>k>12)
 }
 // The film comes first: nobody has been dressed before its first picture, and whoever
 // is drawn for a still keeps nothing from picture to picture.
 const reel=[],city=buildCity(street(key,key,'2026-06-17',hour)),still=buildCity(street(key,key,'2026-06-17',hour))
 tour((s,compared,how)=>{
   const film=actorFrame(s,city,true,undefined,s).dynamic
   wide=max(wide,sound(film))
   if(how==='twice'||how==='opening'){
     const again=()=>moving(s,city,true,side,trafficState(s),[],s)
     assert.deepEqual(again(),again(),key+': one moment, two pictures')
   }
   reel.push(compared&&film)
 },city)
 tour((s,compared,how)=>{
   const film=reel.shift()
   if(!film)return
   const photo=actorFrame(structuredClone(s),still,false).dynamic
   if(how==='opening'){
     sound(photo)
     // Those who have no clothes yet are a figure of one part.
     const count=list=>{const n=new Map();for(const p of list)n.set(p.id,(n.get(p.id)??0)+1);return n}
     const mine=count(partsOf(film)),whole=count(partsOf(photo)),left=new Set([...whole].filter(([id,n])=>n>1&&mine.get(id)===1).map(([id])=>id))
     const crowd=still.bodies.map(a=>({id:a.seed+','+ +a.car,far:hypot(a.x-s.target[0],a.z-s.target[2]),deep:(a.x-s.target[0])*sin(s.yaw)+(a.z-s.target[2])*cos(s.yaw)})).filter(a=>a.deep>.95*a.far).sort((a,b)=>a.far-b.far)
     assert(left.size>.4*whole.size,`${key}: the first picture waits for ${whole.size-left.size} of ${whole.size}`)
     // Those in front of the camera are the first to get them. So many are dressed for
     // one picture, and how far that reaches depends on who stands there: the three nearest
     // within 120 m, where somebody is still 35 points high, and nobody waits while
     // somebody a metre farther off gets clothes. The next picture has the others. That
     // is asked in the first city: whoever was dressed in one is known in the next.
     const near=crowd.filter(a=>a.far<120),clad=near.filter(a=>!left.has(a.id)),bare=near.filter(a=>left.has(a.id));front+=min(6,clad.length)
     assert(near.slice(0,3).every(a=>!left.has(a.id)),key+': somebody in front of the camera has no clothes')
     const last=clad.filter(a=>a.id.endsWith(',0')).at(-1)
     assert(films||!last||!bare.length||bare[0].far>last.far-1,`${key}: somebody ${bare[0]?.far.toFixed(0)} m away waits for clothes, and somebody at ${last?.far.toFixed(0)} m has them`)
     figures+=left.size
     return
   }
   // A still that has no part to spare would draw those far away coarser.
   const {drawn,all}=compare(key,s,film,{photo,rigid:new Set(still.bodies.filter(a=>a.car&&/^(car|truck)$/.test(vehicles[a.kind].plan)).map(a=>a.seed+',1'))})
   assert(all.length<crowdLimit-500,key+': too many people to compare: '+all.length)
   if(how==='followed'){
     const its=all.filter(p=>p.id===followed+',0')
     assert(its.length>50&&its.every(p=>drawn.has(p.name)&&hypot(...[0,1,2].map(c=>p.q[c]-drawn.get(p.name).q[c]))<1e-4),key+': whoever is followed is not as in a still')
   }
 },still)
}
assert(worst<1,`somebody far away is ${worst} points off`)
assert(late<.6,`somebody out of the frame is ${late} m behind`)
assert(near>5000&&far>5000&&turned>500&&shades>100&&lamps>200,[near,far,turned,shades,lamps].join())
const share=saved.reduce((n,v)=>n+v,0)/saved.length
assert(share<.7,'moving pictures draw '+share+' of all parts')
assert(front>12,'only '+front+' people are in front of the camera')
console.log(`crowd-pictures: ${films} pictures, in four first ones ${figures} still without clothes, but nobody of ${front} close in front, ${near} parts in the frame exact, ${far} far away at most ${worst.toFixed(2)} points off, ${turned} of vehicles out of it, ${shades} by their shadows, whoever is out of it at most ${late.toFixed(2)} m behind, ${(100*share).toFixed(0)} % of the parts, boxes at most ${wide.toFixed(2)} m too wide`)
