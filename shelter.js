// Where somebody is who has no sky above: in a house, in a shop, or below the ground. Its lamps
// burn there whatever the town does with its own.
import {within} from './premises.js?v=1f299a82ae99'
import {storeyAt} from './storeys.js?v=1f299a82ae99'
import {toStation,HALL,DEEP} from './platforms.js?v=1f299a82ae99'
const {abs,hypot,max,min}=Math
const EYE=1.6
// The house in which somebody is: the record of its hall, the storey, and the side of
// the stairs. null out of doors.
export function houseAt(rooms,[x,y,z]){
 for(const r of rooms??[])if(r.up){
   const [u,v]=within(r,x,z),{A,B,D,floors,n}=r.up
   if(u<A-.2||u>B+.2||v<-.1||v>D+.3||y<floors[0]+.5||y>floors.at(-1)+3.2)continue
   const j=storeyAt(r.up,y-EYE)
   if(!j&&(u<r.a-.1||u>r.b+.1||v>r.d+.1))continue
   return {r,j,roof:j>=n,side:u<r.a?-1:u>r.b?1:0}
 }
 return null
}
// The house, or the shop on the street that has no stairs, or null.
export function roomAt(rooms,[x,y,z]){
 return houseAt(rooms,[x,y,z])?.r??rooms?.find(r=>{
   if(!r.door||!r.open||y<r.y-.3||y>r.y+r.top)return false
   const [u,v]=within(r,x,z)
   return u>=r.a&&u<=r.b&&v>=0&&v<=r.d
 })??null
}
// Where in which station somebody is: 'hall' or 'platform', or null above the ground.
export function depthAt(downs,[x,y,z]){
 if(y>-1.4)return null
 for(const s of downs){
   const [u,v]=toStation(s,x,z)
   if(y<-HALL-.3){if(abs(u)<s.W+1&&v>-4&&v<s.end+1)return {s,at:'platform',side:u<0?-1:1}}
   else if(hypot(u,v)<60)return {s,at:'hall'}
 }
 return null
}
// How far down the stairs of a station somebody is: 0 in the street, 1 where they end.
export function descent(downs,[x,y,z]){
 if(depthAt(downs,[x,y,z]))return 1
 for(const s of downs)for(const m of s.mouths){
   const [u,v]=toStation(m,x,z)
   if(abs(u)<2.5&&abs(v)<m.long/2+.5)return max(0,min(1,((m.y??0)+EYE-y)/3))
 }
 return 0
}
// The lamps of the town as they are for whoever is here (scene.neon): never less than all of
// them under a roof, also while they are out for the stars.
export function lampsFor(s,city){
 const out=s.neon??1
 if(out>=1||!city||!s.target)return out
 const house=houseAt(city.rooms,s.target)
 const under=house?+!house.roof:roomAt(city.rooms,s.target)?1:descent(city.downs??[],s.target)
 return out+(1-out)*under
}
