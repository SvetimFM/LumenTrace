// Positions in metres. Five inextensible stem segments and one rooted node
// per bloom. The history is part of the scene so undo and the gallery freeze it.
import {frameBasis} from './stage.js?v=f8db8ccbd5dd'
import {filmScale} from './world.js?v=f8db8ccbd5dd'
import {pollinatorFlight,wingAngle} from './bee.js?v=f8db8ccbd5dd'
const STEP=1/90,STRIDE=18
const {sqrt,cos,sin,abs,min,max}=Math
export function planting(flowers){
 const rest=new Float32Array(flowers.length*STRIDE),lengths=new Float32Array(flowers.length*5)
 for(const [i,f] of flowers.entries()){
   rest.set(f.center,i*STRIDE)
   for(let j=1;j<=5;j++){
     const k=i*STRIDE+j*3
     rest.set(f.stem[j],k)
     lengths[5*i+j-1]=Math.hypot(rest[k]-rest[k-3],rest[k+1]-rest[k-2],rest[k+2]-rest[k-1])
   }
 }
 return {flowers,rest,lengths}
}
export function plants(s,base){
 const {rest}=base
 if(!s.blooms||s.blooms.points.length!==rest.length){
   s.blooms={points:rest.slice(),prev:rest.slice(),residual:0,gust:0,steps:Math.round((s.time||0)/STEP)}
 }
 return s.blooms
}
// Return the head nearest the camera along the pointer's ray.
export function grabBloom(s,base,x,y,w,h){
 const p=plants(s,base).points,[f,r,u]=frameBasis(s),k=filmScale(s,w,h)
 let chosen=null
 for(const [i,b] of base.flowers.entries()){
   const j=i*STRIDE,v=[p[j]-s.target[0],p[j+1]-s.target[1],p[j+2]-s.target[2]]
   const dot=a=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2],d=s.distance+dot(f)
   if(d<=.001||chosen&&chosen.d<d)continue
   if(Math.hypot(x-w/2-dot(r)*k/d,y-h/2+dot(u)*k/d)>max(13,b.radius*k/d*1.09))continue
   const start=p.slice(j,j+3)
   chosen={i,d,goal:start.slice(),move(dx,dy){
     for(let t=0;t<3;t++)this.goal[t]=start[t]+d/k*(dx*r[t]-dy*u[t])
   }}
 }
 return chosen
}
function constrain(p,i,j,length,weight){
 const x=p[i]-p[j],y=p[i+1]-p[j+1],z=p[i+2]-p[j+2]
 const factor=1-length/sqrt(x*x+y*y+z*z+1e-14),a=factor*weight,b=factor-a
 p[i]-=x*a;p[i+1]-=y*a;p[i+2]-=z*a
 p[j]+=x*b;p[j+1]+=y*b;p[j+2]+=z*b
}
function contacts(base,p,held){
 let count=0
 const flowers=base.flowers
 for(let i=0;i<flowers.length;i++){
   const j=STRIDE*i,r=flowers[i].radius
   for(let n=0;n<flowers.length;n++){
     if(n===i)continue
     const b=STRIDE*n
     if(n>i){
       const R=r+flowers[n].radius,dx=p[j]-p[b],dy=p[j+1]-p[b+1],dz=p[j+2]-p[b+2]
       if(dx*dx+dy*dy+dz*dz<R*R){
         if(abs(dx)+abs(dy)+abs(dz)<1e-7)p[j]+=.0001
         constrain(p,j,b,R,held===i?.14:held===n?.86:.5);count++
       }
     }
     // Closest point of another stalk's capsule. Split the correction over
     // its two endpoints by their shape weights, except the pinned root.
     if(abs(p[j]-p[b+15])>r+.39||abs(p[j+2]-p[b+17])>r+.39)continue
     for(let a=b;a<b+15;a+=3){
       const x=p[a+3]-p[a],y=p[a+4]-p[a+1],z=p[a+5]-p[a+2]
       const u=p[j]-p[a],v=p[j+1]-p[a+1],w=p[j+2]-p[a+2]
       const t=min(1,max(0,(u*x+v*y+w*z)/(x*x+y*y+z*z+1e-12)))
       const dx=u-t*x,dy=v-t*y,dz=w-t*z,d2=dx*dx+dy*dy+dz*dz
       if(d2>=(r+.002)**2||d2<1e-13)continue
       const m=1-t,k=a===b+12?0:t,l=((r+.002)/sqrt(d2)-1)/(1+m*m+k*k)
       for(let d=0;d<3;d++){
         const v=l*(d===0?dx:d===1?dy:dz)
         p[j+d]+=v;p[a+d]-=v*m;p[a+3+d]-=v*k
       }
       count++
     }
   }
 }
 return count
}
export function stepGarden(s,base,elapsed,hand=null){
 const b=plants(s,base),{points:p,prev}=b,{rest,lengths}=base
 b.residual+=min(.13,max(0,elapsed))*(s.speed??1)
 const damping=Math.exp(-(s.damping??3.6)*STEP),spring=(s.stiffness??1)*STEP*STEP
 let hits=0
 while(b.residual+1e-10>=STEP){
   b.residual-=STEP;s.time=++b.steps*STEP
   const t=s.time,wind=s.wind??.5,burst=b.gust
   b.gust*=.938
   for(let i=0;i<base.flowers.length;i++){
     const j=STRIDE*i,phase=rest[j]*8-rest[j+2]*3.6
     const gust=wind*(1.46*sin(t*2.9+phase)+.69*sin(t*5.1+phase*2)+.41*cos(t*9+i)) + burst*13
     for(let m=0;m<5;m++){
       const k=j+m*3,flex=1-m*.18
       for(let d=0;d<3;d++){
         const a=k+d,current=p[a],v=(current-prev[a])*damping
         // Rest curvature resists folding while allowing the head to follow wind.
         let bend=0
         // The preceding node has been integrated. Its old position is
         // in prev. Mixing time levels here injects energy into a resting stem.
         if(m>0)bend=(prev[a-3]+p[a+3]-2*current)-(rest[a-3]+rest[a+3]-2*rest[a])
         else bend=(p[a+3]-current)-(rest[a+3]-rest[a])
         const force=d===0?gust:d===1?-.15*wind:wind*.61*sin(3.71*t-phase)-burst*3.8
         p[a]=current+v+spring*((rest[a]-current)*(37+19*m)+bend*790)+force*flex*STEP*STEP
         prev[a]=current
       }
     }
   }
   for(let iter=0;iter<7;iter++){
     if(hand){
       const k=STRIDE*hand.i
       for(let axis=0;axis<3;axis++)p[k+axis]+=min(.0019,max(-.0019,(hand.goal[axis]-p[k+axis])*.16))
     }
     for(let n=0;n<base.flowers.length;n++){
       for(let a=0;a<5;a++){
         const q=iter%2?a:4-a,k=STRIDE*n+q*3
         constrain(p,k,k+3,lengths[n*5+q],q===4?1:.5)
       }
     }
     hits+=contacts(base,p,hand?.i)
   }
   // Limit release speed after hard contacts and large pointer jumps.
   for(let j=0;j<p.length;j++)prev[j]=p[j]+max(-.008,min(.008,prev[j]-p[j]))
 }
 return hits
}
function headRotation(p,rest,k){
 const pitch=max(-.88,min(.88,4*(p[k+2]-rest[k+2])+5*((p[k+2]-p[k+5])-(rest[k+2]-rest[k+5]))))
 const roll=max(-.92,min(.92,-4*(p[k]-rest[k])-5*((p[k]-p[k+3])-(rest[k]-rest[k+3]))))
 return [sin(roll),cos(roll),sin(pitch),cos(pitch)]
}
// Rotate the entire corolla (including pollen and normals) with the bending
// stem. The tube rings follow the same constrained points at both sides of a joint.
function transformHead(f,p,rest,k,v,out,mesh,src){
 const x=p[k],y=p[k+1],z=p[k+2],a=rest[k],b=rest[k+1],c=rest[k+2]
 const [S,C,T,D]=headRotation(p,rest,k)
 function apply(buf,j,X,Y,Z,dx,dy,dz){
   const h=Y*D-Z*T
   buf[j]=dx+C*X-S*h;buf[j+1]=dy+S*X+C*h;buf[j+2]=dz+T*Y+D*Z
 }
 for(let j=f.start;j<f.tube;j+=8){
   apply(out,j,v[j]-a,v[j+1]-b,v[j+2]-c,x,y,z)
   apply(out,j+4,v[j+4],v[j+5],v[j+6],0,0,0)
 }
 for(const j of f.balls){
   const X=(src[j]+src[j+4])*.5,Y=(src[j+1]+src[j+5])*.5,Z=(src[j+2]+src[j+6])*.5
   apply(mesh,j,X-a,Y-b,Z-c,x,y,z)
   for(let t=0;t<3;t++){
     const r=(src[j+4+t]-src[j+t])*.5
     mesh[j+4+t]=mesh[j+t]+r;mesh[j+t]-=r
   }
 }
 for(let j=f.tube;j<f.end;j+=8){
   const ring=(j-f.tube)/56,l=k+3*((ring>>1)+(ring&1))
   for(let t=0;t<3;t++)out[j+t]=v[j+t]+p[l+t]-rest[l+t]
 }
}
// Reuse the constrained head's rigid transform for feet and feeding tube.
// During transfer, blend the two flower frames and lift the butterfly clear.
function perch(f,p,rest,k){
 const [S,C,T,D]=headRotation(p,rest,k)
 const turn=([x,y,z])=>[C*x-S*(y*D-z*T),S*x+C*(y*D-z*T),T*y+D*z]
 const normal=turn(f.face),up=turn(f.up)
 return {normal,up,center:normal.map((n,i)=>p[k+i]+n*(f.radius*.205+.0057)-up[i]*.005)}
}
function blend(a,b,t){return a.map((x,i)=>x+(b[i]-x)*t)}
function normalise(v){
 const length=Math.hypot(...v)||1
 return v.map(x=>x/length)
}
const cross3=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
export function pollinatorPose(base,p,time,out,frame){
 const {flowers,rest,butterfly:b}=base
 const flight=pollinatorFlight(time)
 const {from,to,f,lift}=flight
 const A=perch(flowers[from],p,rest,from*STRIDE),B=perch(flowers[to],p,rest,to*STRIDE)
 const center=blend(A.center,B.center,f),z=normalise(blend(A.normal,B.normal,f))
 center[0]+=flight.x
 center[1]+=flight.y
 center[2]+=flight.z
 const x=normalise(cross3(z,blend(A.up,B.up,f))),y=cross3(x,z)
 if(!out&&!frame)return center
 const flutter=min(1,8*lift)
 const fold=b.bee?wingAngle(time,lift):(1-flutter)*(.22+.16*sin(4.1*time+b.phase))+flutter*(.25+.96*sin(2*Math.PI*9.2*time+b.phase))
 const az=.36+.095*sin(time*1.46)+lift*.58*cos(time*5)
 const ca=cos(az),sa=sin(az),cf=cos(fold),sf=sin(fold)
 // The microscope projects the incident key into this exact moving frame.
 if(frame)Object.assign(frame,{x,y,z,ca,sa,cf,sf})
 if(!out)return center
 const {local}=b
 for(let j=0;j<local.length;j+=8){
   const wing=j<b.body?(j<b.split?-1:1):0
   for(let i=j;i<j+8;i+=4){
     const X=local[i],Y=local[i+1],Z=local[i+2]
     const u=wing?cf*X-wing*sf*Z:X,w=wing?wing*sf*X+cf*Z:Z
     const U=ca*u-sa*Y,V=sa*u+ca*Y
     for(let k=0;k<3;k++)out[b.start+i+k]=(i===j?center[k]:0)+x[k]*U+y[k]*V+z[k]*w
   }
 }
 return center
}

