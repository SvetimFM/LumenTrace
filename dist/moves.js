// How a camera moves: with weight. Every way has a jerk that is bounded by its own
// length and time (Flash and Hogan 1985: the smoothest way from rest to rest), a hand
// adds what a shoulder and a breath add, and a point of the world is held where the
// frame wants it. Metres, seconds, radians. No state: the same time gives the same pose.
const {max,min,abs,sin,cos,atan,atan2,hypot,sqrt,PI}=Math
export const clamp01=x=>max(0,min(1,x))
// From rest to rest with the least jerk: 60 d/T³ at its highest.
export const smooth=u=>{u=clamp01(u);return u*u*u*(10+u*(6*u-15))}
// The speed of a move that takes the share `a` of its time to start, and `b` to stop. A
// cut may fall into a move: with a = 0 the camera is already under way in the first frame.
export function cruise(u,a=0,b=0){
 u=clamp01(u)
 const v=1/(1-(a+b)/2)
 // The way under a ramp of speed that is itself smooth: the integral of smooth().
 const ramp=x=>x*x*x*x*(2.5+x*(x-3))
 if(a&&u<a)return v*a*ramp(u/a)
 if(b&&u>1-b)return 1-v*b*ramp((1-u)/b)
 return v*(u-a/2)
}
export const mix=(a,b,t)=>Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*t):a+(b-a)*t

// Half of what a lens sees, as tangents across and up (filmScale in world.js: the long side
// of the film decides, whatever is cut from it).
export function field(lens,aspect){
 const k=max(max(aspect,1)/36,min(aspect,1)/24)*lens*2
 return [aspect/k,1/k]
}
// Where to look from `eye` so that a point falls on x, y of the frame (0..1 from its upper
// left corner). The horizon stays level.
export function aimAt(eye,point,[x,y],lens,aspect){
 const [h,v]=field(lens,aspect),X=(2*x-1)*h,Y=(1-2*y)*v
 const dx=point[0]-eye[0],dy=point[1]-eye[1],dz=point[2]-eye[2],r=hypot(dx,dz)||1e-9
 const k=X/sqrt(1+Y*Y),s=max(-1,min(1,k*sqrt((r*r+dy*dy)/(1+k*k))/r))
 return {yaw:atan2(dx,dz)-Math.asin(s),pitch:atan(Y)-atan2(dy,r*sqrt(1-s*s))}
}
export function axisOf({yaw,pitch}){const t=cos(pitch);return [sin(yaw)*t,-sin(pitch),cos(yaw)*t]}
export function project(eye,look,point,lens,aspect){
 const [h,v]=field(lens,aspect),c=cos(look.yaw),b=sin(look.yaw),t=cos(look.pitch),u=sin(look.pitch)
 const x=point[0]-eye[0],y=point[1]-eye[1],z=point[2]-eye[2]
 const depth=x*b*t-y*u+z*c*t
 return {depth,x:.5+(x*c-z*b)/depth/h/2,y:.5-(x*b*u+y*t+z*c*u)/depth/v/2}
}

// A steady line through what somebody walks: the polynomial of so high a degree that lies
// closest to the samples, in the time -1..1 of the shot. Steps and stumbles stay outside.
export function fit(samples,degree=3){
 const n=samples.length,m=degree+1,A=Array.from({length:m},()=>new Float64Array(m+1))
 for(let i=0;i<n;i++){
   const t=n>1?2*i/(n-1)-1:0
   for(let j=0;j<m;j++){for(let k=0;k<m;k++)A[j][k]+=t**(j+k);A[j][m]+=samples[i]*t**j}
 }
 for(let j=0;j<m;j++)A[j][j]+=1e-9
 for(let j=0;j<m;j++){
   let p=j;for(let k=j+1;k<m;k++)if(abs(A[k][j])>abs(A[p][j]))p=k
   ;[A[j],A[p]]=[A[p],A[j]]
   for(let k=0;k<m;k++)if(k!==j){const f=A[k][j]/A[j][j];for(let l=j;l<=m;l++)A[k][l]-=f*A[j][l]}
 }
 return A.map((r,j)=>r[m]/r[j])
}
export const along=(poly,u)=>{const t=2*u-1;let v=0;for(let i=poly.length-1;i>=0;i--)v=v*t+poly[i];return v}

// Breath and shoulder. A few slow swings that never meet again, in metres and radians for
// strength 1: about 1 cm and 0.2 degrees, as measured for a camera that somebody holds.
const swings=[[.23,1],[.61,.42],[1.07,.16]]
const sway=(t,k)=>swings.reduce((s,[f,a],i)=>s+a*sin(2*PI*f*t+k*2.399+i*1.7),0)/1.2
export const hand=(t,seed,much=1)=>({
 at:[.008,.006,.008].map((a,i)=>much*a*sway(t,seed+i*7.3)),
 yaw:much*.0032*sway(t*.9,seed+31),pitch:much*.0024*sway(t*.95,seed+47)
})
