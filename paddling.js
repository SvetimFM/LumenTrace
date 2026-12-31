// A bird steers towards a moving feeding site. Propulsion, drag and
// avoidance change its path. The site is not a prescribed body pose.
// Keep short overlapping integrations so large seeks and reverse play
// have bounded cost. All time indices here are on the world clock.
const {atan2,cos,floor,hypot,max,min,PI,sin,sqrt}=Math
// x, z, dx/dt, dz/dt, heading, alarm
export const SWIM=6
const HZ=8,SPAN=8*HZ,LEAD=4*HZ,MIX=6*HZ,N=SWIM,TAU=2*PI
const smooth=t=>t*t*(3-2*t)
const near=a=>a-TAU*Math.round(a/TAU)
export function paddling(count,long,r,speed,goal){
 const W=N*count,keep=min(.89*long,.78*r*sqrt(PI/count))
 const supply=new Float64Array(3),force=new Float64Array(2*count)
 const sets=[],blend=new Float64Array(W),four=new Float64Array(W*4)
 let clock=0

 // Masses in a group are alike. Split contact corrections equally.
 function fit(p,k){
   for(let pass=0;pass<12;pass++){
     let peak=0
     for(let i=k;i<k+W;i+=N){
       for(let j=k;j<i;j+=N){
         const x=p[i]-p[j],z=p[i+1]-p[j+1],d2=x*x+z*z
         if(d2>=keep*keep)continue
         const d=sqrt(d2),f=.5*(keep-d)/(d||1)
         const u=(d?x:1)*f,v=z*f
         p[i]+=u;p[i+1]+=v;p[j]-=u;p[j+1]-=v
         peak=max(peak,keep-d)
       }
       const d=hypot(p[i],p[i+1])
       if(d>r){p[i]*=r/d;p[i+1]*=r/d;peak=max(peak,d-r)}
     }
     if(peak<1e-6*keep)break
   }
 }

 function step(p,k,t,list,previous){
   for(let h=0,i=k;h<count;h++,i+=N){
     goal(h,t,list,supply)
     const x=supply[0],z=supply[1]
     p[i+5]=supply[2]
     if(!k){
       p[i]=x;p[i+1]=z
       goal(h,t-.08,list,supply)
       const vx=(x-supply[0])/.08,vz=(z-supply[1])/.08,cap=min(1,speed/(hypot(vx,vz)||1))
       p[i+2]=vx*cap;p[i+3]=vz*cap
       p[i+4]=atan2(p[i+2],p[i+3])
     }else{
       const j=i-W
       const tx=p[j+2],tz=p[j+3]
       const px=previous[2*h],pz=previous[2*h+1]
       const vx=(x-px)*HZ+2.4*(px-p[j]),vz=(z-pz)*HZ+2.4*(pz-p[j+1])
       const cap=min(1,(2.5*speed+1.85*p[i+5])/(hypot(vx,vz)||1))
       force[2*h]=4.3*(cap*vx-tx)
       force[2*h+1]=4.3*(cap*vz-tz)
     }
     previous[2*h]=x;previous[2*h+1]=z
   }
   if(k){
     // Relative motion extrapolated less than a stroke. Neighbours
     // match some of their speed and steer round a passing body.
     for(let i=k-W,a=0;i<k;i+=N,a+=2)for(let j=k-W,b=0;j<i;j+=N,b+=2){
       const dx=p[i]-p[j],dz=p[i+1]-p[j+1]
       const d2=dx*dx+dz*dz
       if(d2>16*keep*keep)continue
       const u=p[i+2]-p[j+2],v=p[i+3]-p[j+3]
       const w=max(0,min(.5,-(dx*u+dz*v)/(.025+u*u+v*v)))
       const x=dx+w*u,z=dz+w*v,d=hypot(x,z)
       const follow=.5*(1-d2/(16*keep*keep))**2
       const away=7.5*max(0,1.33*keep-d)**2/(keep*(d+.12*keep))
       const fx=x*away-follow*u,fz=z*away-follow*v
       force[a]+=fx;force[a+1]+=fz;force[b]-=fx;force[b+1]-=fz
     }
     for(let i=k,a=0;i<k+W;i+=N,a+=2){
       const j=i-W,fx=force[a],fz=force[a+1]
       const dt=min(1,(4+6*p[i+5])/(hypot(fx,fz)||1))/HZ
       p[i]=p[j]+(p[j+2]+fx*dt)/HZ
       p[i+1]=p[j+1]+(p[j+3]+fz*dt)/HZ
     }
   }
   fit(p,k)
   if(k)for(let i=k;i<k+W;i+=N){
     const j=i-W,u=p[i+2]=(p[i]-p[j])*HZ,v=p[i+3]=(p[i+1]-p[j+1])*HZ
     const turn=near(atan2(u,v)-p[j+4]),rate=(2.7+1.7*p[i+5])/HZ
     p[i+4]=p[j+4]+max(-rate,min(rate,turn*min(1,8*hypot(u,v))))
   }
 }

 function epoch(n){
   let e=sets.find(v=>v.n===n)
   if(!e){
     if(sets.length===3)e=sets.reduce((a,b)=>b.use<a.use?b:a)
     else sets.push(e={previous:new Float64Array(2*count),p:new Float64Array(W*(LEAD+SPAN+MIX))})
     e.n=n;e.first=n*SPAN-LEAD;e.done=0
   }
   e.use=++clock
   return e
 }
 function path(n,k,list){
   const e=epoch(n)
   while(e.first+e.done<=k){
     step(e.p,e.done*W,(e.first+e.done)/HZ,list,e.previous)
     e.done++
   }
   return e
 }
 // Interpolate angles on the circle, continuously through a cut at pi.
 function angle(a,b,i,j,m,h){
   let q=near(a.p[i-m*W+h]-b.p[j-m*W+h])
   for(let n=1-m;n<=0;n++)q+=near(a.p[i+n*W+h]-b.p[j+n*W+h]-q)
   return q
 }
 // When two plausible histories place neighbours on opposite
 // sides of one another, mixing xy would drive one through the other.
 // Interpolate their bearing around the common centre instead. Read
 // the phase differences in time order so ±pi is not a discontinuity.
 function apart(a,b,i,j,m,h,l){
   let q=0
   for(let n=-m;n<=0;n++){
     const u=i+n*W,v=j+n*W
     const x=a.p[u+h]-a.p[u+l],z=a.p[u+h+1]-a.p[u+l+1]
     const dx=b.p[v+h]-b.p[v+l],dz=b.p[v+h+1]-b.p[v+l+1]
     q+=near(atan2(x*dz-z*dx,x*dx+z*dz)-q)
   }
   return q
 }
 function sample(k,list,at){
   const n=floor(k/SPAN),m=k-n*SPAN,a=path(n,k,list),i=(k-a.first)*W
   if(m>=MIX){four.set(a.p.subarray(i,i+W),at);return}
   const b=path(n-1,k,list),j=(k-b.first)*W,f=smooth(m/MIX)
   for(let h=0;h<W;h++){
     const d=a.p[i+h]-b.p[j+h]
     four[at+h]=b.p[j+h]+f*(h%N===4?angle(a,b,i,j,m,h):d)
   }
   for(let h=0;h<W;h+=N)for(let l=0;l<h;l+=N){
     const x=four[at+h]-four[at+l],z=four[at+h+1]-four[at+l+1],d=hypot(x,z)
     if(d>=2*keep)continue
     const dx=b.p[j+h]-b.p[j+l],dz=b.p[j+h+1]-b.p[j+l+1]
     const phase=atan2(dx,dz)+f*apart(a,b,i,j,m,h,l)
     const grow=1-smooth(max(0,d/keep-1))
     const u=.5*grow*(max(keep,d)*sin(phase)-x),v=.5*grow*(max(keep,d)*cos(phase)-z)
     four[at+h]+=u;four[at+h+1]+=v;four[at+l]-=u;four[at+l+1]-=v
   }
   fit(four,at)
 }
 // Retain a few recent knots for the camera, sound and wake queries.
 // An appended cue only invalidates its own future. Values, rather than
 // list identities, matter on replay and when changing district origins.
 const slots=32,knots=Array.from({length:slots},()=>({k:NaN,p:new Float64Array(W)}))
 const remembered=[]
 function hear(list){
   let i=0
   while(i<list.length&&i<remembered.length){
     const a=list[i],b=remembered[i]
     if(a.time!==b.time||a.loud!==b.loud||a.travels!==b.travels||
         a.at[0]!==b.x||a.at[2]!==b.z)break
     i++
   }
   if(i===list.length&&i===remembered.length)return
   let at=Infinity
   for(let j=i;j<remembered.length;j++)at=min(at,remembered[j].time)
   remembered.length=i
   for(;i<list.length;i++){
     const e=list[i]
     at=min(at,e.time)
     remembered.push({time:e.time,loud:e.loud,travels:e.travels,x:e.at[0],z:e.at[2]})
   }
   for(const e of sets)if(e.first+e.done>at*HZ)e.done=0
   for(const q of knots)if(q.k>=at*HZ)q.k=NaN
 }

 // A causal cubic B-spline. Velocity is its derivative. In particular
 // a disturbance can never change the picture before it is heard.
 return (time,list)=>{
   const t=time*HZ,k=floor(t),x=t-k,w=1-x
   hear(list)
   for(let h=0;h<4;h++){
     const i=k-3+h,q=knots[i&(slots-1)]
     if(q.k===i)four.set(q.p,h*W)
     else{
       sample(i,list,h*W)
       q.k=i;q.p.set(four.subarray(h*W,(h+1)*W))
     }
   }
   const a=w*w*w/6,b=(3*x*x*x-6*x*x+4)/6,c=(3*w*w*w-6*w*w+4)/6,d=x*x*x/6
   const f=-w*w*.5,g=(3*x-4)*x*.5,h=(4-3*w)*w*.5,j=x*x*.5
   for(let i=0;i<W;i+=N){
     for(let r=i;r<i+2;r++){
       const A=four[r],B=four[r+W],C=four[r+2*W],D=four[r+3*W]
       blend[r]=A*a+B*b+C*c+D*d
       blend[r+2]=HZ*(A*f+B*g+C*h+D*j)
     }
     const y=i+4,z=i+5,q=four[y+W]
     blend[y]=q+a*near(four[y]-q)+c*near(four[y+2*W]-q)+d*near(four[y+3*W]-q)
     blend[z]=a*four[z]+b*four[z+W]+c*four[z+2*W]+d*four[z+3*W]
   }
   return blend
 }
}
