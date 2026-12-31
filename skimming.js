// A thin round solid running over a free surface. The submerged chord
// changes during contact, so integrate its pressure at the same small
// steps as the motion of the body. The water supplies no restitution.
const {abs,acos,min,max,sqrt,PI,expm1,sin,cos}=Math

const strips=[[.1127016653792583,5],[.5,8],[.8872983346207417,5]]

// One broad, centred oblate ellipsoid with its short axis along local Y.
// This describes a shape and inertia, independent of the object's name.
export function discOf(body,p){
 const [r,h,l]=p.size,I=body.inertia
 if(h>.32*r||abs(l-r)>1e-6*r||abs(p.lm[4])<.999999||
   p.l.some(x=>abs(x)>1e-5*r)||abs(I[5]-I[0])>1e-5*I[0]||
   abs(I[1])+abs(I[2])+abs(I[4])>1e-5*I[0])return null
 return {r,h,area:PI*r*r,across:1/I[0],ratio:I[3]/I[0]-1,touch:false,entry:null,water:null}
}

// S is the solver's world-space velocity, spin and displacement, in that
// order. m is the frame at the start of this substep. The pressure point
// sits on the wetted circular segment on the lower face.
export function skim(b,S,o,m,t,dt){
 const p=b.disc,w=p.water
 const dx=w.dx??0,dz=w.dz??0,inv=1/sqrt(1+dx*dx+dz*dz)
 const X=-dx*inv,Y=inv,Z=-dz*inv
 const face=m[3]*X+m[4]*Y+m[5]*Z,sign=face>=0?1:-1
 const nx=m[3]*sign,ny=m[4]*sign,nz=m[5]*sign,c=abs(face)
 const tilt=sqrt(max(0,1-c*c)),span=p.r*tilt,thick=c*p.h
 const vx=S[o]-(w.vx??0),vy=S[o+1]-(w.vy??0),vz=S[o+2]-(w.vz??0)
 const down=-(X*vx+Y*vy+Z*vz)
 const below=(w.height-b.y)*inv-X*S[o+6]-Y*S[o+7]-Z*S[o+8]+
   ((w.vy??0)*t)*inv+.5*dt*down
 if(below<=-span-thick){
   // A wobbling rim may dip more than once without a free flight.
   // Only rearm once the whole bounding sphere clears the surface.
   if(below<=-p.r)p.touch=false
   return
 }
 if(!p.touch&&down>.4&&!p.entry)
   p.entry={speed:down,vx,vz,x:b.x+S[o+6]+.5*dt*S[o],z:b.z+S[o+8]+.5*dt*S[o+2]}
 p.touch=true
 // A submerged stone is still subject to buoyancy and drag, as is
 // an edge-on stone. Only a face cutting the surface can plane.
 if(below>=span+thick||c<.01)return
 const speed=sqrt(vx*vx+vy*vy+vz*vz)
 if(speed<.1)return
 const f=min(1,max(-1,(below+thick)/max(span,1e-10)))
 const chord=sqrt(max(0,1-f*f)),segment=acos(-f)+f*chord
 if(segment<1e-8)return
 // r x n about the centre of mass. The torque is perpendicular to
 // the axis of symmetry, so only the transverse inertia enters.
 // The pressure on a planing plate peaks at the leading wet chord.
 // Weight strips by sqrt((x+1)/(f-x)) over the circular segment.
 // x = f − (1+f)u² removes the singularity at the front.
 let moment=0,weight=0
 for(const [u,k] of strips){
   const x=f-(1+f)*u*u,a=k*(1-u*u)*sqrt(1-x)
   moment+=x*a;weight+=a
 }
 // Round the lever off with the ellipsoid's support radius, so
 // the pressure is centred as the face comes parallel to the water.
 const arm=p.r*p.r*moment/(weight*sqrt(thick*thick+span*span))
 const a=arm*(Y*nz-Z*ny),d=arm*(Z*nx-X*nz),e=arm*(X*ny-Y*nx)
 const closing=-(vx*nx+vy*ny+vz*nz+S[o+3]*a+S[o+4]*d+S[o+5]*e)
 if(closing<=0)return
 // Pressure proportional to the speed times its component into
 // the wetted face. Solve that normal drag exponentially in impulse
 // space. Even a large step cannot add kinetic energy in still water.
 const back=1/b.mass+(a*a+d*d+e*e)*p.across
 const wet=segment/PI*min(1,(span+thick-below)/max(thick*2,1e-8))
 const rate=.5*(w.density??1000)*p.area*wet*speed
 const impulse=-expm1(-rate*back*dt)*closing/back
 const v=impulse/b.mass,k=impulse*p.across
 S[o]+=v*nx;S[o+1]+=v*ny;S[o+2]+=v*nz
 S[o+3]+=k*a;S[o+4]+=k*d;S[o+5]+=k*e
}

// The torque-free interval for a symmetric rigid body can be solved
// exactly. Precess around the fixed angular momentum L at |L| / I₁,
// with a simultaneous rotation about the local axis at ω₂ − L₂ / I₁.
// A fast spin should not erase nutation or add rotational energy.
export function advanceDisc(p,S,o,dt){
 const a=S[o+9],x=S[o+10],y=S[o+11],z=S[o+12]
 const nx=2*(x*y-z*a),ny=1-2*(x*x+z*z),nz=2*(y*z+x*a)
 const spin=p.ratio*(nx*S[o+3]+ny*S[o+4]+nz*S[o+5])
 const X=S[o+3]+spin*nx,Y=S[o+4]+spin*ny,Z=S[o+5]+spin*nz
 const speed=sqrt(X*X+Y*Y+Z*Z)
 const v=speed?sin(.5*dt*speed)/speed:0,c=cos(.5*dt*speed)
 const u=sin(.5*dt*spin),d=cos(.5*dt*spin)
 // q times the local rotation about y, then the world rotation.
 const A=d*a+u*y,B=d*x+u*z,C=d*y-u*a,D=d*z-u*x
 let w=c*A-v*(X*B+Y*C+Z*D),i=c*B+v*(X*A+Y*D-Z*C)
 let j=c*C+v*(Y*A+Z*B-X*D),k=c*D+v*(Z*A+X*C-Y*B)
 const f=1/sqrt(w*w+i*i+j*j+k*k)
 w*=f;i*=f;j*=f;k*=f
 S[o+9]=w;S[o+10]=i;S[o+11]=j;S[o+12]=k
 S[o+3]=X-spin*2*(i*j-k*w)
 S[o+4]=Y-spin*(1-2*(i*i+k*k))
 S[o+5]=Z-spin*2*(j*k+i*w)
}
