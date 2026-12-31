// The field travelling with a hull. Its old waves continue independently
// in wakes.js, even if the boat has stopped or gone ashore.
//
// Let w be a coordinate in the exterior of the unit circle. In metres
// along and across the keel z = ((L+B)w + (L-B)/w)/2. The disturbance
// potential in the stationary world is -U B/w. In the moving frame,
// adding -U z makes the waterline a streamline. See docs/water.md.
import {waterline} from './waterline.js?v=a24778a34563'
export const BOW=6
const {sin,cos,max,min,sqrt,exp}=Math
export function bowOf(a,row,y){
 if(row?.plan!=='boat')return null
 const {L,B}=waterline(row)
 if(!(L>B&&B>0))return null
 const d=sin(a.angle),c=cos(a.angle),speed=a.speed??0
 const vx=a.vx??d*speed,vz=a.vz??c*speed,U=vx*d+vz*c
 // Undisturbed depth is finite and the crest can spill. Soften the
 // stagnation head U²/(2g) as it approaches half the tip radius B²/L.
 const l=L*L,b=B*B,ratio=B/(L-B),head=U*U/9.81
 const force=ratio*head/sqrt(1+(head*L/b)**2)
 const h=min(row.high,max(.22,row.floor??.35))
 return {x:a.x,y,z:a.z,d,c,l,b,C:l-b,ratio,reach:2*L,force,U,vx,vz,
   lift:16*l*b*h*h,depth:1/max(.06,min(.44,.5*B))}
}
export function hullContact(w,weight,actor,emit){
 emit(w.x,w.y,w.z,w.d,w.c,w.l,w.C,w.reach,w.ratio,w.lift,w.force*weight,BOW,actor)
}
// For Q²=z²-C the two semiaxes of the confocal ellipse through z
// have sum of squares S=|z|²+|Q|² and product G. This gives the real
// part of z/Q as G/D with D=|Q|². The same two square roots give the
// pressure and both its derivatives in contact.wgsl, also used by C.
export function bowAt(w,x,z,out,dt=0,radius=0,depth=0){
 const X=x-w.x-dt*w.vx,Z=z-w.z-dt*w.vz
 const u=X*w.d+Z*w.c,v=X*w.c-Z*w.d
 const r=u*u+v*v,L=w.l,C=w.C
 if(r>=4*L||!w.force)return 0
 const D=sqrt((r-C)**2+4*C*v*v),S=r+D
 if(S<L+w.b-1e-10)return 0
 const G=.5*sqrt((S-C)*(S+C)),A=w.ratio
 // Bernoulli head (U flow.along - |flow|²/2)/g, then taper it
 // smoothly beyond the bow. The derivative includes that taper.
 const pressure=((1+A)*G-.5*A*r)/D
 const a=max(0,(r-L)/(3*L)),taper=1-a*a*(3-2*a)
 const head=w.force*(pressure-1-.5*A),h=head*taper
 if(!out)return h
 const k=(1+A)*S/(4*G),q=k-.5*A,j=(k-pressure)/D
 const gain=2*w.force*taper/D,t=-4*a*(1-a)*head/L
 const du=u*(gain*(q+j*(r-C))+t),dv=v*(gain*(q+j*(r+C))+t)
 const dx=du*w.d+dv*w.c,dz=du*w.c-dv*w.d
 // Below a finite draft the attached flow dies away. Average out
 // structures smaller than the sampling body at the two sharp ends.
 const weight=exp(-max(0,depth)*w.depth)/(1+radius*radius*C/(D*D))
 const factor=w.U*A*taper*weight
 const forward=factor*(G/D-1),side=factor*C*u*v/(G*D)
 out.vx+=w.d*forward+w.c*side
 out.vz+=w.c*forward-w.d*side
 out.vy-=weight*(dx*w.vx+dz*w.vz)
 out.height+=h;out.dx+=weight*dx;out.dz+=weight*dz
 return h
}