// Every strip is bounded by a capsule with the half width of its widest
// cross section. Project each growth increment onto the supporting half
// space of the nearest flower. Clipping the remaining increment against
// every previously encountered constraint also works in very tight gaps.
// The cap radius encloses the actual corolla vertices in every pose.
export const bladeRows=7
export function growGrass(grass,flowers,p,t,wind,out){
 const path=new Float32Array(3*(bladeRows+1))
 for(const b of grass){
   const {x,z,h,lean,depth,width,theta,phase,start}=b
   let X=x,Y=-.56,Z=z,hidden=false
   const breeze=wind*(.034*sin(t*2.9+x*8-z*3.6)+.011*sin(t*5.1+phase))
   for(let j=0;j<=bladeRows;j++){
     if(j){
       const d=(2*j-1)/bladeRows
       let dx=(lean*d+breeze*d)/bladeRows,dy=(h+.56)/bladeRows,dz=depth*(.35+.65*d)/bladeRows
       // Reject distant heads cheaply. The horizontal extent includes
       // the downward-curving tips and all wind-induced displacement.
       let nearest=-1,sep=0,reach=sqrt(dx*dx+dy*dy+dz*dz)
       for(let i=0;i<flowers.length;i++){
         const k=i*STRIDE,R=flowers[i].extent+width+.003
         const a=X-p[k],c=Z-p[k+2],e=Y-p[k+1]
         const dist2=a*a+c*c+e*e
         if(dist2>(R+reach)*(R+reach))continue
         const len=sqrt(dist2),q=R*len-dist2-a*dx-e*dy-c*dz
         if(len<R-.000001){if(j===1)hidden=true;continue}
         if(q>sep){nearest=i;sep=q}
       }
       if(nearest>=0){
         const k=nearest*STRIDE,a=X-p[k],e=Y-p[k+1],c=Z-p[k+2]
         const correction=sep/(a*a+e*e+c*c)
         dx+=a*correction;dy+=e*correction;dz+=c*correction
         // Other supporting planes can only shorten the corrected step.
         let fraction=1
         for(let i=0;i<flowers.length;i++){
           if(i===nearest)continue
           const k=i*STRIDE,a=X-p[k],e=Y-p[k+1],c=Z-p[k+2],s=-(a*dx+e*dy+c*dz)
           if(s<=0)continue
           const R=flowers[i].extent+width+.003,l2=a*a+c*c+e*e
           if(l2-s>R*sqrt(l2))continue
           fraction=min(fraction,max(0,(l2-R*sqrt(l2))/s))
         }
         dx*=fraction;dy*=fraction;dz*=fraction
       }
       X+=dx;Y+=dy;Z+=dz
     }
     path[3*j]=X;path[3*j+1]=Y;path[3*j+2]=Z
   }
   // Form a mildly twisted V-section around the new spine. Recompute
   // shading normals, so surface relief and silhouette move together.
   for(let j=0;j<=bladeRows;j++){
     const v=j/bladeRows,a=max(0,j-1)*3,b=min(j+1,bladeRows)*3
     const dx=path[b]-path[a],dy=path[b+1]-path[a+1],dz=path[b+2]-path[a+2]
     const ca=cos(theta+v*.64),sa=sin(theta+v*.64)
     const r=width*(.66+.34*sin(Math.PI*v))*(1-v**3)
     for(let i=-1;i<=1;i++){
       const l=start+j*24+(i+1)*8,s=i===0?.22:0
       const tx=ca+.22*i*sa,tz=sa-.22*i*ca
       const nx=-tz*dy,ny=tz*dx-tx*dz,nz=tx*dy
       const n=1/(sqrt(nx*nx+ny*ny+nz*nz)||1)
       out[l]=hidden?x:path[3*j]+r*(i*ca-s*sa)
       out[l+1]=hidden?-.56:path[3*j+1]
       out[l+2]=hidden?z:path[3*j+2]+r*(i*sa+s*ca)
       out[l+4]=nx*n;out[l+5]=ny*n;out[l+6]=nz*n
     }
   }
 }
}

