// Rain relative to a pedestrian, then the pose that keeps both
// their head and the handle under the same moving canopy.
import {frontsAt,hem,flap} from './awning.js?v=a24778a34563'
const {max,min,abs,hypot,sin,cos,sqrt,exp,atan2}=Math
const clamp=(x,l,h)=>min(h,max(l,x))
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

// The hand responds to a change of wind over a fraction of a stride.
// Integrate the first-order response exactly, including the modulation
// shared with the rain. It has the same lag when the clock is scrubbed.
export function crosswind(s,tape){
 const t=s.time,phase=((s.seed??0)%997)*.0063,tau=.31,w=.81*tau
 const follow=at=>{
   const a=.81*at+phase
   return 1+.23*(sin(a)-w*cos(a))/(1+w*w)
 }
 let u=0,previous=0
 for(const {at,speed} of tape){
   u+=(speed-previous)*(follow(t)-follow(at)*exp((at-t)/tau))
   previous=speed
 }
 return u
}

let air
export function rainGrip(s,sky,a,c,d,floor=0){
 if(air?.sky!==sky){
   const tape=frontsAt(s,sky)
   air={sky,tape,wind:crosswind(s,tape),shades:new Map()}
 }
 // A gust arrives along the same slant as the precipitation.
 // The stiffer hold in snow limits the effect of a slow flake.
 const speed=sky.fall<0?.83:6.2,drift=air.wind*(sky.fall<0?.084:.25)
 const moving=a.walk?.pace
 const x=(moving==null?a.vx??0:moving*d)-drift,z=(moving==null?a.vz??0:moving*c)+.36*drift
 const norm=hypot(speed,x,z)
 const u=(x*c-z*d)/norm,v=(x*d+z*c)/norm
 const row=cover.get(a)
 return {cover:true,x:a.x,z:a.z,c,d,floor,air,lift:row?.time===s.time?row.lift:0,awnings:row?.shades??a.awnings,time:s.time,
   u,v,side:-.126+.66*u,fore:-.147+.71*v}
}

// The closest edge can be the swinging hem, or the ends of
// the folding arms. Start lowering before making contact.
function underRoof(g,x,z,radius,y){
 if(!g.awnings?.length)return y
 for(const a of g.awnings){
   if(a.low-g.floor-.31>y)continue
   const X=x-a.x,Z=z-a.z
   if(abs(X)>a.w+a.out+1.3||abs(Z)>a.w+a.out+1.3)continue
   const u=abs(Z*a.nx-X*a.nz),v=X*a.nx+Z*a.nz
   if(u>a.w+radius+.56||v>radius+.8||v< -a.out-radius-.56)continue
   let edge=g.air.shades.get(a)
   if(!edge){
     const theta=hem(a,g.time,g.air.tape)
     g.air.shades.set(a,edge={shift:flap*sin(theta),down:flap*cos(theta)})
   }
   const drop=max(.058,edge.down+.038)
   const gap=max(u-a.w,v-max(0,edge.shift),-v-a.out)-radius
   const arm=ease(1-(abs(a.w-.08-u)-radius)/.34)*ease(1-(max(0,v)-radius)/.36)
   const low=a.low-g.floor-max(drop,arm*.303)
   y-=max(0,y-low)*ease(1-gap/.53)
 }
 return y
}

// A lowered handle still has to leave room for the head. The
// remaining shortfall is taken up by ducking under the cloth.
export function duckUnder(s,g,hip){
 if(!g?.cover||!g.awnings?.length)return 0
 const k=s.stature/1.75
 const target=hip+s.above+.184*k
 const clearance=underRoof(g,g.x,g.z,s.umbrella.radius+.66,target)
 return min(.104*k,target-clearance)
}
export function openCanopy(k){
 const size=clamp(k,.78,1.015)
 return {length:.58*k,height:.183*size,radius:.495*size}
}

