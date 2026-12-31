// Disturbance velocity in otherwise still water. The potential of a
// sphere displaced with velocity U is -a³ (U·r)/(2 |r|³). Differentiate
// at the receiver. The incident velocity is relative to the current,
// so a body drifting with the stream cannot pump that stream faster.
// A short row of spheres partitions the displaced volume of a swimmer.
import {mouth,snout} from './swim-pose.js?v=a24778a34563'
const {sin,cos,max,PI,sqrt,cbrt}=Math
const words=9
export const mouthOffset=words
export const pressureSources=count=>new Float64Array(words*3*count)

export function displace(list,j,body,p,i=0){
 const v=p[i+15],u=sin(p[i+6]),w=cos(p[i+6]),c=cos(p[i+7]),s=sin(p[i+7])
 const dx=u*c,dz=w*c
 // Neutral buoyancy. This is the cube of the equivalent radius.
 const cube=3*body.mass/(4000*PI)
 for(let k=-1;k<=1;k++){
   const t=.24*body.L*k,m=cube*(k===-1?.18:k===1?.34:.48)
   list[j++]=p[i]+t*dx;list[j++]=p[i+1]+t*s;list[j++]=p[i+2]+t*dz
   list[j++]=.5*m;list[j++]=cbrt(m)
   list[j++]=dx*v;list[j++]=s*v;list[j++]=dz*v;list[j++]=body.id
 }
 return j
}
// Unsteady flow through the feeding apparatus. Balance the intake at
// the mouth by two returns just behind the gill covers. The columns of
// a port store Q / 4π and a negative core radius. Their first-order
// far fields cancel, including when the fish turns or is rescaled.
const gills=[[],[]]
export function throughGills(list,j,body,p,i=0){
 const centre=snout(body,p,i,gills)
 // Use the change in the swept volume of the jaw from the last
 // completed tick. Water does not flow out through a closing mouth.
 const flux=.5*(mouth.lip-mouth.pivot)*mouth.span*mouth.rise*body.L**3*p[i+18]/(4*PI)
 for(let k=0;k<3;k++){
   const port=k===1?centre:gills[k>>1]
   list[j++]=port[0];list[j++]=port[1];list[j++]=port[2]
   list[j++]=k===1?-flux:.5*flux;list[j++]=-.041*body.L
   list[j++]=0;list[j++]=0;list[j++]=0;list[j++]=body.id
 }
 return j
}
// When a horizontal heading e=(dx,0,dz) is supplied, also return
// the angular velocity of a short line segment in this flow. The
// normal to e in the direction of increasing yaw is n=(dz,0,-dx).
// Its rate n · (e · ∇)v can be nonzero even in potential flow.
export function pressureFlow(list,out,x,y,z,radius=0,own=-1,dx=0,dz=0){
 const line=dx!==0||dz!==0
 let u=0,v=0,w=0,turn=0
 for(let i=0;i<list.length;i+=words){
   if(list[i+8]===own)continue
   const X=x-list[i],Y=y-list[i+1],Z=z-list[i+2]
   const r2=X*X+Y*Y+Z*Z
   if(list[i+4]<0){
     // A regularised point source. Match the velocity of the radial
     // field at the port, taper linearly to zero at the centre.
     const h=radius-list[i+4],d=max(r2,h*h)
     const gain=list[i+3]/(d*sqrt(d))
     u+=X*gain;v+=Y*gain;w+=Z*gain
     if(line&&r2>h*h)turn-=3*gain/d*(X*dx+Z*dz)*(X*dz-Z*dx)
     continue
   }
   const h=radius+list[i+4],d=max(h*h,r2)
   const a=list[i+5],b=list[i+6],c=list[i+7]
   // Regularise inside the two radii. Outside, this is the exact
   // inviscid dipole, with opposite signs at the nose and flank.
   const dot=3*(X*a+Y*b+Z*c)/d,gain=list[i+3]/(d*sqrt(d))
   u+=gain*(X*dot-a);v+=gain*(Y*dot-b);w+=gain*(Z*dot-c)
   if(line){
     const along=X*dx+Z*dz,across=X*dz-Z*dx
     // Inside the shared core the denominator is constant. Outside
     // its derivative contributes to both the r^-3 and r^-5 terms.
     turn+=(gain/d)*(3*across*(a*dx+c*dz)+
       (r2>h*h?along*(3*(a*dz-c*dx)-5*across*dot):0))
   }
 }
 out.vx+=u;out.vy=(out.vy??0)+v;out.vz+=w
 if(line)out.yawRate=(out.yawRate??0)+turn
 return out
}
export function displacementOf(school){
 let count=school.size
 for(const {body} of school.values())if(body.prey)count++
 const list=pressureSources(count)
 let j=0
 for(const {body,state} of school.values()){
   j=displace(list,j,body,state)
   if(body.prey)j=throughGills(list,j,body,state)
 }
 return list
}
