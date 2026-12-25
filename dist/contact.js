// Contact between bodies on the ground. A body is an oriented box: x, z, c and d
// (cosine and sine of its heading), w and l (half its width and length), or a disk
// with a radius. Metres.
const {abs,min,max,sqrt}=Math
// Minkowski sum, projected on both oriented boxes' axes. Return first
// contact distance for translation along the vehicle's longitudinal axis.
export function gap(a,b,limit){
 const x=b.x-a.x,z=b.z-a.z
 const C=a.c*b.c+a.d*b.d,S=a.d*b.c-a.c*b.d
 const c=abs(C),s=abs(S)
 const lateral=x*a.c-z*a.d,forward=x*a.d+z*a.c
 if(abs(lateral)>a.w+b.w*c+b.l*s)return limit
 const reach=a.l+b.l*c+b.w*s
 let near=forward-reach,far=forward+reach
 if(near>=limit||far<0)return limit
 for(let axis=0;axis<2;axis++){
   const rate=axis?C:S
   const u=axis?x*b.d+z*b.c:x*b.c-z*b.d
   const h=axis?b.l+a.w*s+a.l*c:b.w+a.w*c+a.l*s
   if(abs(rate)<1e-7){if(abs(u)>h)return limit;continue}
   const q=u/rate,t=h/abs(rate)
   near=max(near,q-t);far=min(far,q+t)
   if(near>=limit||far<max(near,0))return limit
 }
 return near
}
// Does a box touch another one, or a disk?
export function overlap(a,b){
 const x=b.x-a.x,z=b.z-a.z,u=abs(x*a.c-z*a.d),v=abs(x*a.d+z*a.c)
 if(b.radius){
   const du=max(0,u-a.w),dv=max(0,v-a.l)
   return du*du+dv*dv<b.radius*b.radius
 }
 if(u>=a.w+b.w+b.l||v>=a.l+b.l+b.w)return false
 const C=abs(a.c*b.c+a.d*b.d),S=abs(a.d*b.c-a.c*b.d)
 return u<a.w+b.w*C+b.l*S&&v<a.l+b.l*C+b.w*S&&
   abs(x*b.c-z*b.d)<b.w+a.w*C+a.l*S&&abs(x*b.d+z*b.c)<b.l+a.l*C+a.w*S
}
// Resolve a disk against an oriented box or a second disk, including the
// ambiguous case when a spawn point is already inside an obstacle.
export function separate(a,b){
 const x=a.x-b.x,z=a.z-b.z
 if(b.radius){
   const R=a.radius+b.radius,r=x*x+z*z
   if(r>=R*R)return false
   if(r<1e-12)a.x+=R+.0001
   else{const k=(R+.0001)/sqrt(r)-1;a.x+=x*k;a.z+=z*k}
   return true
 }
 const u=x*b.c-z*b.d,v=x*b.d+z*b.c
 const dx=u-max(-b.w,min(b.w,u)),dz=v-max(-b.l,min(b.l,v)),r=dx*dx+dz*dz
 if(r>=a.radius*a.radius)return false
 let sx,sz
 if(r<1e-12){
   const A=b.w-abs(u),B=b.l-abs(v)
   sx=A<B?(a.radius+A+.0001)*(u>=0?1:-1):0
   sz=A<B?0:(a.radius+B+.0001)*(v>=0?1:-1)
 }else{
   const k=(a.radius+.0001)/sqrt(r)-1;sx=dx*k;sz=dz*k
 }
 a.x+=sx*b.c+sz*b.d;a.z+=sz*b.c-sx*b.d
 return true
}
// The way round a box that lies between two places, for a disk of radius r: the
// corner that one can go straight to and that makes the shortest way, or null if
// nothing is in between.
export function around(x,z,X,Z,b,r){
 const w=b.w+r,l=b.l+r,u=(x-b.x)*b.c-(z-b.z)*b.d,v=(x-b.x)*b.d+(z-b.z)*b.c
 const U=(X-b.x)*b.c-(Z-b.z)*b.d,V=(X-b.x)*b.d+(Z-b.z)*b.c
 // Does the line from one place to the other cross the box?
 const cut=(u,v,U,V,w,l)=>{
   let lo=0,hi=1
   for(const [p,q,h] of [[u,U-u,w],[v,V-v,l]]){
     if(abs(q)<1e-9){if(abs(p)>=h)return false;continue}
     const a=(-h-p)/q,b=(h-p)/q
     lo=max(lo,min(a,b));hi=min(hi,max(a,b))
   }
   return hi-lo>1e-6
 }
 if(!cut(u,v,U,V,w,l))return null
 const W=w+.03,L=l+.03,corners=[[-W,-L],[W,-L],[W,L],[-W,L]]
 const on=corners.map(([p,q])=>cut(p,q,U,V,w,l)?Infinity:sqrt((U-p)**2+(V-q)**2))
 // From a corner that does not see the other place yet one goes on to the next.
 const side=[2*W,2*L,2*W,2*L],rest=on.map((d,i)=>min(d,on[(i+1)%4]+side[i],on[(i+3)%4]+side[(i+3)%4],on[(i+2)%4]+2*W+2*L))
 let best=Infinity,at=null
 for(const [i,[p,q]] of corners.entries()){
   const d=sqrt((p-u)**2+(q-v)**2)+rest[i]
   if(d<best&&!cut(u,v,p,q,b.w+.6*r,b.l+.6*r)){best=d;at=[b.x+p*b.c+q*b.d,b.z-p*b.d+q*b.c]}
 }
 return at
}
