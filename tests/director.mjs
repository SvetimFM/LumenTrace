// A director for the camera. A film of a real place keeps the rules of the trade: nothing in
// front of the lens, the subject sharp, one side of the line, thirty degrees between two
// sizes, no jolt, and the same film again for the same place.
// CITIES=paris,tokyo and TAKES=0,1 look at others, SAY=1 prints the shots.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {project} from '../dist/moves.js'
import {direct,poseOf,shotAt,subjectAt,framesOf} from '../dist/director.js'
import {blockers} from '../dist/blockers.js'
import {pulse} from '../dist/score.js'
import {cutsOf,paceAt} from '../dist/film-sound.js'
import {attach,street,buildCity,detailView,districtView,trafficAt} from '../dist/streets.js'
const {abs,hypot,max,PI}=Math,E=process.env
const turn=a=>a-2*PI*Math.round(a/(2*PI))

const angular=60,limit={wide:2,walk:3,face:3,feet:3,crane:9}
for(const key of (E.CITIES??'venice').split(',')){
 const g=attach(key,JSON.parse(read(new URL(`../dist/locations/${key}.json`,import.meta.url)))),s=street(key,key,'2026-06-14',19),city=buildCity(s,detailView(s))
 const films=[],views=new Map()
 // The solids that stand there when the picture is made, with the trees and posts of that place.
 const around=scene=>{const {key}=detailView(scene);if(!views.has(key))views.set(key,blockers(districtView(scene).static));return views.get(key)}
 for(const take of (E.TAKES??'0,1').split(',').map(Number)){
   const film=await direct(s,city,{take});films.push(film)
   if(E.SAY)console.log(key,take,film.hero,film.shots.map(q=>q.kind+' '+(q.about??'')).join(', '))
   const say=q=>`${key}, take ${take}, ${q.kind}`
   // A detail that strangers walk through is left out, and nothing else.
   const kinds=film.shots.map(q=>q.kind)
   assert.equal(kinds[0],'wide');assert.equal(kinds.at(-1),'crane')
   for(const kind of ['walk','face'])assert(kinds.includes(kind),`${key}, take ${take}: no ${kind}`)
   assert(abs(film.shots.reduce((v,q)=>v+q.long,0)-20)<1e-9,'the length')
   for(const q of film.shots)assert(abs(q.at*24-Math.round(q.at*24))<1e-9,'a cut within a frame')
   // It is cut on the beat of its own music, to the frame, and the world keeps its pace:
   // half of it for the steps, more than twice of it while the evening comes.
   const {beats}=pulse(film),near=t=>Math.min(...beats.map(b=>abs(b-t)))
   for(const t of cutsOf(film))assert(near(t)<=.5/24+1e-9,`${key}, take ${take}: a cut ${near(t).toFixed(3)} s off the beat`)
   for(const q of film.shots){const pace=paceAt(film,q.at+q.long*.75);assert(q.day?pace>2:abs(pace-q.rate)<1e-6,`${say(q)}: pace ${pace}`)}
   // The first picture shows the whole of what it is about, and no lorry before the lens.
   const [open]=film.shots,sight=open.goal
   for(const u of [.03,.25,.5,.75,.97]){
     const p=poseOf(film,open.at+open.long*u),scene={...s,...p}
     if(sight){const v=project(p.target,p,[sight.x,sight.h,sight.z],p.lens,film.aspect);assert(v.y>.02,`${say(open)}: the head of ${sight.name} is cut off, ${v.y.toFixed(2)}`)}
     for(const a of trafficAt(scene,city))if(a.car){
       const v=project(p.target,p,[a.x,(a.row?.high??1.6)/2,a.z],p.lens,film.aspect),size=(a.row?.high??1.6)*p.lens/36*film.aspect/max(.4,v.depth)
       assert(v.depth<0||v.x<0||v.x>1||size<.45,`${say(open)}: a ${a.row?.name??'car'} fills ${size.toFixed(2)} of the height`)
     }
   }
   // Who is where, at all the moments that are checked.
   let sharp=0,asked=0
   for(let t=.0625;t<film.seconds;t+=.25){
     const q=shotAt(film,t),u=(t-q.at)/q.long,p=poseOf(film,t),scene={...s,...p},see=around(scene)
     assert([...p.target,p.yaw,p.pitch,p.lens,p.focus].every(Number.isFinite),say(q));assert(!('roll' in p))
     assert(see.room(p.target,.4)>.3,`${say(q)}: ${see.room(p.target,.4).toFixed(2)} m from a wall at ${t}`)
     for(const a of trafficAt(scene,city)){
       const dx=a.x-p.target[0],dz=a.z-p.target[2],foot=a.car?a.lift||0:a.spot?a.spot.floor??0:a.ground?.(a.x,a.z)??0
       assert(p.target[1]>foot+(a.car?a.row?.high??2:2)||hypot(dx,dz)>(a.car?.8:.6),`${say(q)}: somebody ${hypot(dx,dz).toFixed(2)} m before the lens at ${t}`)
     }
     if(q.track&&q.kind!=='crane'){
       const who=subjectAt(q,u).map((v,i)=>v+q.aim.from[i]),v=project(p.target,p,who,p.lens,film.aspect)
       assert(v.x>.12&&v.x<.88&&v.y>.08&&v.y<.92,`${say(q)}: out of the picture at ${t}`)
       assert(see.first(p.target,who,{but:.45})===Infinity,`${say(q)}: hidden at ${t}`)
       // Within what a lens of f/2 to f/4 keeps sharp around the eyes.
       asked++;sharp+=abs(v.depth-p.focus)<max(.13,.03*v.depth)
     }
   }
   assert(!asked||sharp/asked>=.95,`${key}, take ${take}: sharp in ${sharp} of ${asked}`)
   for(const q of film.shots){
     // Third differences of the way at 60 a second, without the hand, which has its own test.
     const still={...film,shots:[{...q,hand:0}]},h=1/60,at=[],look=[]
     for(let t=q.at+h/2;t<q.at+q.long;t+=h){const p=poseOf(still,t);at.push(p.target);look.push(p)}
     let most=0,quick=0
     for(let i=3;i<at.length;i++){
       most=max(most,hypot(...[0,1,2].map(k=>at[i][k]-3*at[i-1][k]+3*at[i-2][k]-at[i-3][k]))/h**3)
       quick=max(quick,abs(turn(look[i].yaw-look[i-1].yaw))/h*180/PI)
     }
     assert(most<limit[q.kind],`${say(q)}: a jerk of ${most.toFixed(1)} m/s³`)
     assert(quick<angular,`${say(q)}: turns ${quick.toFixed(0)} degrees a second`)
   }
   const walk=film.shots.find(q=>q.kind==='walk'),face=film.shots.find(q=>q.kind==='face')
   if(walk&&face){
     assert(abs(abs(walk.off)-abs(face.off))>PI/12||hypot(...walk.eye.from)/hypot(...face.eye.from)>1.35,'two shots that are too much alike')
     assert(walk.off*face.off>0,'over the line')
   }
   // The shutter of the last frame before a cut stays on its side.
   const f=framesOf(film,24),cut=film.shots[1].at*24
   assert(hypot(...f(cut-.6).target.map((v,i)=>v-f(cut-1).target[i]))<.3);assert(hypot(...f(cut-.4).target.map((v,i)=>v-f(cut).target[i]))<.3)
 }
 assert.notDeepEqual(films[0].shots,films[1]?.shots,'another take is another film')
 // Somebody who comes from another corner of the same square gets the same film.
 const again=await direct({...s,target:[s.target[0]+.4,s.target[1],s.target[2]-.3],yaw:1,time:77},city,{take:films[0].take})
 assert.deepEqual(again,films[0],'the same place, another film')
}
console.log('Films by a director keep clear of walls and faces, stay sharp and can be made again.')
