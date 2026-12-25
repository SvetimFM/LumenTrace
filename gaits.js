// How four legs go. One law for all of them: animals of any size that go at the same
// Froude number v²/gh go alike (Alexander and Jayes 1983, J. Zool. 201:135). It gives the
// length of a stride, how long a foot stays down, and when a walk becomes a trot and a
// trot a gallop.
//
// Where a foot stands is a matter of the way, not of the clock: every print has its place
// on the path. So no foot slides, a seek finds the same prints, and whoever stops has
// all four feet below the body, because no print lies before the start or after the end.
const {abs,atan2,cos,floor,hypot,max,min,PI,sin,sqrt}=Math,G=9.81
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
export const feet=['LH','LF','RH','RF']
// h: how high the hips are.
export const froude=(v,h)=>v*v/(G*h)
export const strideOf=(v,h)=>2.4*h*max(.012,froude(v,h))**.34
// No foot stays down for longer than the leg can reach.
export const dutyOf=(v,h)=>min(1.05*h/strideOf(v,h),max(.18,min(.74,.52*max(.02,froude(v,h))**-.14-.1*smooth((froude(v,h)-2)/3))))
// The speed at which a gait ends. Horses small and large begin to trot at .35 (Griffin et al.
// 2004, J. Exp. Biol. 207:4215), and most animals gallop from between 2 and 3 on.
export const speedAt=(f,h)=>sqrt(f*G*h)
export const gaitOf=(v,h,heavy=false)=>{const f=froude(v,h);return heavy||f<.35?'walk':f<2.5?'trot':'gallop'}
// When each foot comes down, as a share of a stride after the left hind foot. An elephant
// keeps the order of its walk at any speed (Hutchinson et al. 2003, Nature 422:493).
export function lags(v,h,heavy,out=[0,0,0,0]){
 const f=froude(v,h),t=heavy?0:smooth((f-.3)/.1),g=heavy?0:smooth((f-2.2)/.7)
 out[0]=0
 out[1]=(.25+.25*t)*(1-g)+.62*g
 out[2]=.5*(1-g)+.12*g
 out[3]=(.75+.25*t)*(1-g)+.5*g
 return out
}

// --- a way ------------------------------------------------------------------------
// From one place and heading to another in one smooth bend. at(s) writes x, z, heading.
// most: how far it may swing out where it has to turn round.
export function wayOf(x,z,h,X,Z,H,n=24,most=1e9){
 const d=hypot(X-x,Z-z),line=atan2(X-x,Z-z),swing=a=>min(.42*d,most+.42*d*max(0,cos(a-line))),k=swing(h),K=swing(H),p=[[x,z],[x+k*sin(h),z+k*cos(h)],[X-K*sin(H),Z-K*cos(H)],[X,Z]],T=new Float64Array(3*(n+1))
 for(let i=0,s=0;i<=n;i++){
   const t=i/n,a=(1-t)**3,b=3*t*(1-t)**2,c=3*t*t*(1-t),e=t**3,j=3*i
   T[j]=a*p[0][0]+b*p[1][0]+c*p[2][0]+e*p[3][0];T[j+1]=a*p[0][1]+b*p[1][1]+c*p[2][1]+e*p[3][1]
   if(i)s+=hypot(T[j]-T[j-3],T[j+1]-T[j-2])
   T[j+2]=s
 }
 const long=T[3*n+2]
 return {long,from:h,to:H,at(s,out){
   s=max(0,min(long,s))
   let lo=0,hi=n
   while(hi-lo>1){const m=lo+hi>>1;if(T[3*m+2]<=s)lo=m;else hi=m}
   const j=3*lo,l=T[j+5]-T[j+2]||1,f=(s-T[j+2])/l
   out[0]=T[j]+f*(T[j+3]-T[j]);out[1]=T[j+1]+f*(T[j+4]-T[j+1])
   // The heading runs smoothly from piece to piece.
   const here=atan2(T[j+3]-T[j],T[j+4]-T[j+1]),m=f<.5?max(0,lo-1):min(n-1,lo+1),q=3*m,there=m===lo?(f<.5?h:H):atan2(T[q+3]-T[q],T[q+4]-T[q+1])
   let d=there-here;d-=2*PI*Math.round(d/(2*PI))
   out[2]=here+d*abs(f-.5)
   return out
 }}
}
// A circle that has no end, for whoever only wants to see it go. r<0: to the left.
export const ringOf=(x,z,r)=>({long:1e9,from:0,to:0,at(s,out){const a=s/r;out[0]=x-r*cos(a)+r;out[1]=z+r*sin(a);out[2]=a;return out}})
// How far one is on a way of a length after t seconds, and how fast: it takes a stride and
// a half to get going, and as much to stop.
export function onWay(long,v,L,t,out){
 const ramp=min(long/2,1.4*L),T0=2*ramp/v,T1=(long-2*ramp)/v,T=2*T0+T1
 if(t<=0){out[0]=0;out[1]=0}
 else if(t>=T){out[0]=long;out[1]=0}
 else if(t<T0){out[0]=ramp*(t/T0)**2;out[1]=v*t/T0}
 else if(t<T0+T1){out[0]=ramp+v*(t-T0);out[1]=v}
 else{const u=T-t;out[0]=long-ramp*(u/T0)**2;out[1]=v*u/T0}
 return T
}
const P=[0,0,0]
// One foot: where it is. side and ahead: its place below the body that stands. Returns how
// far it is through its flight, or -1 while it stands. out: x, lift (0 to 1), z, heading.
export function footOn(way,s,L,lag,duty,side,ahead,out){
 const u=s/L-lag,k=floor(u),f=u-k,middle=(k+lag+duty/2)*L
 const print=(m,o)=>{way.at(m,P);o[0]=P[0]+side*cos(P[2])+ahead*sin(P[2]);o[2]=P[1]-side*sin(P[2])+ahead*cos(P[2]);o[3]=P[2]}
 print(middle,out);out[1]=0
 if(f<duty)return -1
 const x=out[0],z=out[2],h=out[3],w=(f-duty)/(1-duty),q=smooth(w)
 print(middle+L,out)
 const far=hypot(out[0]-x,out[2]-z)
 let d=out[3]-h;d-=2*PI*Math.round(d/(2*PI))
 out[0]=x+(out[0]-x)*q;out[2]=z+(out[2]-z)*q;out[3]=h+d*q
 out[1]=sin(PI*w**.85)*min(1,far/(.35*L))
 return w
}
