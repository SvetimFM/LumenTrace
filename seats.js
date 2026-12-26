// What one can get into, where one sits in it, and where one stands afterwards.
// Nothing here draws or listens: riding.js asks, and the same answers hold for a test.
import {vehicles,templateOf} from './vehicles.js?v=0e2865b371bb'
import {boxFree,dryAt} from './traffic.js?v=0e2865b371bb'
const {cos,sin,hypot,PI}=Math
// What stands on its tile: the words that its row has already.
export const nameOf=row=>row.label
// The tile that it belongs to.
// Kinds that are drawn like another one share its tile.
const like={'own-car':'car','classic-car':'car','three-wheeler':'taxi',train:'tram',tractor:'truck',crawler:'truck',crane:'truck',forklift:'truck',cart:'foot'}
export const tileOf=row=>row.name==='horse-bus'?'bus':row.plan==='hitch'?'carriage':/^cab|cab$|cab-|taxi/.test(row.name)?'taxi':row.name==='gondola'||row.name==='sandolo'?'gondola':/bicycle|roadster/.test(row.name)?'bicycle':row.plan==='cycle'?'scooter':like[row.plan]??row.plan
// Beyond this a door may open on nothing.
const EDGE=295
const order=['carriage','taxi','tram','gondola','bus','boat','bicycle','car','scooter','truck']
// The place beside the driver counts as well, where a cabin has one that nobody drew.
export function seatAt(t,k){
 if(t.crew[k])return t.crew[k]
 const [d]=t.crew
 return k===t.crew.length&&d?.act==='drive'&&/car|truck/.test(t.row.plan)&&t.crew.length===1&&Math.abs(d.u)>.25?{...d,act:'sit',maybe:false,u:-d.u}:null
}
// How one looks out of it: in the open the handlebar and the hands belong to the picture.
export const viewOf=row=>row.plan==='cycle'?{lens:16,pitch:.3}:row.plan==='hitch'?{lens:22,pitch:.06}:{lens:24,pitch:.03}
// The lens opens a little with the speed, and the street goes by faster: 14 % at 120 km/h,
// nothing at the pace of a town's side street. Not for whoever wants less motion.
export const opens=(speed,calm)=>calm?1:1-.14*Math.min(1,Math.max(0,Math.abs(speed)-5)/28)
// Where a passenger may sit, the best view first: upstairs, at the front, looking ahead.
// taken: the places of whoever is in there already. On two wheels one is the rider.
export function seatsOf(t,taken=[]){
 const list=[]
 for(let k=0;k<=t.crew.length;k++){
   const c=seatAt(t,k)
   if(!c||taken.includes(k)||k===0&&t.row.plan!=='cycle')continue
   list.push({k,rank:c.v+(c.y>2?20:0)-(c.act==='ride'?6:0)-(Math.abs(c.turn)>1?8:0)})
 }
 return list.sort((a,b)=>b.rank-a.rank).map(q=>q.k)
}
// How far a vehicle still goes before it leaves the map.
export const wayLeft=a=>a.line?a.line.loop?Infinity:Math.max(0,a.line.d-a.travel-(a.half??0)):0
// One of each sort, the nearest that is on its way and still has some of it to go.
export function rides(population,{x,z},land){
 const best=new Map()
 for(const a of population){
   if(!a.car||!a.line||Math.max(Math.abs(a.x),Math.abs(a.z))>EDGE)continue
   const row=vehicles[a.kind]
   if(!row.crew||!seatsOf(templateOf(a.kind,land.country,land.hand)).length)continue
   const tile=tileOf(row),far=hypot(a.x-x,a.z-z),cost=far+(wayLeft(a)<160?400:0)+(a.speed<1?90:0)
   if(!(best.get(tile)?.cost<=cost))best.set(tile,{a,row,tile,far,cost})
 }
 return order.map(t=>best.get(t)).filter(Boolean)
}
// Where somebody who gets out stands: beside the door, towards the kerb if there is
// room, and never in a wall, in the water or in front of another car.
export function doorstep(a,row,city,hand,{people=[]}={}){
 const kerb=-hand,free=(x,z)=>Math.abs(x)<308&&Math.abs(z)<308&&boxFree(city,{x,z,c:1,d:0,w:.3,l:.3},null)&&dryAt(city,x,z)
   &&!people.some(o=>o.car&&o.seed!==a.seed&&o.bodies?.some(b=>{const X=x-b.x,Z=z-b.z;return Math.abs(X*b.c-Z*b.d)<b.w+.3&&Math.abs(X*b.d+Z*b.c)<b.l+.3}))
 const at=(u,v)=>[a.x+u*cos(a.angle)+v*sin(a.angle),a.z-u*sin(a.angle)+v*cos(a.angle)]
 for(let far=row.wide/2+.7;far<40;far+=.8)for(const v of [0,row.long*.25,-row.long*.25,row.long*.5+1,-row.long*.5-1])for(const m of [kerb,-kerb]){
   const [x,z]=at(m*far,v)
   if(free(x,z))return {x,z,angle:a.angle}
 }
 return {x:a.x,z:a.z,angle:a.angle}
}
// The same direction, less than half a turn away from another one.
export const near=(angle,to)=>angle+2*PI*Math.round((to-angle)/(2*PI))