const posed=new WeakMap()
export function bend(base,b,time=0,wind=.5){
 if(!b){
   if(!time)return base
   b={steps:time/STEP,points:base.rest}
 }
 const cached=posed.get(b)
 if(cached?.base===base&&cached.steps===b.steps&&cached.wind===wind)return cached.geometry
 const {static:src,dynamic:v,flowers,rest}=base,mesh=src.slice(),out=v.slice()
 for(const [i,f] of flowers.entries())transformHead(f,b.points,rest,i*STRIDE,v,out,mesh,src)
 if(base.grass)growGrass(base.grass,flowers,b.points,b.steps*STEP,wind,out)
 if(base.butterfly)pollinatorPose(base,b.points,b.steps*STEP,out)
 // Bottom-up refit preserves triangle indices and leaf order. No sorting or
 // tessellation during playback. Old buffers remain valid for workers.
 for(let j=mesh[1]-8;j>=4;j-=8){
   const k=mesh[j+7]
   if(k){
     if(!mesh[k+15])continue
     if(!mesh[k+7]){
       const a=8*mesh[k+8],b=8*mesh[k+9],c=8*mesh[k+10]
       for(let i=0;i<3;i++){
         mesh[j+i]=mesh[k+i]=min(out[a+i],out[b+i],out[c+i])-.000001
         mesh[j+i+4]=mesh[k+i+4]=max(out[a+i],out[b+i],out[c+i])+.000001
       }
     }else for(let i=0;i<3;i++){
       mesh[j+i]=mesh[k+i]-.000001;mesh[j+4+i]=mesh[k+4+i]+.000001
     }
   }else{
     const right=4+mesh[j+11]*8
     for(let i=0;i<3;i++){
       mesh[j+i]=min(mesh[j+8+i],mesh[right+i]);mesh[j+i+4]=max(mesh[j+12+i],mesh[right+4+i])
     }
   }
 }
 const geometry={static:mesh,dynamic:out}
 posed.set(b,{base,steps:b.steps,wind,geometry})
 return geometry
}
