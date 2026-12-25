// Inside and outside are one place. What a ray from the street meets behind a
// window is what somebody in the room meets there, and what one sees from the
// room through the glass is the street outside. CITY takes one city, ALL every
// room in it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {street,detailView} from '../dist/streets.js'
import {resolveDistrict} from '../dist/stream.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {outOf,within,isOpen} from '../dist/premises.js'
import {roomsOf,cityAround as cityOf} from './rooms-fixture.mjs'
const {hypot,atan2,abs}=Math
const EYE=1.62,WIDE=24,HIGH=16
// Rooms farther off than this may still be painted behind their glass.
const NEAR=24
const core=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin')
const look=(key,at,to)=>{
 const s=Object.assign(street(key,key,'2026-06-14',14),{people:0,traffic:0,wildlife:0,target:at,lens:24}),d=to.map((v,i)=>v-at[i])
 s.yaw=atan2(d[0],d[2]);s.pitch=-atan2(d[1],hypot(d[0],d[2]))
 return s
}
const aim=(s,city)=>{const {params,geometry,dynamic}=sceneFrame(s,{city,aspect:WIDE/HIGH,instant:true});core.upload(geometry,dynamic,atlas);core.set(params)}
const pick=(i,j)=>{const h=core.pick(i,j,WIDE,HIGH);return h[0]===-4?{point:[h[2],h[3],h[4]],type:h[5],instance:h.instance,far:h[1]}:null}
let rooms=0,within_=0,outside=0,hidden=0,far=0,late=0
const wrong=[]
for(const key of ['tokyo','paris','nyc','london','venice','seattle']){
 if(process.env.CITY&&process.env.CITY!==key)continue
 const list=roomsOf(key).list.filter(r=>r.bays.some(p=>!p.door)&&r.q.open>4&&hypot(r.q.X,r.q.Z)<200&&isOpen(r.q,14,0))
 // A still or a link from within a room that nobody has seen before: the first
 // city says where the room is, and the picture is of the one around it.
 {
   const r=list.at(-1),[x,z]=outOf(r.q,r.door.u,1.1),s=look(key,[x,(r.y??0)+EYE,z],[x+1,EYE,z]),before=detailView(s).key
   const city=await resolveDistrict(s,null,new AbortController().signal)
   assert.equal(city.view.key,detailView(s).key,`${key} ${r.q.name}: a still from inside shows another city than a walk to the same place`)
   assert(city.rooms.find(p=>p.i===r.q.i)?.open,`${key} ${r.q.name}: a still from inside shows a painted room`)
   if(before!==city.view.key)late++
 }
 for(const r of process.env.ALL?list:list.slice(0,4)){
   const {q,door}=r,pane=r.bays.find(p=>!p.door),world=(u,y,v)=>{const [x,z]=outOf(q,u,v);return [x,(r.y??0)+y,z]}
   const out=look(key,world(pane.u+.6,EYE,-2.4),world(pane.u,1.2,1.5)),inside=look(key,world(door.u,EYE,1.1),world(pane.u,1.2,r.d)),a=cityOf(out),b=cityOf(inside)
   assert(a.rooms.find(p=>p.i===q.i)?.open&&b.rooms.find(p=>p.i===q.i)?.open,`${key} ${q.name}: painted from one side`)
   rooms++
   const through=look(key,world(pane.u,EYE,1.6),world(pane.u+.4,1.5,-6))
   for(const [first,one,at,two,street] of [[out,a,inside.target,b,false],[through,b,world(pane.u,EYE,-.8),a,true]]){
     aim(first,one)
     const seen=[]
     for(let j=0;j<HIGH;j+=2)for(let i=0;i<WIDE;i+=2){
       const h=pick(i,j)
       if(!h)continue
       const [u,v]=within(q,h.point[0],h.point[2])
       // The leaves of a door move with whoever comes near.
       if(abs(u-door.u)<door.half+.4&&abs(v)<1.4)continue
       if(street?v<-1.5&&hypot(u,v)<60:v>.1&&v<r.d-.02)seen.push(h)
     }
     for(const h of seen){
       const s=look(key,at,h.point);aim(s,two)
       const again=pick(WIDE/2,HIGH/2),d=hypot(...h.point.map((v,k)=>v-at[k])),off=hypot(h.point[0]-q.X,h.point[2]-q.Z)
       if(again&&again.far<d-.05){hidden++;continue}
       // Two pieces of a road may lie side by side in one plane, and a point on
       // the edge of a thing is found in the picture next to it.
       const same=q=>q&&abs(q.far-d)<.05+.004*d&&q.type===h.type&&(q.instance===h.instance||h.type===3)
       if(same(again)||[-1,0,1].some(j=>[-1,0,1].some(i=>same(pick(WIDE/2+i,HIGH/2+j)))))street?outside++:within_++
       else if(off>NEAR)far++
       else wrong.push(`${key} ${q.name}: type ${h.type} at ${h.point.map(v=>v.toFixed(2))} is ${again?`type ${again.type} and ${(again.far-d).toFixed(2)} m farther`:'gone'} from the other side`)
     }
   }
 }
}
assert.deepEqual(wrong.slice(0,6),[],wrong.length+' points differ between inside and outside')
assert(within_>rooms*25&&outside>rooms*15,`too few points compared: ${within_} in ${rooms} rooms, ${outside} in the street`)
assert(far<outside*.02,far+' far points differ')
assert(late>=(process.env.CITY?0:4),'every room was known before')
console.log(`room views: ${rooms} rooms, ${within_} points seen from the street and from within, ${outside} points of the street seen through the glass and in front of it, ${hidden} hidden from the other side, ${far} painted fronts far off; ${late} stills from inside found their room`)
