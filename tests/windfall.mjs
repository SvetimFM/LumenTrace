import assert from 'node:assert/strict'
import {leavesOf,blowLeaves,NEAR,MOST} from '../dist/windfall.js'
// A street with twelve broad-leaved crowns around the camera and one far away.
const crown=(x,z,k)=>{const q=Array(12).fill(0);q[0]=x;q[1]=6;q[2]=z;q[3]=9;q[4]=2;q[5]=2;q[6]=2;q[10]=120+[0,1,3][k%3];q[11]=k+.5;return q}
const city={instances:[...Array.from({length:12},(_,k)=>crown(6*(k%4)-9,8*(k/4|0)-8,k)),crown(300,0,0)]}
const base={type:6,key:'nowhere',target:[0,1.6,0],lat:40.7,lon:-74,hour:14,time:3,forecast:0,wind:.6,date:'2026-11-18'}
const at=change=>leavesOf({...base,...change},city)
const autumn=at({})
assert(autumn.length>5&&autumn.length<=MOST,'leaves fall in November: '+autumn.length)
assert.equal(at({date:'2026-06-20',wind:.1}).length,0,'and none on a still day in June')
assert(at({lat:-37.8,date:'2026-05-05'}).length>0,'in the south they fall in May')
assert.deepEqual(at({}),autumn,'a moment has one picture')
for(let t=0;t<40;t+=.5)for(const q of at({time:t})){
 assert([q.x,q.y,q.z,q.heading,q.tilt].every(Number.isFinite))
 assert(q.y>0&&q.y<8.1&&q.far<NEAR,'between the ground and the crown')
}
// Nothing jumps: in a sixtieth of a second a leaf moves by less than a hand, unless it begins anew.
let far=0,seen=0
for(let t=0;t<20;t+=.25){
 const a=at({time:t}),b=at({time:t+1/60})
 for(const q of a){
   const p=b.find(p=>p.k===q.k)
   if(p){seen++;if(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)>.2)far++}
 }
}
assert(seen>100&&far===0,`${far} of ${seen} leaves jump`)
let parts=0
const draw=(room,scale=1200)=>{parts=0;blowLeaves(base,city,scale,room,()=>{},()=>parts++,()=>{});return parts}
assert(draw(100)>0&&draw(3)<=3,'they keep to their room in the packet')
assert.equal(draw(100,.01),0,'and cost nothing where nobody could see them')
console.log('windfall passed: '+autumn.length+' in the air or on the ground, '+seen+' steps without a jump')
