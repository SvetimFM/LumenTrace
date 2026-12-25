// Faces against faces that were measured, and against what eyes do. Everything is
// measured on the solids that are drawn at the nearest level, not on the words they
// come from.
import assert from 'node:assert/strict'
import {personOf,setPerson,pose,newPose,bones} from '../dist/people.js'
import {blink,glance,towards,notice,reach,moves} from '../dist/faces.js'
import {men,women,measures} from '../dist/bodies.js'

const {abs,min,max,sqrt,hypot,floor,PI}=Math,golden=i=>(i*.6180339887+.013)%1
const buf=new Float32Array(16*400)
// The solids of somebody upright at the origin who looks along +z, with the part of
// the kit that each one is.
function drawn(kit,face={},level=4){
 const ids=[],p=newPose(),{s}=kit
 p.hips=[0,s.hip,0]
 for(const j of [0,1]){Object.assign(p.foot[j],{u:(j?1:-1)*s.hips,y:s.ankle,v:0,yaw:0});p.arm[j]={ahead:0,out:0,bend:0}}
 p.knees=0
 Object.assign(p,face)
 pose(s,p)
 const n=setPerson(buf,0,kit,level,{x:0,z:0,c:1,d:0},(i,part)=>ids[i]=part-1)
 return Array.from({length:n},(_,i)=>({q:[...buf.slice(16*i,16*i+16)],id:ids[i],bone:bones[kit.bone[ids[i]]],move:kit.move[ids[i]]}))
}
const median=l=>[...l].sort((a,b)=>a-b)[floor(l.length/2)]
const people=Array.from({length:96},(_,i)=>personOf(golden(i),'mild','bare'))
const adults=people.filter(k=>k.b.age>=18)
const of=(l,m)=>l.filter(p=>p.move===m)
const tone=(l,c)=>l.filter(p=>p.bone==='head'&&p.q[9]===c[0]&&p.q[10]===c[1])

// 1. As far apart as eyes were measured: ANSUR II (2012), interpupillary breadth, the
// median of 4,082 men 64 mm and of 1,986 women 62 mm; nobody of them had less than
// 50 or more than 79.
{
 const apart=[[],[]]
 for(const kit of adults){
   const eyes=of(drawn(kit),moves.pupil)
   assert.equal(eyes.length,2,'everybody has two pupils from near')
   const d=abs(eyes[0].q[0]-eyes[1].q[0])*1000
   assert(d>50&&d<79,`eyes ${d.toFixed(1)} mm apart`)
   assert(abs(d-kit.b.eyes*1000)<1.5,`eyes ${d.toFixed(1)} mm apart, measured ${(kit.b.eyes*1000).toFixed(1)}`)
   apart[kit.b.sex].push(d)
 }
 const i=measures.indexOf('eyes')
 assert(abs(men.median[i]-64)<.5&&abs(women.median[i]-62)<.5)
 assert(abs(median(apart[1])-64)<1.6,`men's eyes: median ${median(apart[1]).toFixed(1)} mm`)
 assert(abs(median(apart[0])-62)<1.6,`women's eyes: median ${median(apart[0]).toFixed(1)} mm`)
 console.log(`  eyes apart: men ${median(apart[1]).toFixed(1)} mm (measured 64), women ${median(apart[0]).toFixed(1)} mm (measured 62)`)
}

// 2. A face is as long as it was measured, from the root of the nose to under the
// chin (ANSUR II: men 122 mm, women 113 mm), and in it, from above: brows, eyes, the
// tip of the nose, the mouth, the chin. The eyes are about half-way up the head.
{
 const long=[[],[]]
 for(const kit of adults){
   const l=drawn(kit),head=l.filter(p=>p.bone==='head'),look=kit.look
   const y=p=>p.q[1],low=p=>p.q[1]-p.q[5]
   const pupil=of(l,moves.pupil)[0],brow=of(l,moves.brow)[0],lip=of(l,moves.lip2)[0]
   const skin=tone(l,[look.skin,297]),chin=min(...skin.map(low)),crown=max(...skin.map(p=>p.q[1]+p.q[5]))
   // The tip of the nose is the skin that is furthest ahead.
   const tip=skin.reduce((a,p)=>p.q[2]+p.q[6]>a.q[2]+a.q[6]&&p.q[3]===9?p:a)
   assert(y(brow)>y(pupil)&&y(pupil)>y(tip)&&y(tip)>y(lip)&&y(lip)>chin,'brows, eyes, nose, mouth and chin in this order')
   const share=(y(pupil)-chin)/(crown-chin)
   assert(share>.4&&share<.58,`eyes at ${share.toFixed(2)} of the head`)
   // The root of the nose lies 7 mm above the pupils (faces.js).
   long[kit.b.sex].push((y(pupil)+.007*kit.b.face/.118-chin)*1000)
   assert(head.length<=80,`a head of ${head.length} solids`)
 }
 assert(abs(median(long[1])-122)<5,`men's faces: median ${median(long[1]).toFixed(0)} mm`)
 assert(abs(median(long[0])-113)<5,`women's faces: median ${median(long[0]).toFixed(0)} mm`)
 console.log(`  faces long: men ${median(long[1]).toFixed(0)} mm (measured 122), women ${median(long[0]).toFixed(0)} mm (measured 113)`)
}

