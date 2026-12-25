// Somebody drives through a town with their eyes shut: full pedal, wild turns, back and on
// again. No wall and no water is entered, and nobody is run over.
//   CITY=venice SECONDS=600 node tests/motoring.mjs   looks at one town for longer
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {overlap} from '../dist/contact.js'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {boxFree} from '../dist/traffic.js'
import {vehicles} from '../dist/vehicles.js'
import {rng} from '../dist/world.js'
import {specOf,surfaceOf,advance} from '../dist/vehicle-dynamics.js'
import {newTape,poseAt,known,HZ} from '../dist/driven.js'
import {motor,others,standsWell} from '../dist/motoring.js'
const {abs,max,sin,cos,hypot,floor}=Math,E=process.env
// The traffic knows of the car from its tape, some ticks ahead. With still hands the car gets
// to where the tape said it would, also at speed.
{
 const kind=vehicles.findIndex(v=>v?.plan==='car'&&specOf(v)),row=vehicles[kind],road=surfaceOf({})
 const m=motor(specOf(row),row,road,{x:0,z:0,angle:0,speed:14}),tape=newTape({seed:1,kind},0)
 const roll=ticks=>{for(let i=0;i<ticks*15;i++)advance(m.body,specOf(row),{pedal:0,brake:0,steer:0},road,1/HZ/15)}
 m.tell(tape,0);roll(1);m.tell(tape,1/HZ)
 const t=known({drives:[{...tape,open:true}]})/HZ,far=poseAt(tape,t).z
 roll(t*HZ-1)
 console.log(`the tape knows of ${far.toFixed(2)} m in ${t} s, the car goes ${m.body.z.toFixed(2)} m`)
 assert(abs(far-m.body.z)<.1,'others see the car somewhere else')
}
const seconds=+(E.SECONDS??25),fps=20
for(const [key,seed] of (E.CITY?[[E.CITY,+(E.SEED??1)]]:[['paris',1]])){
 attach(key,JSON.parse(read(new URL(`../dist/locations/${key}.json`,import.meta.url))))
 const s=street(key,key,'2026-06-14',17);Object.assign(s,{time:3,traffic:.6,people:.6})
 const city=buildCity(s),r=rng(seed*991)
 // The first car that is under way.
 const all=trafficAt(s,city),a=all.filter(a=>a.car&&a.speed>3&&specOf(vehicles[a.kind])&&vehicles[a.kind].plan==='car'&&max(abs(a.x),abs(a.z))<200).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0]
 assert(a,'nothing to drive in '+key)
 const row=vehicles[a.kind],m=motor(specOf(row),row,surfaceOf(s),a),tape=newTape(a,s.time);tape.open=true;s.drives=[tape]
 const start=performance.now()
 let far=0,hits=0,hurt=0,held=0,struck=0,wish={pedal:1,brake:0,steer:0},until=0,crash=0,people=all,sim=0
 m.tell(tape,s.time)
 for(let i=1;i<=seconds*fps;i++){
   s.time=3+i/fps
   if(s.time>until){until=s.time+.4+2.2*r();const back=r()<.15;wish={pedal:back?-1:r()<.85?1:0,brake:r()<.06?1:0,steer:r()<.4?0:2*r()-1}}
   const input={...wish}
   if(input.pedal<0&&m.body.ahead>.4){input.brake=1;input.pedal=0}
   const t=performance.now()
   m.step(city,input,others(people,a.seed),1/fps);m.tell(tape,s.time)
   tape.live={time:s.time,vx:m.body.ahead*sin(m.body.angle),vz:m.body.ahead*cos(m.body.angle),...m.pose()}
   sim+=performance.now()-t
   people=trafficAt(s,city)
   far+=abs(m.body.ahead)/fps;held+=m.held;struck+=m.struck>.5
   const me={x:m.body.x,z:m.body.z,c:cos(m.body.angle),d:sin(m.body.angle),w:row.wide/2-.06,l:row.long/2-.06}
   assert(standsWell(city,m.body,row),`${key}: in a wall or in the water at ${m.body.x.toFixed()}, ${m.body.z.toFixed()} after ${i/fps} s`)
   if(!boxFree(city,{...me,w:me.w-.1,l:me.l-.1},null))hits++
   for(const p of people)if(!p.car&&overlap(me,{x:p.x,z:p.z,radius:.2})){hurt++;if(E.CITY)console.log('person',s.time.toFixed(2),'v',m.body.ahead.toFixed(1),'theirs',hypot(p.vx,p.vz).toFixed(1),'at',((p.x-me.x)*me.c-(p.z-me.z)*me.d).toFixed(1),((p.x-me.x)*me.d+(p.z-me.z)*me.c).toFixed(1))}
   for(const p of people)if(p.car&&p.seed!==a.seed&&p.bodies.some(q=>overlap(me,q))){crash++;if(E.CITY)console.log('car',s.time.toFixed(2),'v',m.body.ahead.toFixed(1),'theirs',p.speed.toFixed(1))}
 }
 console.log(`${key}: ${row.name}, ${far.toFixed()} m in ${seconds} s, ${struck} knocks, held ${(100*held/seconds/fps).toFixed()} %, ${hits} pictures in a wall, ${hurt} with somebody under it, ${crash} touching a car; ${(sim/seconds/fps).toFixed(2)} ms a picture for the driving, ${((performance.now()-start)/seconds/fps).toFixed(1)} in all`)
 assert(far>seconds*.8,'it hardly moves')
 assert.equal(hits,0);assert.equal(hurt,0)
}
