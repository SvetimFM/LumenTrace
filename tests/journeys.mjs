// Vehicles move like vehicles along the whole of their way: what is behind follows where
// they point, the front wheels point where the front goes, all wheels turn by the metres
// that are driven, and the lamps say what they do. SECONDS=, CITY=
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {actors} from '../dist/actors.js'
import {vehicles} from '../dist/vehicles.js'
import {landOf} from '../dist/fleets.js'
import {pivotOf} from '../dist/ways.js'
const {abs,atan2,cos,floor,hypot,max,min,PI,sin}=Math,wrap=a=>a-2*PI*Math.round(a/2/PI)
const only=process.env.CITY?.split(','),seconds=+(process.env.SECONDS??18)
const at=(l,p)=>[...l].sort((a,b)=>a-b)[min(l.length-1,floor(p*l.length))]
const unlit=/^(bicycle|cargo-bicycle|e-scooter)$/
// The lamps that are lit on one vehicle: how far they are ahead and to the right,
// whether they are white (0), red (1) or amber (2), and how high. As a still draws it: a
// moving picture may show a plain box until there is time to make all parts of a kind.
function lampsOf(s,city,a){
 const packet=actors(s,1440,false,city).build([a]),c=cos(a.angle),d=sin(a.angle),out=[]
 for(let i=packet[1];i+16<=packet.length;i+=16)if(packet[i+3]===13&&!(packet[i+9]>=1)){const x=packet[i]-a.x,z=packet[i+2]-a.z;out.push([x*d+z*c,x*c-z*d,packet[i+10],packet[i+1]])}
 return out
}
let driven=0,turns=0,dark=0,far=[]
const spin=[0]
for(const key of ['tokyo','seattle','nyc','paris','london','venice'].filter(k=>!only||only.includes(k))){
 attach(key,JSON.parse(read(new URL('../dist/locations/'+key+'.json',import.meta.url))))
 const s=street(key,key,'2026-06-17',14),city=buildCity(s),tracks=new Map(),rear=[],front=[],skid=[]
 s.rain=0
 for(let i=0;i<seconds*8;i++){
   s.time=10+i/8
   for(const a of trafficAt(s,city))if(a.car){
     const row=vehicles[a.kind],on=v=>[a.x+sin(a.angle)*v,a.z+cos(a.angle)*v],list=tracks.get(a.id)??[],p=list.at(-1)
     const now={t:s.time,angle:a.angle,steer:a.steer??0,way:a.way,drawn:a.drawn,speed:a.speed,rear:on(row.base?row.front-row.base:row.plan==='boat'?pivotOf(row):0),front:on(row.base?row.front:0),row,side:0},said=`${key}: ${row.name} at ${a.x.toFixed(1)}, ${a.z.toFixed(1)} after ${s.time} s`
     list.push(now);tracks.set(a.id,list)
     if(row.plan==='car'||row.plan==='truck'||row.plan==='bus'||/motorcycle|^scooter/.test(row.name))if(i%2===0){
       const amber=lampsOf(s,city,a).filter(l=>l[2]===2&&l[3]<1.5);now.side=amber.length?Math.sign(amber[0][1]):0
       assert(amber.every(l=>l[1]*now.side>0),said+' has indicators on both sides')
     }
     if(!p||s.time-p.t>.13||a.speed<1||p.speed<1)continue
     const R=now.rear.map((v,k)=>v-p.rear[k]),F=now.front.map((v,k)=>v-p.front[k]),l=hypot(...R),h=p.angle+wrap(a.angle-p.angle)/2
     if(l>5)continue
     driven+=l
     // A boat turns about a point a third of its length behind its bow: that one goes
     // where the boat points, nearly, for it has only water to hold on to. At a walking
     // pace somebody on two wheels turns within a metre: there an eighth of a second is a
     // rough step.
     if(l>.06&&row.plan!=='tram'){
       const off=abs(wrap(atan2(R[0],R[1])-h)),brisk=a.speed>2.5;if(brisk)rear.push(off);assert(off<(row.plan==='boat'?.3:.2),`${said} slides ${off.toFixed(2)} rad sideways`)
       if(row.plan==='boat')spin.push(abs(wrap(a.angle-p.angle))/(s.time-p.t))
       if(row.base){const off=abs(wrap(atan2(F[0],F[1])-h-(p.steer+now.steer)/2));if(brisk)front.push(off);assert(off<.2,`${said}: its front wheels point ${off.toFixed(2)} rad beside where they go`)}
     }
     // The wheels in front turn as far as the ground under them asks for, and so do those behind.
     if(row.base&&row.plan!=='tram')for(const [end,turned,ground] of [['front',now.way-p.way,hypot(...F)],['rear',now.drawn-p.drawn,l]]){
       const slip=abs(turned-ground);skid.push(slip/max(.1,ground));assert(slip<.05*ground+.012,`${said}: ${end} wheels turn by ${turned.toFixed(3)} m on ${ground.toFixed(3)}`)
     }
     const pull=(a.speed-p.speed)/(s.time-p.t)
     if(row.plan!=='boat'){if(pull<-1.2)assert(a.brake,said+' slows down without its lamps');if(pull>.3)assert(!a.brake,said+' speeds up with brake lamps')}
   }
 }
 assert(at(rear,.99)<(key==='venice'?.12:.08),`${key}: who drives slides by ${at(rear,.99).toFixed(3)} rad`)
 if(front.length)assert(at(front,.99)<.04,`${key}: front wheels are off by ${at(front,.99).toFixed(3)} rad`)
 if(skid.length)assert(at(skid,.99)<.02,`${key}: wheels skid by ${at(skid,.99).toFixed(3)}`)
 far.push(at(rear,.99))
 // Whoever has turned by more than 40 degrees said so before, on that side. On the
 // roundabout of Paris it is the road that turns.
 for(const list of tracks.values())if(list[0].row.plan!=='boat'&&list[0].row.plan!=='tram'&&!unlit.test(list[0].row.name)){
   for(let i=40;i<list.length;i++){
     const turn=wrap(list[i].angle-list[i-24].angle)
     if(abs(turn)<.7||list[i].t-list[i-24].t>3.1||key==='paris'&&hypot(...list[i].front)<150)continue
     const begins=list.findIndex((q,n)=>n>=i-24&&abs(wrap(q.angle-list[i-24].angle))>.1),before=list.slice(max(0,begins-24),begins).filter(q=>q.side)
     if(begins<24){i+=24;continue}
     assert(before.length&&before.every(q=>q.side===Math.sign(turn)),`${key}: ${list[0].row.name} turns by ${turn.toFixed(2)} at ${list[i].front.map(v=>v.toFixed(0))} and shows ${before.map(q=>q.side)}`)
     turns++;i+=24
   }
 }
 // At night everybody on the road has light, white ahead and red behind.
 const night=street(key,key,'2026-06-17',23.5);night.time=20;night.rain=0
 const after=buildCity(night)
 for(const a of trafficAt(night,after))if(a.car&&!/gondola|sandolo/.test(vehicles[a.kind].name)){
   const l=lampsOf(night,after,a);dark++
   assert(l.some(q=>q[2]===0&&q[0]>0),`${key}: ${vehicles[a.kind].name} without light ahead at night`)
   if(vehicles[a.kind].plan!=='boat')assert(l.some(q=>q[2]===1&&q[0]<0),`${key}: ${vehicles[a.kind].name} without red light at night`)
 }
 assert(landOf(after).hand===(/tokyo|london/.test(key)?1:-1))
}
if(!only)assert(turns>8,turns+' turns were seen')
// Nobody turns a boat faster than this: 180 degrees take nine seconds.
assert(max(...spin)<.45,`a boat turns by ${max(...spin).toFixed(2)} rad a second`)
console.log(`journeys: ${(driven/1000).toFixed(1)} km, whoever drives slides by ${max(...far).toFixed(3)} rad at most in 99 of 100 steps, ${turns} turns were announced, ${dark} vehicles have light at night`)
