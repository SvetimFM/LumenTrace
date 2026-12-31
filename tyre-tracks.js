// The passage of one vehicle. Rendering and grip use the same contact
// points, even on a bend, at a stop and after a change of vehicle.
import {tyrePatch,vehicles} from './vehicles.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {stroke,bladeLoad} from './rowing.js?v=a24778a34563'
const {min,max,hypot,cos,sin}=Math
export const TREAD=0,WAKE=2
// Three seconds of motion, at every other solver tick. Every checkpoint
// carries its own past, including after a seek, a worker transfer or an edit.
// Each coordinate is absolute at 1/16 m, modulo 16 m. At most 3.9 m a tick
// means the nearer alias is always the right one. Errors do not accumulate.
export const samples=12,trailBytes=2*samples+1
// Hulls and tyres in snow leave a longer record. The ordinary slot
// indexes a ten-second ring at the end of the same checkpoint.
export const longSamples=40,longBytes=1+2*longSamples
const extended=255
export const longOffset=(trail,k)=>trail[k]===extended?trail[k+1]+256*trail[k+2]+65536*trail[k+3]:0
export function resizeTrail(trail,k,at,old,tick){
 const before=old&&longOffset(old,k)
 if(!old)trail[at||k]=0
 else if(before&&at)trail.set(old.subarray(before,before+longBytes),at)
 else if(before||at){
   // When snow starts or thaws, the recent wet tracks continue
   // through the size change. Index by the absolute solver tick.
   const from=before||k,to=at||k,last=Math.floor((tick-1)/2)
   const n=trail[to]=min(samples,old[from])
   for(let i=last;i>last-n;i--){
     const src=from+1+2*(i%(before?longSamples:samples))
     const dst=to+1+2*(i%(at?longSamples:samples))
     trail[dst]=old[src];trail[dst+1]=old[src+1]
   }
 }
 if(at){trail[k]=extended;trail[k+1]=at;trail[k+2]=at>>>8;trail[k+3]=at>>>16}
}
export function trailOf(a,time,visit){
 const step=a.step,trail=step?.trail
 if(!trail||!a.car)return
 const start=a.id*trailBytes,extra=longOffset(trail,start),k=extra||start
 const count=trail[k],capacity=extra?longSamples:samples,last=Math.floor((step.time??time)*4)
 // Decode relative to the last solved tick, not an extrapolated pose.
 let x=Math.round(step.p[a.i+1]*16),z=Math.round(step.p[a.i+2]*16)
 for(let n=0;n<count;n++){
   const t=last-n,j=k+1+t%capacity*2
   x+=((trail[j]-x+128)&255)-128;z+=((trail[j+1]-z+128)&255)-128
   visit(x/16,z/16,time-t/4)
 }
}

const tyres=new WeakMap()
export function rearOf(a){
 const row=vehicles[a.kind]??a.row
 if(!row)return fallback
 if(!row.wheel||row.plan==='air'||row.plan==='tram')return null
 let rear=tyres.get(row)
 if(!rear){
   const axle=row.axles?.at(-1)??[row.front-row.base,0]
   rear={...tyrePatch(row,axle),at:axle[0],length:row.long}
   tyres.set(row,rear)
 }
 return rear
}
const fallback={half:.1,out:.78,at:-1.36,length:4.4}
export const roadY=a=>(a.lift??a.y??0)+(a.bridge?.04:0)