// 3. Open eyes show the pupil, shut ones do not, and a look to the side moves iris
// and pupil that way without leaving the eye.
{
 // How far ahead the surface of a ball is at a place.
 const front=(b,u,y)=>{const k=1-((u-b.q[0])/b.q[4])**2-((y-b.q[1])/b.q[5])**2;return k>0?b.q[2]+b.q[6]*sqrt(k):-Infinity}
 for(const kit of adults.slice(0,24)){
   for(const [shut,seen] of [[0,true],[1,false]]){
     const l=drawn(kit,{shut}),lids=of(l,moves.lid),pupils=of(l,moves.pupil)
     assert.equal(lids.length,2,'a lid over each eye')
     // Whatever of the head is skin or lash: the lids above and below, the cheeks, the nose.
     const skin=l.filter(b=>b.bone==='head'&&b.q[3]===9&&(b.q[10]===297||b.move===moves.lash))
     const white=l.filter(b=>b.bone==='head'&&b.q[9]===kit.look.white&&b.q[3]===9)
     for(const p of pupils){
       const over=max(...lids.map(b=>front(b,p.q[0],p.q[1])))
       assert.equal(p.q[2]+p.q[6]>over,seen,shut?'a shut eye hides its pupil':'an open eye shows its pupil')
       if(shut)continue
       // Nothing lies before an open eye: not the lower lid either, and beside the
       // iris one sees the white, on both sides.
       assert(p.q[2]+p.q[6]>max(...skin.map(b=>front(b,p.q[0],p.q[1]))),'skin before the pupil of an open eye')
       const ball=white.reduce((a,b)=>abs(b.q[0]-p.q[0])<abs(a.q[0]-p.q[0])?b:a)
       // Towards the nose the face comes ahead, so less of the white shows there.
       for(const side of [-.45,.6]){
         const u=ball.q[0]+side*ball.q[4]*Math.sign(ball.q[0])
         assert(front(ball,u,ball.q[1])>max(...skin.map(b=>front(b,u,ball.q[1]))),`no white of the eye ${side<0?'towards the nose':'towards the temple'}`)
       }
     }
   }
   const ahead=of(drawn(kit),moves.pupil),aside=of(drawn(kit,{gaze:[.4,.1]}),moves.pupil),white=drawn(kit).filter(p=>p.bone==='head'&&p.q[9]===kit.look.white&&p.q[3]===9)
   for(const j of [0,1]){
     assert(aside[j].q[0]-ahead[j].q[0]>.003&&aside[j].q[1]>ahead[j].q[1],'the pupil goes where the eyes look')
     const ball=white.reduce((a,b)=>abs(b.q[0]-ahead[j].q[0])<abs(a.q[0]-ahead[j].q[0])?b:a)
     // On the ball, give or take a millimetre, and not round its side.
     const off=hypot((aside[j].q[0]-ball.q[0])/ball.q[4],(aside[j].q[1]-ball.q[1])/ball.q[5],(aside[j].q[2]-ball.q[2])/ball.q[6])
     assert(off>.9&&off<1.15&&abs(aside[j].q[0]-ball.q[0])<.6*ball.q[4],`the pupil stays on its eye (${off.toFixed(2)})`)
   }
   // Brows go up and the lower lip goes down.
   const calm=drawn(kit),moved=drawn(kit,{brow:1,open:1})
   assert(abs(of(moved,moves.brow)[0].q[1]-of(calm,moves.brow)[0].q[1]-reach.brow)<1e-6)
   assert(abs(of(calm,moves.lip2)[0].q[1]-of(moved,moves.lip2)[0].q[1]-reach.lip)<1e-6)
 }
}

// 4. People blink 17 times a minute at rest (Bentivoglio et al. 1997: 17 a minute at
// rest, 26 in conversation, 4.5 while reading), for less than half a second, and
// their eyes are open nearly all of the time.
{
 let all=0,shutFor=0,steps=0
 for(let i=0;i<40;i++){
   const seed=golden(i)
   let n=0,was=0,since=0
   for(let t=0;t<600;t+=1/30){
     const b=blink(seed,t)
     assert(b>=0&&b<=1)
     if(b>0&&!was)n++
     since=b>0?since+1/30:0
     assert(since<.45,'a blink is over in less than half a second')
     if(b>.5)shutFor++
     steps++;was=b
   }
   assert(n/10>12&&n/10<22,`${n/10} blinks a minute`)
   all+=n/10
 }
 all*=60/40
 assert(abs(all/60-17)<1.5,`${(all/60).toFixed(1)} blinks a minute on average`)
 assert(shutFor/steps<.06)
 console.log(`  ${(all/60).toFixed(1)} blinks a minute (measured at rest: 17), eyes shut ${(100*shutFor/steps).toFixed(1)} % of the time`)
}

