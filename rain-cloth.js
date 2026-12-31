// Integrate the rain captured by the curved cloth in the wearer's
// frame. The cap is exactly the one in optics/field-material.wgsl.
// phi runs between the ribs, theta from the crown down to the edge.
// Position in cap axes is (r cos(phi) sin(theta), H cos(theta),
// r sin(phi) sin(theta)). The projected area per dphi dtheta is
// max(0,A sin²(theta)+B sin(theta) cos(theta)), with A and B below.
// The upper bound where the rain turns tangent to the cap makes
// the integral in theta exact. Use three Gauss nodes across each
// panel, also for shelter and the distance to the ears.
import {coverAt} from './awning.js?v=a24778a34563'
const {abs,min,max,sin,cos,PI,sqrt,atan2}=Math
const radial=[],angle=PI/8,k=.71/(cos(angle)**2)
for(let i=0;i<8;i++)for(let j=-1;j<=1;j++){
 const u=j*sqrt(.6)*angle,p=(2*i+1)*angle+u
 const m=.29+k*cos(u)**2,r=1/sqrt(m),slope=k*cos(u)*sin(u)/m
 const x=cos(p),z=sin(p)
 radial.push({r,x,z,nx:x+slope*z,nz:z-slope*x,w:(j?5:8)*angle/9,i})
}
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x)
const descent=6.2

// Project the mouth of an umbrella along a line pointing into the
// rain. A small transition at the rim represents a finite receiver.
export function beneath(q,x,y,z,dx=0,dz=0,spread=.085){
 const X=x-q[0],Y=y-q[1],Z=z-q[2],c=q[7],s=q[8],a=q[14],b=q[15]
 const along=X*s+Z*c,slide=dx*s+dz*c,h=-(Y*b+a*along)/max(.01,b+a*slide)
 const u=abs(X*c-Z*s+h*(dx*c-dz*s)),v=abs(b*along-a*Y+h*(b*slide-a))
 const w=max(u,v)+.4142135623730951*min(u,v)
 const r=sqrt(.29*(u*u+v*v)+.71*w*w)
 const top=h+q[5]*sqrt(max(0,1-(r/q[4])**2))/max(.01,b+a*slide)
 return ease(.5+(q[4]-r)/(2*spread))*ease(.5+top/(2*spread))
}

export function catchment(q,sky,shades,others,ear,panels){
 const c=q[7],s=q[8],a=q[14],b=q[15],R=q[4],H=q[5]
 const dx=(q[12]-sky.drift)/descent,dz=(q[13]+.36*sky.drift)/descent
 const f=dx*c-dz*s,t=dx*s+dz*c,g=b*t-a,up=b+a*t
 let area=0,energy=0
 if(panels)panels.fill(0)
 for(const node of radial){
   const r=R*node.r,A=H*r*(node.nx*f+node.nz*g),B=r*r*up
   const end=A<0?atan2(B,-A):PI/2
   // In a severe crosswind the crown can face away from the rain.
   let mass=node.w*.5*(B>=0?A*end+B:A>0?A*atan2(A,-B):0)
   // Representative point on the sector. Unobstructed collection
   // uses the full integral, regardless of the point chosen here.
   const X=2/3*r*node.x,Y=H*2/3,Z=2/3*r*node.z,V=Y*a+Z*b
   const x=q[0]+c*X+s*V,y=q[1]+b*Y-a*Z,z=q[2]+c*V-s*X
   if(shades)for(const l of shades)mass*=1-coverAt(l,sky,x,y,z)
   if(others)for(const o of others)if(o!==q&&o[1]+o[5]+o[4]*abs(o[14])>y)
     mass*=1-beneath(o,x,y,z,(o[12]-sky.drift)/descent,(o[13]+.36*sky.drift)/descent,.105)
   area+=mass
   if(panels)panels[node.i]+=mass
   // Assumed incoherent little sources with a finite near field.
   // Preserve sound power at a reference distance of 40 cm.
   if(ear)energy+=mass*.18/(.02+(x-ear[0])**2+(y-ear[1])**2+(z-ear[2])**2)
 }
 return {area,energy}
}