// The two ends of adjacent spans have to agree, even through a bend.
// Use centred tangents on the path. Reuse the last heading at a stop.
const X=new Float64Array(longSamples+1),Z=X.slice(),T=X.slice(),held=X.slice()
// Integrate the immersed blade, independently of which parts of a crew
// are visible. Its displacement relative to the water includes the
// forward motion of the boat. A blade resting in the water does no work.
const startBlade={},endBlade={},load={}
function bladeWash(row,way,i,path,c,d,dx,dz,age,elapsed,reach,emit,a,y){
 const n=Math.ceil(path/.24),dt=elapsed/n
 let p=startBlade,q=endBlade
 for(let k=0;k<=n;k++){
   const f=k/n
   stroke(row,way+f*path,p)
   const u=dx+f*(d-dx),v=dz+f*(c-dz),scale=1/max(.001,hypot(u,v))
   p.x=X[i]+f*(X[i-1]-X[i])+scale*(p.tipU*v+p.tipV*u)
   p.z=Z[i]+f*(Z[i-1]-Z[i])+scale*(p.tipV*v-p.tipU*u)
   p.axisX=scale*(p.du*v+p.dv*u)
   p.axisZ=scale*(p.dv*v-p.du*u)
   if(k&&(q.wet||p.wet)){
     bladeLoad(q,p,dt,load)
     const force=reach*min(.72,.86*Math.sqrt(load.work))
     if(force>.002){
       // Follow one material station across the interval. Moving
       // the waterline alone must not pull the oar sideways.
       const r=load.centre,bx=q.x-r*q.axisX,bz=q.z-r*q.axisZ
       const x=p.x-r*p.axisX-bx,z=p.z-r*p.axisZ-bz,len=hypot(x,z),inv=1/max(.001,len)
       emit(bx,y,bz,x*inv,z*inv,len,1,.19,age-(k-1)*dt,dt,force,WAKE,a)
     }
   }
   const old=p;p=q;q=old
 }
}
export function carried(a,s,boat,reach,emit,short=false){
 const rear=boat?null:rearOf(a)
 if(!boat&&!rear)return
 let n=1
 X[0]=a.x;Z[0]=a.z;T[0]=held[0]=0
 trailOf(a,s.time,(x,z,t)=>{
   if(t<=.001||n>=X.length||short&&t>=3)return
   // The checkpoint is quantised. A stationary wheel leaves one imprint.
   if((X[n-1]-x)**2+(Z[n-1]-z)**2<.004){held[n-1]=t;return}
   X[n]=x;Z[n]=z;T[n]=held[n]=t;n++
 })
 const row=vehicles[a.kind]??a.row,ground=s.ground?.y&&!a.bridge&&!boat?s.ground:null
 const high=roadY(a),alt=ground?heightAt(ground,a.x,a.z):0
 let d=sin(a.angle??0),c=cos(a.angle??0),y=high
 const side=boat?0:rear.out,along=boat?-.42*row.long:rear.at
 // Hull rows specify relative wake energy. Slopes scale with amplitude.
 const strength=reach*(boat?Math.sqrt(row.wake??1):min(1,.5+3.7*rear.half))
 let way=a.way??a.travel
 // During a stop the weight is still on the wheels. Keep the contact
 // patch fresh without rejuvenating the approach or weakening old waves.
 if(!boat&&(n===1||held[0]>0))for(let w=-side;w<=side;w+=side?2*side:1){
   emit(X[0]+(along-.06)*d+w*c,y,Z[0]+(along-.06)*c-w*d,d,c,.12,0,rear.half,0,0,strength,TREAD,a)
 }
 for(let i=1;i<n;i++){
   const j=i-1,l=min(i+1,n-1),u=X[j]-X[l],v=Z[j]-Z[l]
   const h=hypot(u,v),sign=u*d+v*c<0?-1:1
   // Blend over one wheelbase at most. At low speeds this suppresses
   // rotations caused by rounding the checkpoint positions to 1/16 m.
   const blend=min(1,h*.76),p=d*(1-blend)+sign*blend*u/max(.001,h),q=c*(1-blend)+sign*blend*v/max(.001,h)
   const norm=max(.001,hypot(p,q)),dx=p/norm,dz=q/norm
   const next=ground?high+heightAt(ground,X[i],Z[i])-alt:high
   const x=X[j]+along*d,z=Z[j]+along*c,x1=X[i]+along*dx,z1=Z[i]+along*dz
   if(boat){
     // Water displaced by the bow and drawn in behind the transom.
     // The two disturbances travel independently of the hull. Keep
     // the stern's actual path too, for the wash between samples.
     const path=hypot(X[i]-X[j],Z[i]-Z[j]),elapsed=T[i]-held[j],speed=path/elapsed
     const radius=min(1.05,max(.24,.29*row.wide))
     const age=T[i],length=hypot(x-x1,z-z1),spacer=.79*row.long
     const force=strength*min(1,speed/3)*min(1,path/.6)
     const inv=1/max(.001,length)
     emit(x1,y,z1,(x-x1)*inv,(z-z1)*inv,length,1,radius,age,elapsed,force,WAKE,a)
     emit(x1+spacer*dx,y,z1+spacer*dz,0,0,0,-.72,radius,age,0,force,WAKE,a)
     if(row.oar&&Number.isFinite(way)){
       way-=path
       if(elapsed>0&&age<9.75)bladeWash(row,way,i,path,c,d,dx,dz,age,elapsed,reach,emit,a,y)
     }
   }else{
     for(let w=-side;w<=side;w+=side?2*side:1){
       const ax=x+w*c,az=z-w*d,bx=x1+w*dz-ax,bz=z1-w*dx-az,len=hypot(bx,bz)
       if(len>.005)emit(ax,y,az,bx/len,bz/len,len,next-y,rear.half,held[j],T[i]-held[j],strength,TREAD,a)
     }
   }
   d=dx;c=dz;y=next
 }
}