// 5. Eyes look about, never further aside than eyes do before the head turns (about
// 30 degrees), and at something new every second or two.
{
 const g=[0,0],to=[0,0]
 for(let i=0;i<40;i++){
   const seed=golden(i)
   let changes=0,last=NaN
   for(let t=0;t<120;t+=1/30){
     glance(seed,t,g)
     assert(abs(g[0])<=.31&&g[1]<=0&&g[1]>=-.13)
     if(g[0]!==last)changes++
     last=g[0]
   }
   assert(changes>120/2.1&&changes<120/1,`${changes} glances in two minutes`)
 }
 for(const [u,y,v,yaw] of [[1,0,1,0],[-3,1,.2,0],[0,-2,1,.3],[.2,.1,-1,.8]]){
   towards(u,y,v,yaw,to)
   assert(abs(to[0])<=.5&&abs(to[1])<=.35)
 }
 towards(1,0,1,PI/4,to)
 assert(abs(to[0])<1e-9,'a head that is turned to somebody looks straight at them')
}

// 6. Whoever comes near is looked at, and then left alone: nobody stares, and nobody
// looks at somebody far away.
{
 for(let i=0;i<30;i++){
   const seed=golden(i)
   let at=0,run=0,longest=0,times=0,was=0
   for(let t=0;t<300;t+=1/30){
     const w=notice(seed,t,2)
     assert(w>=0&&w<=1)
     assert.equal(notice(seed,t,7),0)
     if(w>.5){at++;run+=1/30;longest=max(longest,run)}else run=0
     if(w>0&&!was)times++
     was=w
   }
   assert(times>=20,'whoever stands near is looked at now and then')
   assert(longest<3,`looked at for ${longest.toFixed(1)} s on end`)
   assert(at/9000<.45,`looked at ${(100*at/9000).toFixed(0)} % of the time`)
 }
}

// 7. The same number is always the same face, and no two people have the same one.
{
 const seen=new Set()
 for(const kit of people.slice(0,60)){
   const l=drawn(kit).filter(p=>p.bone==='head'&&(p.move||p.q[10]===297)),key=l.map(p=>p.q.slice(0,7).map(v=>v.toFixed(5)).join()).join()
   assert(!seen.has(key),'two people with one face')
   seen.add(key)
   const again=drawn(kit).filter(p=>p.bone==='head'&&(p.move||p.q[10]===297))
   assert.equal(again.map(p=>p.q.slice(0,7).map(v=>v.toFixed(5)).join()).join(),key)
 }
}

// 8. A face costs where it is seen: from afar a head is what it was, and only the
// two nearest levels have eyes, lids and strands.
{
 let near=0,far=0,strands=0,toned=0
 for(const kit of people){
   const count=l=>drawn(kit,{},l).filter(p=>p.bone==='head')
   const [c0,c1,c2,c3,c4]=[0,1,2,3,4].map(l=>count(l))
   assert(c0.length<=3&&c1.length<=5&&c2.length<=22,`heads of ${c0.length}, ${c1.length} and ${c2.length} solids from afar`)
   assert(![...c0,...c1,...c2].some(p=>p.move),'nothing moves in a face that is far away')
   assert(c3.length<=44&&c4.length<=80,`heads of ${c3.length} and ${c4.length} solids from near`)
   near+=c4.length;far+=c2.length
   const {hair}=kit.look,tones=new Set(c4.filter(p=>p.q[10]===298&&[hair.colour,hair.colour2,hair.colour3].includes(p.q[9])).map(p=>p.q[9]))
   if(tones.size>1)toned++
   // No strand hangs into the eyes.
   const pupil=of(drawn(kit),moves.pupil)[0]
   // A strand is an arm along its v: its lower end is half a length down its tilt.
   const middle=c4.reduce((s,p)=>s+p.q[2],0)/c4.length,front=Math.sign(pupil.q[2]-middle)
   for(const p of c4)if(p.q[10]===298&&p.q[3]===24&&!p.move&&[hair.colour2,hair.colour3].includes(p.q[9])){
     const k=Math.sign(p.q[14])*p.q[5],low=[p.q[0]+k*p.q[15]*p.q[8],p.q[1]-k*p.q[14]-p.q[4],p.q[2]+k*p.q[15]*p.q[7]]
     if((low[2]-pupil.q[2])*front<-.02||abs(low[0])>.05)continue
     strands++;assert(low[1]>pupil.q[1]+.012,`a strand of ${hair.name} in the eyes: ${low.map(x=>x.toFixed(3))} by a pupil at ${[...pupil.q.slice(0,3)].map(x=>x.toFixed(3))}, front ${front}`)
   }
 }
 assert(toned>people.length*.4,`hair of more than one tone on ${toned} of ${people.length}`)
 console.log(`  a head: ${(far/people.length).toFixed(1)} solids at level 2, ${(near/people.length).toFixed(1)} at level 4; ${toned} of ${people.length} with strands`)
}
console.log('faces: ok')
