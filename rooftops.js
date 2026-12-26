// What people put on a flat roof that they can walk on: a water tank, the machines of the
// house, a line of washing, and chairs for the evening. All of it is assumed. It stands
// where the deck is free: not at the edge, before the door of the stairs or on what a
// laser saw there.
//
// New York lets no water main push higher than six storeys, so taller houses have a tank
// of cedar on a frame of steel: 10 000 gallons are 3.7 m across and as high. Houses in
// Japan have one of plastic panels, two metres by a metre and a half.
import {outOf,within} from './premises.js?v=1f299a82ae99'
import {outlineOf} from './furnish.js?v=1f299a82ae99'
import {inside} from './mapdata.js?v=1f299a82ae99'
import {finish} from './parts.js?v=1f299a82ae99'
import {substanceId} from './substance.js?v=1f299a82ae99'
import {turned} from './solids.js?v=1f299a82ae99'
import {lotSeed} from './architecture.js?v=1f299a82ae99'
import {rng} from './world.js?v=1f299a82ae99'
const {hypot,sin,cos,atan2,PI}=Math
const paint=(name,colour,tone)=>finish(substanceId(name),colour,tone)

// The free places of a deck: a function that finds one for a circle, and keeps it.
function places(H,shed){
 const {q,lot}=H,taken=[],random=rng(lotSeed(H.seed,0,0,1301)),x0=lot.X-lot.reach,z0=lot.Z-lot.reach
 const free=(x,z,r)=>{
   for(let k=0;k<8;k++)if(!inside(x+(r+.5)*cos(k*PI/4),z+(r+.5)*sin(k*PI/4),lot.p))return false
   const [u,v]=within(q,x,z)
   if(u>shed.u0-r-.3&&u<shed.u1+r+.3&&v>shed.v0-r-2.2&&v<shed.v1+r+.3)return false
   if(lot.things?.some(([X,Z,w,l])=>hypot(X-x,Z-z)<hypot(w,l)+r+.2))return false
   return !taken.some(([X,Z,R])=>hypot(X-x,Z-z)<R+r+.5)
 }
 return (r,near=false)=>{
   let best=null
   for(let i=0;i<60;i++){
     const x=x0+2*lot.reach*random(),z=z0+2*lot.reach*random()
     if(!free(x,z,r))continue
     const [u,v]=within(q,x,z),off=hypot(u,v-shed.v0)
     if(!best||(near?off<best.off:off>best.off))best={x,z,off}
   }
   if(best)taken.push([best.x,best.z,r])
   return best
 }
}
// Draws what stands there and returns the things that a hand can take, for drawThings()
// of dist/chambers.js: their places in the frame of the hall.
export function furnishRoof(A,box,H,shed,country,summer){
 const {q,lot,n}=H,y=H.floors[H.top],first=A.length,random=rng(lotSeed(H.seed,0,0,1302)),yaw=atan2(-q.nx,-q.nz),place=places(H,shed),items=[]
 const one=list=>list[Math.floor(random()*list.length)]
 const steel=paint('stainless-steel',null,.6),iron=paint('cast-iron',0x2b2d30),zinc=paint('aluminium',0xb4b8ba)
 const local=(c,t)=>(u,Y,v,type,w,h,l,cover,code=0,tilt=0)=>{box(A,c.x+cos(t)*u+sin(t)*v,y+Y,c.z-sin(t)*u+cos(t)*v,type,w,h,l,t,...cover,code);if(tilt){A.at(-1)[14]=sin(tilt);A.at(-1)[15]=cos(tilt)}}
 if(country==='us'&&n>=6){
   const c=place(2.3)
   if(c){
     const put=local(c,yaw),R=1.83,foot=2.6,high=3.6,cedar=paint('oak',0x7a6350,.4)
     for(const a of [-1,1])for(const b of [-1,1])put(a*1.25,foot/2,b*1.25,7,.07,foot/2,.07,iron)
     for(const a of [-1,1]){put(0,foot-.1,a*1.25,7,1.5,.1,.06,iron);put(a*1.25,foot-.3,0,7,.06,.1,1.5,iron);put(0,1.1,a*1.25,7,1.25,.03,.03,iron)}
     for(let k=-3;k<=3;k++)put(k*.5,foot+.06,0,7,.07,.06,Math.sqrt(R*R-k*k*.25)*.98,cedar)
     put(0,foot+.12+high/2,0,22,R,high/2,R,cedar)
     // Hoops hold it, closer where the water presses more.
     for(let k=0;k<9;k++)put(0,foot+.3+high*.92*(k/9)**1.35,0,22,R+.012,.012,R+.012,iron)
     put(0,foot+.12+high+.5,0,22,R+.12,.5,R+.12,paint('oak',0x5e4b3c,.4),turned(0,1))
     put(.2,foot/2,.1,13,.08,foot/2,.08,zinc)
   }
 }
 if(country==='jp'){
   const c=place(1.5)
   if(c){
     const put=local(c,yaw),panel=paint('paint',0xe9e6da)
     for(const a of [-1,1])put(a*.7,.25,0,7,.12,.25,.8,paint('concrete-cast',null,.5))
     put(0,1.3,0,7,1,.75,.75,panel)
     for(const a of [-.33,.33])put(a,1.3,0,7,.02,.77,.77,zinc)
     put(0,1.3,0,7,1.02,.02,.77,zinc);put(.6,2.12,0,22,.3,.05,.3,panel);put(1.05,.6,.4,7,.03,.6,.03,zinc)
   }
 }
 // The outer halves of air conditioners, in a row on their feet.
 const row=country==='us'||country==='jp'?2+Math.floor(3*random()):random()<.5?1:0,c=row&&place(.55*row+.3)
 if(c){
   const put=local(c,yaw+(random()<.5?PI/2:0))
   for(let k=0;k<row;k++){
     const u=(k-(row-1)/2)*1.1
     put(u,.42,0,7,.42,.33,.16,paint('painted-wood',0xe4e2da));put(u-.1,.42,-.165,22,.26,.012,.26,iron,turned(2));put(u-.3,.05,0,7,.03,.05,.18,iron);put(u+.3,.05,0,7,.03,.05,.18,iron)
   }
 }
 for(let k=0;k<2;k++){const v=place(.3);if(v){const put=local(v,0);put(0,.35,0,22,.07,.35,.07,zinc);put(0,.75,0,22,.13,.04,.13,zinc)}}
 // Washing in summer and winter, for there is always wind.
 const line=place(1.9)
 if(line&&random()<.8){
   const put=local(line,yaw+PI*random()),cloth=[0xf2efe8,0xe8ecf0,0x8fa8bf,0xc96f5a,0xe0c27a,0x4d5f78,0xb9c7b0]
   for(const a of [-1,1]){put(a*1.7,.95,0,7,.025,.95,.025,zinc);put(a*1.7,1.86,0,7,.02,.02,.4,zinc)}
   for(const b of [-.35,.35]){
     put(0,1.87,b,7,1.7,.003,.003,iron)
     let u=-1.45
     while(u<1.2){const w=.18+.3*random(),h=.25+.4*random();if(random()<.8)put(u+w,1.86-h,b,7,w,h,.006,paint('linen',one(cloth),.5));u+=2*w+.08}
   }
 }
 // Chairs and a table, and something that grows.
 const sit=place(1.1,true)
 const add=(name,x,z,Y,turn)=>{const [u,v]=within(q,x,z);items.push({o:outlineOf(name),f:{},u,v,y:Y,turn,su:1,seed:lotSeed(H.seed,items.length,0,1303),cord:0,address:lotSeed(H.seed,items.length,0,1304)})}
 if(sit){
   const a=2*PI*random(),table=outlineOf('table.cafe'),chair=one(['chair.bistro','chair.steel','chair.shell'])
   add('table.cafe',sit.x,sit.z,0,0)
   for(const s of [0,1]){const t=a+s*PI,x=sit.x+.72*sin(t),z=sit.z+.72*cos(t);add(chair,x,z,0,(t-yaw)*180/PI+180)}
   if(summer)add(random()<.6?'bottle.wine':'mug',sit.x+.1,sit.z+.05,table.high-.002,0)
 }
 for(let k=0;k<3;k++){const c=random()<.75&&place(.35,true);if(c)add(k%2?'plant.snake':'bonsai',c.x,c.z,0,360*random())}
 for(let i=first;i<A.length;i++)A[i].instance=H.seed
 return items
}