// Recovery of the water film. The first look and the worker read the
// same rut, with the same half-width, age along its length and pressure.
export const refill=rain=>.62+min(2,rain*.08)
export function cleared(line,k,x,y,z,rate,packed=false){
 const a=x-line[k],b=z-line[k+2],c=line[k+3],d=line[k+4],len=line[k+5]
 const along=max(0,min(len,a*c+b*d)),share=along/len
 if(Math.abs(y-line[k+1]-share*line[k+6])>.2)return 0
 const r=line[k+7],distance=(a-along*c)**2+(b-along*d)**2
 if(distance>=1.69*r*r)return 0
 const v=min(1,(1.3-Math.sqrt(distance)/r)/.6)
 const age=line[k+8]+share*line[k+9]
 const load=line[k+10]*v*v*(3-2*v)
 if(!packed)return load*Math.exp(-age*rate)
 // Snow retains a depression after the water in it would have
 // refilled. This is the zero-pixel-width limit of contact.wgsl.
 const t=max(0,min(1,(age/9.75-.68)/.32))
 return load*(1-t*t*(3-2*t))
}

// One tick sees only the passages of the previous tick. No dependence
// on camera range, array order or the choice of who drives first. Each
// thread reuses its own scratch and holds no state across a seek.
const cell=v=>Math.floor(v/6),bucket=(i,j)=>(i&127)+128*(j&127)
const head=new Uint32Array(128*128)
let lines=new Float32Array(65536),links=new Uint32Array(16384),n=0,j=0
function keep(x,y,z,c,d,length,rise,half,age,duration,load,kind,a){
 if(n+12>lines.length){
   const more=new Float32Array(2*lines.length)
   more.set(lines);lines=more
 }
 lines[n]=x;lines[n+1]=y;lines[n+2]=z;lines[n+3]=c;lines[n+4]=d;lines[n+5]=length;lines[n+6]=rise
 lines[n+7]=half;lines[n+8]=age;lines[n+9]=duration;lines[n+10]=load;lines[n+11]=a.seed
 const X=x+c*length,Z=z+d*length,r=half*1.3
 const end=cell(max(x,X)+r),last=cell(max(z,Z)+r)
 for(let v=cell(min(z,Z)-r);v<=last;v++)for(let u=cell(min(x,X)-r);u<=end;u++){
   if(j+2>links.length){
     const more=new Uint32Array(2*links.length)
     more.set(links);links=more
   }
   const i=bucket(u,v)
   links[j]=n;links[j+1]=head[i];head[i]=j;j+=2
 }
 n+=12
}
function patch(x,y,z,seed,rate,packed){
 let best=0
 for(let l=head[bucket(cell(x),cell(z))];l;l=links[l+1]){
   const k=links[l]
   if(lines[k+11]!==seed)best=max(best,cleared(lines,k,x,y,z,rate,packed))
 }
 return best
}
// A pair of front tyres may straddle a track, or one may meet it and
// the other miss. A bicycle has only the one.
function carriedOff(a,y,rate,packed=false){
 const row=vehicles[a.kind]??a.row
 if(!row?.wheel||!Number.isFinite(a.angle))return 0
 const axle=row.axles?.[0]??[row.front,1],{out}=tyrePatch(row,axle)
 const c=cos(a.angle),d=sin(a.angle),seed=Math.fround(a.seed)
 const x=a.x+axle[0]*d,z=a.z+axle[0]*c
 const one=patch(x+c*out,y,z-d*out,seed,rate,packed)
 return out ? .5*(one+patch(x-c*out,y,z+d*out,seed,rate,packed)) : one
}
export function tyreField(s,cars,visitors,previous,driver,snowy=false){
 head.fill(0);n=0;j=2
 const ground=s.roadside?.ground??s.ground
 const step=previous&&{p:previous.data,time:previous.time,trail:previous.trail}
 const pose={car:true,step},frame={time:s.time,ground}
 const put=a=>{
   if(!a.car||a.row?.plan==='boat'||!rearOf(a))return
   if(!step){
     if(!a.step?.trail||a.seed===driver.seed||(a.x-driver.x)**2+(a.z-driver.z)**2>90**2)return
     carried(a,frame,false,1,keep,!snowy);return
   }
   const {p}=step,i=a.i
   if(p[i]!==Math.fround(a.seed)||!step.trail[a.id*trailBytes]||!(p[i+7]===1||p[i+7]===3))return
   pose.id=a.id;pose.i=i;pose.seed=a.seed;pose.kind=a.kind
   pose.x=p[i+1];pose.z=p[i+2];pose.lift=a.lift??heightAt(ground,pose.x,pose.z);pose.bridge=a.bridge
   pose.angle=p[i+4]>.5?Math.atan2(p[i+5],p[i+6]):a.angle
   carried(pose,frame,false,1,keep,!snowy)
 }
 for(const a of cars)put(a)
 if(visitors)for(const a of visitors)put(a)
 return n?carriedOff:null
}
