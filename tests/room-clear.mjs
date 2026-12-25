// Only its own things stand in a room. The city around it was built when nobody
// could look behind the walls: a row of forty bicycles ran on through a house,
// tracks lay across a station hall, the crown of a tree and the box that stands
// for the house next door reached inside. What the map has in a house and the
// furniture leaves a place for, such as a pier or a lift, may stay. CITY takes
// one city, ALL every room in it.
import assert from 'node:assert/strict'
import {street} from '../dist/streets.js'
import {treesOf} from '../dist/flora.js'
import {extents} from '../dist/solids.js'
import {outOf,within} from '../dist/premises.js'
import {thingsOf} from '../dist/chambers.js'
import {roomsOf,cityAround} from './rooms-fixture.mjs'
const {hypot,max,min,abs,ceil}=Math
// A point in a room of each kind of guest that there has been.
const known={
 tokyo:[[83.8,-83],[-262.9,-209.1]],             // tracks and a pier, stands for bicycles
 paris:[[254.3,-231.6],[-85.9,183.6]],           // bicycles for hire
 nyc:[[111,162.9],[351.2,-124.3],[-239.8,199.4]],// a way down to the trains, a crown, bicycles
 london:[[195.5,-345.5],[422,210.2]],            // a tree, a deck with its piers
 venice:[[120.4,-24.2],[305.3,-328],[-187.7,-340.4]],// from there a house is a box, the back of a church, a kiosk
 seattle:[[-268.7,88.7],[-46.7,-50.6],[-35.3,-132.6],[281.3,241.4]]}// a crown, tables outside, a lift, steps
// Points in a solid, in the world: every hand's breadth, at most 25 each way. A
// wall or a deck is larger than that. Of those the points in the room count.
function* pointsIn(q,r){
 if(q[3]===21){for(let i=1;i<8;i++)for(let j=1;j<8-i;j++){const a=i/8,b=j/8,c=1-a-b;yield [q[0]*a+q[4]*b+q[8]*c,q[1]*a+q[5]*b+q[12]*c,q[2]*a+q[6]*b+q[13]*c]};return}
 const half=extents(q),[nx,ny,nz]=half.map(v=>max(1,min(12,ceil(v/.12))))
 if(max(half[0],half[2])>1.5&&q[3]!==9){
   for(let u=r.a+.14;u<r.b;u+=.2)for(let v=.31;v<r.d;v+=.2){
     const [X,Z]=outOf(r.q,min(u,r.b-.14),min(v,r.d-.14)),x=X-q[0],z=Z-q[2]
     if(abs(x*q[7]-z*q[8])<half[0]&&abs(x*q[8]+z*q[7])<half[2])for(const y of [-1,-.5,0,.5,1])yield [X,q[1]+half[1]*y,Z]
   }
   return
 }
 for(let i=-nx;i<=nx;i++)for(let j=-ny;j<=ny;j++)for(let k=-nz;k<=nz;k++){
   if(q[3]===9&&(i/nx)**2+(j/ny)**2+(k/nz)**2>1)continue
   const u=half[0]*i/nx,v=half[2]*k/nz
   yield [q[0]+q[7]*u+q[8]*v,q[1]+half[1]*j/ny,q[2]-q[8]*u+q[7]*v]
 }
}
let rooms=0,solids=0,left=0
const wrong=[]
for(const key of ['tokyo','paris','nyc','london','venice','seattle']){
 if(process.env.CITY&&process.env.CITY!==key)continue
 // Nobody walks farther than 310 m from the middle.
 const all=roomsOf(key),{g,seed,country}=all,list=all.list.filter(r=>max(abs(r.q.X),abs(r.q.Z))<330),done=new Set(),holds=(r,x,z,m)=>{const [u,v]=within(r.q,x,z);return u>r.a+m&&u<r.b-m&&v>.17+m&&v<r.d-m}
 // No tree at all, whatever the view.
 for(const [x,z] of treesOf.kept(g,seed))for(const r of list)assert(!holds(r,x,z,-.2),`${key} ${r.q.name} ${r.q.interior}: a tree stands at ${x} ${z}`)
 const near=(x,z)=>list.reduce((p,r)=>{const at=outOf(r.q,(r.a+r.b)/2,r.d/2),d=hypot(at[0]-x,at[1]-z);return d<p.d?{r,d}:p},{d:Infinity}).r
 for(const first of process.env.ALL?list:[...known[key].map(p=>near(...p)),...list.slice(0,3)]){
   if(done.has(first.q.i))continue
   const [x,z]=outOf(first.q,(first.a+first.b)/2,first.d/2),s=Object.assign(street(key,key,'2026-06-14',14),{people:0,traffic:0,target:[x,(first.y??0)+1.62,z]})
   const {static:A,instances,rooms:built}=cityAround(s),open=new Set(built.filter(p=>p.open).map(p=>p.i))
   done.add(first.q.i)
   for(const r of list)if(open.has(r.q.i)&&(r===first||!done.has(r.q.i))){
     done.add(r.q.i);rooms++
     const y=r.y??0,own=new Set([r.q.seed>>>0,...thingsOf(r,country).items.map(o=>o.address>>>0)]),reach=hypot(max(-r.a,r.b),r.d)+1
     for(let i=0,o=A[1];i<instances.length;i++,o+=16){
       const type=A[o+3]
       // The ground is flat, and the front of the room is its own.
       if(type>1&&type<7||type===21&&max(A[o+1],A[o+5],A[o+12])<y+.1||own.has(instances[i]>>>0)||type!==21&&hypot(A[o]-r.q.X,A[o+2]-r.q.Z)>reach+hypot(A[o+4],A[o+6]))continue
       solids++
       for(const [X,Y,Z] of pointsIn(A.subarray(o,o+16),r)){
         if(Y<y+.12||Y>y+r.top-.1||!holds(r,X,Z,.13))continue
         const [u,v]=within(r.q,X,Z)
         // With its middle in the room, on the place that is left for it.
         const [U,V]=within(r.q,A[o],A[o+2])
         if((type===7||type===22)&&V>-.1&&r.standing.some(p=>U>p[0]-.1&&U<p[1]+.1&&V>p[2]-.1&&V<p[3]+.1))left++
         else wrong.push(`${key} ${r.q.name} ${r.q.interior}: a solid of type ${type}, ${[A[o+4],A[o+5],A[o+6]].map(v=>v.toFixed(2)).join(' x ')}, at ${u.toFixed(1)}, ${v.toFixed(1)}, ${(Y-y).toFixed(1)} m up`)
         break
       }
     }
   }
 }
}
assert.deepEqual(wrong.slice(0,5),[],wrong.length+' solids stand in rooms that are not theirs')
assert(rooms>(process.env.CITY?5:60)&&solids>rooms*20,`too little was looked at: ${solids} solids near ${rooms} rooms`)
console.log(`room clear: ${solids} solids of the city around ${rooms} rooms, none in them but ${left} of piers, posts and lifts that the furniture leaves a place for`)
