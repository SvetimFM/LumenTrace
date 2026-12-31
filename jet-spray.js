// Resolve the core and the large drops of a street fountain. The
// continuous, subpixel mist stays in jetDepth, even at a distance.
import {gravity as g,slotRadius,spoutReach} from './nozzle.js?v=a24778a34563'
import {streetHeat,scaleOf,fountains} from './street-heat.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {packNormal,filmFacet} from './skin-words.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'

const {PI,sin,cos,hypot,min,max,sqrt,cbrt,exp,log,round,floor,ceil}=Math
const water=200+substanceId('ice'),rho=1000,tension=.072
// A steady opening, Q = area * speed. Start the capillary disturbance
// at 3% of the outlet radius. Use the fastest growing inviscid mode of
// a cylindrical jet at launch. The column slows and widens on the way
// up, so this is an estimate of where the first necks pinch off.
export function column(p){
 const k=scaleOf(p.r),single=p.r.does?.spout,count=single?1:8
 const start=single?spoutReach*k:slotRadius*fountains.jet.wide*k
 const along=-(single?1:.78)*start/p.flight,up=.5*g*p.flight
 const speed=hypot(along,up),flux=p.rate*2*PI*p.height2/(count*rho)
 const radius=sqrt(flux/(PI*speed)),period=9.02*radius/speed
 const gain=.343*sqrt(tension/(rho*radius**3))
 const split=min(p.flight,-log(.03)/gain),drop=cbrt(.75*flux*period/PI)
 return {start,along,up,speed,count,flux,radius,period,gain,split,drop}
}
const sides=5,steps=7,N=sides*(steps+1)
const xyz=new Float64Array(3*N),normals=new Uint32Array(N)
const air=new Uint8Array(N),depth=new Uint8Array(N),word=new Float64Array(16)
function tube(p,c,X,Z,wind,now,phase,room,part){
 const {start,along,up,speed,split,gain,period,radius}=c
 const end=min(split,p.old),span=end-p.young
 if(span*speed<.0003||room<2*sides)return 0
 const n=min(ceil(span/split*steps),floor(room/(2*sides)))
 for(let j=0;j<=n;j++){
   const t=p.young+span*j/n,d=start+along*t,bend=.085*wind*t
   const x=p.x+X*d+t*bend,y=p.y+.5*g*t*(p.flight-t),z=p.z+Z*d-.36*t*bend
   const u=X*along+2*bend+p.driftSpeed,v=up-g*t,w=Z*along-.36*(2*bend+p.driftSpeed),h=hypot(u,w)||1e-9,V=hypot(h,v)
   const growth=exp(gain*(t-split)),crest=2*PI*((now-t)/period+phase)
   const r=radius*sqrt(speed/V)*(1+.36*growth*sin(crest))
   for(let i=0;i<sides;i++){
     const k=j*sides+i,a=i*(2*PI/sides),A=cos(a),B=sin(a)
     const l=(A*w-B*u*v/V)/h,m=B*h/V,b=(-A*u-B*w*v/V)/h
     xyz[3*k]=x+r*l;xyz[3*k+1]=y+r*m;xyz[3*k+2]=z+r*b
     normals[k]=packNormal(l,m,b)
     air[k]=16*round(15-6*growth)+round(1+5*growth)
     depth[k]=min(255,round(255*r/.003))
   }
 }
 for(let j=0;j<n;j++)for(let i=0;i<sides;i++){
   const a=j*sides+i,b=j*sides+(i+1)%sides
   filmFacet(word,xyz,normals,air,depth,a,b,a+sides);part(word)
   filmFacet(word,xyz,normals,air,depth,b,b+sides,a+sides);part(word)
 }
 return n*2*sides
}
function stream(p,c,i,wind,now,ppm,room,part){
 const {count,start,along,up,split,period,drop}=c
 const angle=count===1?PI/2-p.r.turn[0]:i*PI/4,X=cos(angle),Z=sin(angle)
 const id=p.r.id,phase=lotSeed(id,i,0,77)/2**32
 const used=tube(p,c,X,Z,wind,now,phase,room,part)
 room-=used
 if(p.old<=split||room<1)return
 // Thin a time-stationary sequence of launches, never a list indexed
 // from the advancing head of the pulse. At any detail level each
 // retained drop has the same birth time, volume and trajectory.
 const stride=2**max(0,ceil(Math.log2((p.flight-split)/(room*period))))
 const first=ceil(((now-p.old)/period-phase)/stride)*stride
 for(let j=first;room>0&&j<now/period+1;j+=stride){
   const t=now-(j+phase)*period,dt=t-split
   if(t<=p.young||dt<0)break
   if(t>p.old)continue
   const seed=lotSeed(id,i,j,43)
   const spread=.167*sqrt((seed&65535)/65536),yaw=(seed>>>16)*(2*PI/65536)
   const dx=spread*cos(yaw),dz=spread*sin(yaw)
   const bend=.085*wind*t,d=start+along*t
   const x=p.x+X*d+t*bend+dx*dt,y=p.y+.5*g*t*(p.flight-t),z=p.z+Z*d-.36*t*bend+dz*dt
   const u=X*along+2*bend+p.driftSpeed+dx,v=up-g*t,w=Z*along-.36*(2*bend+p.driftSpeed)+dz
   const h=hypot(u,w)||1e-9,V=hypot(h,v)
   const stretch=1+1.43*exp(-18*dt),a=drop/sqrt(stretch)
   if(a*ppm<.21)continue
   part([x,y,z,9,a,a,drop*stretch,w/h,u/h,.72,water,-7,u,w,-v/V,h/V])
   room--
 }
}
export function drawJets(s,scale,room,part){
 if(room<1)return
 const [x,y,z]=s.target
 for(const p of streetHeat(s).air){
   if(p.r.what!=='fountain:jet'||!(p.old>p.young))continue
   const c=column(p),ppm=scale/max(.1,hypot(x-p.x,y-p.y,z-p.z)-c.start)
   if(c.drop*ppm<.21)continue
   const limit=floor(room/c.count)
   if(limit<1)continue
   for(let i=0;i<c.count;i++)stream(p,c,i,p.wind,s.time??0,ppm,limit,q=>{part(q);room--})
 }
}
