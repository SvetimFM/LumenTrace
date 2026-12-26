// A boat that somebody steers for a visitor: a water taxi or a gondola to a place that they
// have named. It is a body of the same traffic, as a car at the wheel is (motoring.js), and
// it has the same handles, so that wheel.js need not know which of the two it is.
import {follow,bankAt} from './wayfinding.js?v=1f299a82ae99'
import {room,press} from './motoring.js?v=1f299a82ae99'
import {HZ,LEAD,WIDTH,write} from './driven.js?v=1f299a82ae99'
const {abs,min,max,sin,cos,atan2,floor,sign,sqrt,PI}=Math
const clamp=(v,a,b)=>max(a,min(b,v)),turned=a=>a-2*PI*Math.round(a/(2*PI))
// m/s²: how a hull of some tonnes gathers way is that of the traffic (pullOf in driving.js).
// Backing water is assumed. rad/s: a boat of ten metres turns by 20 degrees a second at
// most (ways.js), and at rest by what an oar or a bow thruster gives, which is assumed.
const PULL=.35,BACK=.7,TURN=.35,SPOT=.16
const sail=(b,wish,seconds)=>{
 for(let rest=min(seconds,1);rest>1e-9;){
   const dt=min(rest,1/30);rest-=dt
   b.ahead+=clamp(wish.speed-b.ahead,-BACK*dt,PULL*dt)
   const most=min(TURN,SPOT+abs(b.ahead)*.12),want=clamp(turned(wish.angle-b.angle)*1.1,-most,most)
   // A hull turns on for a moment.
   b.spin+=(want-b.spin)*(1-Math.exp(-dt/.45))
   b.angle+=b.spin*dt;b.x+=b.ahead*sin(b.angle)*dt;b.z+=b.ahead*cos(b.angle)*dt;b.travel+=b.ahead*dt
 }
 return b
}
// By how much one has to steer aside so that nobody is met: where will each of them be when
// one is abreast of it?
function aside(b,row,all,city){
 const c=cos(b.angle),d=sin(b.angle)
 let least=0,most=0
 for(const o of all){
   if(o.person||!(o.l>0))continue
   const dx=o.x-b.x,dz=o.z-b.z,ahead=dx*d+dz*c,left=dx*c-dz*d,vx=o.vx??0,vz=o.vz??0,closing=b.ahead-(vx*d+vz*c)
   const turn=abs(o.c*c+o.d*d),cross=sqrt(max(0,1-turn*turn)),long=row.long/2+o.l*turn+o.w*cross,wide=row.wide/2+o.w*turn+o.l*cross+.9
   if(ahead<-long-.5||ahead>30+long||abs(left)>16)continue
   const t=ahead>long?closing>.1?(ahead-long)/closing:99:0
   if(t>14)continue
   const there=left+(vx*c-vz*d)*t,free=side=>bankAt(city,b.x+side*c*3+d*4,b.z-side*d*3+c*4)
   if(abs(there)>=wide)continue
   // Away from it, and straight ahead of one to the side with more water, first to the right.
   const side=abs(there)>.8?-sign(there):free(-1)+1>=free(1)?-1:1,by=side*(wide-abs(there))/max(6,ahead)
   if(free(side)<row.wide/2+.6)continue
   least=min(least,by);most=max(most,by)
 }
 return clamp((least+most)*1.8,-.7,.7)
}
export function boat(row,{x,z,angle,speed,way=0}){
 const body={x,z,angle,ahead:speed,aside:0,spin:0,steer:0,press:0,travel:way},wish={speed,angle}
 let still=0
 const m={body,held:false,struck:0}
 // order: how fast and which way (pilot). all: others() of this moment.
 m.step=(city,order,all,seconds)=>{
   // A hand on the brake, or somebody who wants to get out.
   wish.angle=(order.angle??body.angle)+aside(body,row,all,city);wish.speed=order.brake>.1?0:order.speed??0
   const v=max(0,body.ahead),far=v*v/(2*BACK)+1.2+.5*v,free=room(body,row,all,far)
   m.held=free<far&&wish.speed>0
   // Two that wait for each other push off after a while, as they do in a narrow canal.
   still=m.held&&v<.25?still+seconds:max(0,still-seconds*.5)
   if(m.held)wish.speed=still>4?.45:min(wish.speed,sqrt(max(0,free-.6)*BACK))
   sail(body,wish,seconds)
   // Off the bank, and off whoever lies alongside.
   for(const t of [.4,0,-.4]){
     const X=body.x+t*row.long*sin(body.angle),Z=body.z+t*row.long*cos(body.angle),need=row.wide/2+.35,has=bankAt(city,X,Z)
     if(has>=need)continue
     const u=bankAt(city,X+1.5,Z)-bankAt(city,X-1.5,Z),w=bankAt(city,X,Z+1.5)-bankAt(city,X,Z-1.5),l=Math.hypot(u,w)
     if(l<.01)continue
     const k=min(.5,need-has)*min(1,seconds*2)
     body.x+=u/l*k;body.z+=w/l*k
     body.angle+=clamp((u*cos(body.angle)-w*sin(body.angle))/l*t,-1,1)*k*.12
   }
   const hull={x:body.x,z:body.z,c:cos(body.angle),d:sin(body.angle),w:row.wide/2+.1,l:row.long/2}
   for(const o of all){
     if(o.person||!(o.l>0)||Math.hypot(body.x-o.x,body.z-o.z)>row.long/2+o.l+2)continue
     const p=press(hull,o)
     if(!p)continue
     const k=min(p.deep,.9*seconds)
     if(bankAt(city,body.x+p.nx*(k+.5),body.z+p.nz*(k+.5))<row.wide/2+.2)continue
     body.x+=p.nx*k;body.z+=p.nz*k;hull.x=body.x;hull.z=body.z
   }
   return m
 }
 m.pose=()=>({x:body.x,z:body.z,angle:body.angle,speed:body.ahead,steer:0,way:body.travel})
 m.stay=(tape,time)=>{
   const last=floor(time*HZ)+LEAD+1
   while(tape.from+tape.rows.length/WIDTH<=last)write(tape,{...m.pose(),speed:0})
 }
 m.tell=(tape,time)=>{
   const last=floor(time*HZ)+LEAD,q={...body}
   let t=time
   for(let next=tape.from+tape.rows.length/WIDTH;next<=last;next++){sail(q,wish,max(0,next/HZ-t));t=max(t,next/HZ);write(tape,{x:q.x,z:q.z,angle:q.angle,speed:q.ahead,steer:0,way:q.travel})}
 }
 return m
}
// Who steers it. The same handles as chauffeur().
export function pilot(route,row){
 const order={speed:0,angle:0}
 let come=0
 const it={route,lights:[],left:route.metres,done:false,lost:false,waits:false,drive(b){
   const v=max(0,b.ahead),aim=follow(route,come,b.x,b.z,v)
   come=aim.progress;it.left=aim.left;it.lost=aim.lost
   // The bow is there first, and the way ends close to a bank.
   const rest=max(0,aim.left-row.long*.42)
   it.done=rest<1.2&&v<.45||aim.done
   order.angle=it.done?b.angle:atan2(aim.x-b.x,aim.z-b.z)
   // First round, then ahead.
   const off=abs(turned(order.angle-b.angle)),top=row.oar?row.top:row.top*1.1
   order.speed=it.done?0:min(aim.speed,top,sqrt(rest*2*.3)+.25)*(off>1.2?.12:max(.25,cos(off)))
   return order
 }}
 return it
}
