// Bodies on their springs: they swing as the formula of a damped spring says, stand as
// far out of level as published figures have it, leave the wheels on the road, take
// everything along that is fixed to them, and stand the same however one got to a moment.
import assert from 'node:assert/strict'
import {vehicles,vehicleId,templateOf,setVehicle} from '../dist/vehicles.js'
import {springsOf,sway,bodyFrames,bodyOf} from '../dist/sway.js'
import {frameOf} from '../dist/solids.js'
import {population} from '../dist/traffic-time.js'
import {actors,actorPose} from '../dist/actors.js'
import {tagActor} from '../dist/actor-id.js'
import {yard} from './finish-fixture.mjs'
import {lanes,sample} from './lanes-fixture.mjs'
const {abs,hypot,sin,cos,tan,PI,exp,sqrt,max,min}=Math,g=9.81
const near=(a,b,e,text)=>assert(abs(a-b)<=e,`${text}: ${a}, not ${b}`)
const rows=vehicles.filter(Boolean),still={dive:0,diving:0,heel:0,heeling:0,speed:0,steer:0}
// 1. A pull that begins and stays: how far it swings over and when, by the formula, and
//    the same as when every millisecond is added up.
for(const r of rows){
 const k=springsOf(r)
 assert.equal(!!k,/^(car|truck|bus|tram)$/.test(r.plan),r.name)
 if(!k)continue
 const damp=k.a/k.w,hz=k.w/2/PI,rest=k.pitch*2
 assert(hz>=1&&hz<=1.5&&damp>=.25&&damp<=.4,r.name+' swings '+hz)
 let peak=0,when=0,x=0,v=0,a={...still}
 for(let i=1;i<=4000;i++){
   const t=i/1000,one=sway({},r,still,0,{speed:8,steer:0},4,t)
   assert(one.dive<=0===rest<=0||abs(one.dive)<1e-6)
   if(one.dive>peak){peak=one.dive;when=t}
   for(let j=0;j<4;j++){v+=.00025*(k.w*k.w*(rest-x)-2*k.a*v);x+=.00025*v}
   near(one.dive,x,.004*rest,r.name+': against small steps at '+t)
   // The same by eighths of a second, as the solver goes.
   if(i%125===0){a=sway({},r,a,0,{speed:.25,steer:0},.125);near(a.dive,one.dive,6e-5,r.name+': tick by tick')}
 }
 near(peak/rest-1,exp(-PI*damp/sqrt(1-damp*damp)),.002,r.name+': how far it swings over')
 near(when,PI/k.b,.002,r.name+': when')
 // 2. Degrees for a pull of one g.
 let s={...still,speed:5}
 const steer=.05,pull=25*tan(steer)/(r.base??.7*r.long)
 for(let i=0;i<80;i++)s={...sway({},r,s,5,{speed:5,steer},.125),speed:5}
 const roll=-s.heel*180/PI/(pull/g),pitch=rest*180/PI/(2/g)
 const [low,high]=r.plan==='tram'?[1,3]:r.plan==='car'&&r.high<=1.6?[3,6]:[4,8]
 assert(roll>=low&&roll<=high,`${r.name}: ${roll} degrees of roll for one g`)
 if(r.plan==='car'){
   // What springs of that swing give under a body whose weight lies at .38 of its height.
   const free=g*.38*r.high/((r.base/2)**2*k.w*k.w)*180/PI
   assert(pitch>.55*free&&pitch<1.05*free,`${r.name}: ${pitch} degrees of pitch for one g, ${free} by its springs`)
 }
}
// 3. The wheels stay where they were, and the body is as stiff as before.
const buf=new Float32Array(16*3000),calm={paint:1,paint2:1,way:.4,steer:.2,night:true,brake:true,turn:0,back:false,beacon:0}
const draw=(t,state,frame)=>{const n=setVehicle(buf,0,t,4,frame,{...calm,...state});return Array.from({length:n},(_,i)=>[...buf.subarray(16*i,16*i+16)])}
let moved=0
for(const name of ['saloon','van','box-truck','city-bus','articulated-bus','ladder-truck','bicycle'])for(const climb of [0,.08]){
 const t=templateOf(vehicleId(name),'fr',-1),frame={x:3,y:.2,z:-2,c:cos(.7),d:sin(.7)},folds=t.hinges.map(()=>.3),nods=t.hinges.map(()=>0)
 const a=draw(t,{climb,folds,nods},frame),b=draw(t,{climb,folds,nods,dive:-.03,heel:.04},frame),shown=[...t.level.keys()].filter(i=>t.level[i]<0?4<-t.level[i]:t.level[i]<=4)
 assert.equal(a.length,b.length)
 let far=0
 const fixed=[]
 a.forEach((p,i)=>{
   const q=b[i],off=hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
   if(t.axle[shown[i]]>=0&&!t.axles[t.axle[shown[i]]].move||name==='bicycle')assert.deepEqual(p,q,name+': a wheel has moved')
   else{far=max(far,off);if(!t.section[shown[i]])fixed.push([p,q])}
 })
 if(name==='bicycle')continue
 assert(far>.05,name+': nothing has moved');moved+=fixed.length
 for(let i=1;i<fixed.length;i++){
   const [p,q]=fixed[i],[o,r]=fixed[i>>1],d=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
   near(d(p,o),d(q,r),2e-5,name+': it bends')
 }
 // A body that rolls to the right has its right side down, one that dives its front.
 const {m,x,y,z}=bodyFrames(t.row,{dive:-.03,heel:.04},frame)[0]
 near(m[1],-sin(.04)*cos(.03),2e-3,name+': its right side');near(m[7],-sin(.03),1e-6,name+': its front')
 // And whatever lies along it still does.
 for(const [p,q] of fixed)if([7,25].includes(p[3])&&!p[14]&&!climb&&abs(p[7]-frame.c)<1e-6&&abs(p[8]-frame.d)<1e-6){const f=frameOf(q);for(let k=0;k<9;k++)near(f[k],m[k],1e-6,name+': a part lies askew')}
}
// 4. Every part is where its address says, also those of whoever is aboard, who move with it.
for(const name of ['saloon','city-bus','articulated-bus'])for(const [dive,heel] of [[0,0],[-.03,.05]]){
 const kind=vehicleId(name),a={x:0,z:0,angle:.4,seed:.37,car:true,speed:5,kind,travel:3,way:3,steer:0,vx:0,vz:0,land:'fr',hand:-1,dive,heel,row:vehicles[kind],folds:vehicles[kind].hinges?.map(()=>.2)}
 const s=yard({target:[2,1.4,2],lens:35,hour:15,time:3,date:'2026-05-14',lat:48}),packet=actors(s,1440,true,{left:0,country:'fr'}).build([a]),at=packet[1]
 const base=actorPose(s,a,0),up=base.basis[1]
 near(up[1],cos(dive)*cos(heel),1e-6,name+': up')
 for(let i=0;at+16*i<packet.length;i++){
   const hit=[0,0,0];tagActor(packet,hit,at+16*i)
   const joint=hit.actor[2],q=packet.subarray(at+16*i,at+16*i+16)
   if(!joint)continue
   const {origin,basis}=actorPose(s,a,joint),f=frameOf(q)
   assert(max(...origin.map((v,k)=>abs(v-q[k])),...basis.flat().map((v,k)=>abs(v-f[k])))<2e-4,name+': part '+joint)
 }
 if(dive){
   const p=actorPose(s,a,1001),r=actorPose(s,{...a,dive:0,heel:0,crew:undefined},1001)
   const o=actorPose(s,{...a,dive:0,heel:0},0),say=(q,f)=>f.basis.map(e=>e.reduce((n,v,k)=>n+v*(q.origin[k]-f.origin[k]),0)),u=say(p,base),v=say(r,o)
   assert(hypot(...u.map((n,k)=>n-v[k]))<1e-3,name+': whoever drives stays on the seat')
 }
 const b=bodyOf(a);assert.equal(b.pitch,dive);assert.equal(b.roll,heel);near(b.heave,base.origin[1]+0*up[1],.03,name+': heave')
}
// 5. In traffic: noses go down when somebody brakes and up when they pull away, whoever
//    stands stands level, and a jump to a moment gives what watching does.
const scene={key:'sway',seed:3,date:'2026-06-17',hour:14,people:0,traffic:1.5,rain:0,objects:[],time:0,target:[0,1.6,0]}
const say=list=>list.filter(a=>a.car).map(a=>[a.id,a.x,a.z,a.dive,a.diving,a.heel,a.heeling])
const F=12,one=lanes(3,{lights:true}),watched=new Map(),before=new Map()
let down=0,up=0,level=0,smooth=0,held=0
for(let i=0;i<=45*F;i++){
 scene.time=i/F
 const list=population(scene,one,sample)
 for(const a of list)if(a.car){
   const k=springsOf(a.row),b=before.get(a.id)
   if(!k){assert(!a.dive&&!a.heel);continue}
   if(b?.seed===a.seed){
     const pull=(a.speed-b.speed)*F
     if(pull<-1.5&&b.pull<-1.5&&a.dive<-.004)down++
     if(pull>1&&b.pull>1&&a.dive>.003)up++
     if(a.speed===0&&b.long>3){assert.equal(a.dive,0);assert.equal(a.heel,0);level++}
     smooth=max(smooth,abs(a.dive-b.dive)*F)
     if(abs(b.diving)>.01&&a.dive===b.dive)held++
     before.set(a.id,{seed:a.seed,speed:a.speed,dive:a.dive,diving:a.diving,pull,long:a.speed===0?b.long+1/F:0})
   }else before.set(a.id,{seed:a.seed,speed:a.speed,dive:a.dive,diving:a.diving,pull:0,long:0})
 }
 if(i%29===0)watched.set(scene.time,say(list))
}
assert(down>20&&up>20,`${down} dives, ${up} squats`);assert(smooth<.35,'a body jumps '+smooth)
assert.equal(held,0,'a body that swings stands still for a picture')
const other=lanes(3,{lights:true}),times=[...watched.keys()].sort((a,b)=>sin(a*77)-sin(b*77))
for(const t of times){scene.time=t;assert.deepEqual(say(population(scene,other,sample)),watched.get(t),'another body at '+t)}
console.log(`sway: ${rows.filter(springsOf).length} kinds swing by the formula, ${moved} parts go with their body, ${down} noses down and ${up} up in traffic, ${level} level, ${times.length} moments the same after a jump`)