// The shaft passes in front of the face. Solve the arm backwards
// from its handle. Roll the grip around the shaft until the lower
// arm and the hand line up, or as close as their lengths allow.
export function holdingUp(s,g,hx,hy,hz,sx,sy,sz){
 const k=s.stature/1.75,{length,radius,height}=s.umbrella
 const reachSide=max(1,hypot(g.side,g.fore)/.40)
 const side=g.side/reachSide,fore=g.fore/reachSide
 const f=hypot(1,side,fore),a=side/f,b=1/f,c=fore/f
 const l=length*b+sqrt((radius*radius*(1-b*b)+height*height*b*b))
 const y=hy-.368*k+g.lift
 const X=hx+(.124+.042*g.u)*k,Z=hz+(.178+.031*g.v)*k
 const u=max(hx+.077*k,X+(y-hy)*side)+a*length,v=max(hz+.214*k,Z+(y-hy)*fore)+c*length
 const ceiling=underRoof(g,g.x+g.c*u+g.d*v,g.z+g.c*v-g.d*u,radius+.095,y+l)
 const Y=max(hy+.271*k-l,ceiling-l)
 const x=max(hx+.077*k,X+(Y-hy)*side),z=max(hz+.214*k,Z+(Y-hy)*fore)
 const dx=x-sx,dy=Y-sy,dz=z-sz
 const rise=dx*a+dy*b+dz*c
 const i=dx-rise*a,j=dy-rise*b,m=dz-rise*c
 const reach=hypot(i,j,m)||1,forward=.42*s.hand,pad=.026*k
 // Let the forearm rise a little towards the wrist so the
 // elbow hangs near the ribs. Cap the bend in the wrist.
 const lift=clamp(rise+.96*s.upper,0,.59*s.fore)
 const full=sqrt(s.fore*s.fore-lift*lift)+forward,arm=hypot(full,pad),down=rise-lift
 const turn=Math.acos(clamp((reach*reach+down*down+arm*arm-s.upper*s.upper)/(2*reach*arm),.34,.97))-atan2(pad,full)
 const p=cos(turn)/reach,q=sin(turn)/reach
 const U=p*i-q*(b*m-c*j),V=p*j-q*(c*i-a*m),W=p*m-q*(a*j-b*i)
 const R=b*W-c*V,T=c*U-a*W,B=a*V-b*U
 const flat=hypot(U,W)||1
 const pose={a,b,e:c}
 pose.u=x-forward*U+pad*R;pose.y=Y-forward*V+pad*T;pose.v=z-forward*W+pad*B
 pose.elbow=[dx-lift*a-full*U+pad*R,dy-lift*b-full*V+pad*T,dz-lift*c-full*W+pad*B]
 pose.c=W/flat;pose.d=U/flat;pose.sa=-flat;pose.ca=-V
 pose.roll=a*pose.c-c*pose.d;pose.flat=sqrt(max(0,1-pose.roll*pose.roll))
 return pose
}

// Whoever has something in the right hand holds no umbrella with it.
const laden=({route,hand})=>route?.with&&(route.with.pet?hand>0:!!route.with.cart)
export const umbrella=(a,sky)=>(a.seed*13%1)<sky.shelter&&!laden(a)&&!(a.spot&&(a.spot.room||a.spot.is==='shelter'||a.spot.act==='sit'||a.spot.act==='serve'))
// Let two canopies pass at different heights. Evaluate all open
// umbrellas, including those outside the field of view, before
// spending the drawing budget on any of them. A taller walker
// lifts, a shorter one lowers. A third walker can pass the lift on.
const cover=new WeakMap(),rows=[]
let prepared
const order=(a,b)=>a.height-b.height||a.seed-b.seed
export function makeRoom(s,sky,list,shades,heightOf,hand){
 if(!sky.shelter)return list
 if(prepared?.sky===sky&&prepared.list===list&&prepared.shades===shades&&prepared.hand===hand)return list
 prepared={sky,list,shades,hand}
 let n=0
 for(const a of list){
   // The leash may occupy the umbrella hand. Decide its side before
   // resolving contacts, even on the first visit to an undrawn street.
   if(hand!==undefined&&a.route?.with?.pet)a.hand=hand
   if(a.car||a.route?.pet||!umbrella(a,sky))continue
   let g=cover.get(a)
   if(!g)cover.set(a,g={above:[]})
   rows[n++]=g
   const tall=heightOf(a.seed,a.role??a.route?.role),k=tall/1.75
   const heading=a.walk?.heading??a.angle??0
   const c=a.spot?a.c:cos(heading),d=a.spot?a.d:sin(heading)
   g.shades=shades;g.time=s.time;g.seed=a.seed;g.k=k
   // Predict the centres a little ahead of the walkers. Use full
   // stature for priority, so it cannot flip during a step.
   g.x=a.x+k*(.09*c+.19*d)+.14*(a.vx??0)
   g.z=a.z+k*(.19*c-.09*d)+.14*(a.vz??0)
   g.floor=a.spot?.floor??a.ground?.(a.x,a.z)??0
   g.height=1.05*tall;g.lift=0;g.above.length=0
   g.r=.495*clamp(k,.78,1.015)
 }
 rows.length=n
 // Sweep in x. Send each pair once, from lower to higher. Store
 // only the gaps close enough to transmit a change in height.
 rows.sort((a,b)=>a.x-b.x)
 for(let i=0;i<n;i++){
   const p=rows[i]
   for(let j=i+1;j<n;j++){
     const q=rows[j],x=q.x-p.x
     if(x>1.4)break
     const z=q.z-p.z,d2=x*x+z*z
     if(d2>1.96)continue
     const gap=sqrt(d2)-p.r-q.r,on=ease((.39-gap)/.54)
     if(!on||abs(p.floor-q.floor)>.6)continue
     const a=order(p,q)<0?p:q,b=a===p?q:p
     const clearance=.296+a.height+clamp(a.floor-b.floor,-.1,.1)-b.height
     if(clearance<-.33)continue
     a.lift=min(a.lift,-min(.07*a.k,max(0,.3*clearance))*on)
     a.above.push(b,clearance-(1-on)*.82)
   }
 }
 // The contacts are acyclic. One pass propagates the largest
 // lower bound from all neighbours up to each arm's reach.
 rows.sort(order)
 for(const a of rows)for(let i=0;i<a.above.length;i+=2){
   const b=a.above[i]
   b.lift=max(b.lift,min(.254*b.k,a.above[i+1]+a.lift))
 }
 return list
}
