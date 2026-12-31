// The ways of whatever drives, sails or runs on rails, worked out once for each
// map. A way is a table of places along a line, so that a pose is a function of
// how far somebody has come: nothing can slide sideways, and any moment can be
// reached without driving up to it. Metres, seconds and radians.
import {track,journey,opens,oneWay,lanesOf,laneLine,rise} from './lanes.js?v=a24778a34563'
import {gap} from './junctions.js?v=a24778a34563'
import {chains,dotted,swerve,runs} from './chains.js?v=a24778a34563'
import {easeOf,planLaps,wideOf} from './footways.js?v=a24778a34563'
import {planParking} from './parking.js?v=a24778a34563'
import {boatWays,moorings} from './waterways.js?v=a24778a34563'
import {planWalks} from './walks.js?v=a24778a34563'
import {overlap} from './contact.js?v=a24778a34563'
import {dryAt,boxFree} from './traffic.js?v=a24778a34563'
import {vehicles,vehicleId} from './vehicles.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {landAt} from './earth-ground.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
const {abs,min,max,cos,sin,tan,atan,atan2,exp,hypot,floor,ceil,round,sqrt,PI}=Math
const wrap=a=>a-2*PI*round(a/(2*PI))
const STEP=.5
// A line from lanes.js as a table: x, z and heading every half metre. `loop`: it
// ends where it begins. height(x, z, bridge): how high the ground lies there, on a map
// that has one. What a bridge knows of its own height counts before that.
export function compile(line,loop=false,height=null){
 const {tx,d}=line,n=max(3,round(d/STEP)+1),step=d/(n-1),at=new Float32Array(3*n),up=height?new Float32Array(n):null
 let k=0
 for(let i=0;i<n;i++){
   const s=i*step
   while(k+1<tx.length&&tx[k].d+tx[k].l<s)k++
   const e=tx[k]
   at[3*i]=e.x+sin(e.a)*(s-e.d);at[3*i+1]=e.z+cos(e.a)*(s-e.d)
   if(up)up[i]=e.up?max(rise(e,s-e.d),height(at[3*i],at[3*i+1])):height(at[3*i],at[3*i+1],e.bridge)
 }
 line.stops.sort((a,b)=>a.at-b.at)
 const {junctions,corners,stops}=line,parts=draw(line,at,n,step)
 let last=0
 for(let i=0;i<n;i++){
   const a=loop&&!i?n-2:max(0,i-1),b=loop&&i===n-1?1:min(n-1,i+1)
   const here=atan2(at[3*b]-at[3*a],at[3*b+1]-at[3*a+1])
   last=at[3*i+2]=i?last+wrap(here-last):here
 }
 return {d,n,step,loop,at,up:up?.some(y=>abs(y)>.02)?up:null,junctions,corners,stops,parts,rides:{},
   decks:tx.filter(e=>e.bridge).map(e=>[e.d,e.d+e.l])}
}
// Draws a line in to the kerb at its stops, and out again: 18 metres from one lane
// to the other, and room for the rear end to follow. To change lanes is like a
// turn: one leaves a lane and joins another. Before a sharp corner one goes a little
// to the other side. Returns the parts of the line.
function draw({parts,stops,corners},at,n,step){
 const list=[],wide=corners.filter(c=>c.out>0),SWING=9
 // Between two stops that are near one another a bus stays at the kerb.
 for(const {at,over} of stops)if(over){
   const last=list.at(-1)
   if(last&&at-40<last.till+28)last.till=at
   else list.push({at,till:at,over})
 }
 if(!list.length&&!wide.length)return parts
 const X=at.slice(),out=[],smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
 for(const c of wide){
   const k=parts.findIndex(p=>p.end>c.exit-.01)
   parts[k-1].end=max(parts[k-2]?.end??0,c.enter-SWING);parts[k].end=min(parts[k+1]?.end??Infinity,c.exit+SWING)
 }
 for(let i=0;i<n;i++){
   const s=i*step
   let over=0
   for(const k of list)if(s>k.at-40&&s<k.till+24)over=k.over*min(smooth((s-k.at+40)/18),smooth((k.till+23-s)/18))
   for(const c of wide)if(s>c.enter-SWING&&s<c.exit+SWING)over-=c.dir*c.out*min(smooth((s-c.enter+SWING)/SWING),smooth((c.exit+SWING-s)/SWING))
   if(!over)continue
   const a=max(0,i-1),b=min(n-1,i+1),x=X[3*b]-X[3*a],z=X[3*b+1]-X[3*a+1],l=max(1e-6,hypot(x,z))
   at[3*i]+=over*z/l;at[3*i+1]-=over*x/l
 }
 for(const part of parts){
   for(const k of list)if(part.lane&&k.at>(out.at(-1)?.end??0)&&k.at<part.end){
     const kerb=part.lane.replace(/\d+$/,'0')
     out.push({...part,end:k.at-40},{end:k.at-22,after:part.lane,into:kerb},{...part,lane:kerb,end:k.till+5},{end:k.till+23,after:kerb,into:part.lane})
   }
   out.push(part)
 }
 return out
}
// The place on a line, straight on beyond its ends.
const spot=[0,0,0]
export function along(line,s){
 const {at,n,step,d}=line
 if(line.loop)s-=floor(s/d)*d
 const i=3*min(n-2,max(0,floor(s/step))),f=s/step-i/3,g=min(1,max(0,f))
 spot[0]=at[i]+(at[i+3]-at[i])*f;spot[1]=at[i+1]+(at[i+4]-at[i+1])*f;spot[2]=at[i+2]+(at[i+5]-at[i+2])*g
 return spot
}
// How a vehicle lies on a line while its middle has come so far: x, z, heading,
// steering angle, the metres that its front and its rear wheels have rolled, and the
// fold of each hinge. The front axle rides on the line and draws the one behind along,
// as a trailer is drawn by its hook. A tram has both bogies on the rail, and so has every
// carriage of a train. A boat turns
// about a point a third of its length behind its bow, and its stern swings out.
export const pivotOf=row=>row.long/6
// The two bogies of each carriage, and its ends, in metres before the middle of the train.
function bogies(row){
 const ends=[row.long/2,...row.hinges??[],-row.long/2],mean=(list,no)=>list.length?list.reduce((a,b)=>a+b,0)/list.length:no
 return ends.slice(1).map((back,k)=>{
   const fore=ends[k],mid=(fore+back)/2,own=(row.axles??[]).filter(q=>(q[3]??0)===k).map(q=>q[0])
   return {fore,back,a:mean(own.filter(u=>u>mid),fore),b:mean(own.filter(u=>u<=mid),back)}
 })
}
// Use the mean of every point between the two ends of the chord.
// The derivative of this mean is (bow - stern) / (2 * reach), exactly
// parallel to the heading even where the curvature is changing. Taking
// just the midpoint of the ends lets the hull slide across its course.
// Integrate the linear segments once in units of one sample interval.
function waterline(line){
 const {at,n,d,step,loop}=line
 const area=new Float64Array(2*n)
 for(let i=1;i<n;i++)for(let j=0;j<2;j++){
   area[2*i+j]=area[2*i-2+j]+.5*(at[3*i-3+j]+at[3*i+j])
 }
 return (s,j)=>{
   const lap=loop?floor(s/d):0,t=(s-lap*d)/step
   // An open route continues straight out of the map, just as in along.
   const k=min(n-2,max(0,floor(t))),f=t-k,i=3*k+j
   return lap*area[2*n-2+j]+area[2*k+j]+f*(at[i]+.5*f*(at[i+3]-at[i]))
 }
}
export function rideOf(line,row){
 const known=line.rides[row.id]
 if(known)return known
 const {n,step}=line,front=row.front??.35*row.long,base=row.base??.7*row.long,hinges=row.hinges??[],M=6+hinges.length
 const out=new Float32Array(n*M)
 // A streetcar in one piece has both ends of its trucks on the rail.
 const short=row.plan==='tram'&&!hinges.length
 if(row.plan==='tram'&&!short){
   const reach=front-hinges[0]
   for(let i=0;i<n;i++){
     const s=i*step,[x,z,a]=along(line,s+front),X=x-reach*sin(a),Z=z-reach*cos(a)
     const [u,v,b]=along(line,s-front),U=u+reach*sin(b),V=v+reach*cos(b),mid=atan2(X-U,Z-V)
     out.set([x-front*sin(a),z-front*cos(a),a,0,s,s,wrap(mid-a),wrap(b-mid)],i*M)
   }
 }else if(row.plan==='train'){
   const cars=bogies(row),turns=[]
   for(let i=0;i<n;i++){
     const s=i*step
     let x,z,X,Z,slip=0
     for(const [k,{fore,back,a,b}] of cars.entries()){
       // In a bend the chord is shorter than the rail: each carriage closes up to the one before it.
       for(let turn=0;turn<(k?3:1);turn++){
         const [p,q]=along(line,s+a+slip),[u,v]=along(line,s+b+slip),l=hypot(p-u,q-v),c=(q-v)/l,d=(p-u)/l
         // The end of a carriage swings out beyond its bogie.
         X=u-(b-back)*d;Z=v-(b-back)*c
         if(!k){x=p+(fore-a)*d;z=q+(fore-a)*c}
         else slip+=(x-p-(fore-a)*d)*d+(z-q-(fore-a)*c)*c
       }
       const h=turns[k]=atan2(x-X,z-Z)
       if(!k){out[i*M]=x-fore*sin(h);out[i*M+1]=z-fore*cos(h);out[i*M+2]=h;out[i*M+4]=out[i*M+5]=s}
       else out[i*M+5+k]=wrap(h-turns[k-1])
       x-=(fore-back)*sin(h);z-=(fore-back)*cos(h)
     }
   }
 }else if(row.plan==='boat'){
   const reach=.35*row.long,ahead=pivotOf(row),integral=waterline(line),scale=step/(2*reach)
   for(let i=0;i<n;i++){
     const s=i*step+ahead,[x,z]=along(line,s+reach),[u,v]=along(line,s-reach),a=atan2(x-u,z-v)
     const X=scale*(integral(s+reach,0)-integral(s-reach,0)),Z=scale*(integral(s+reach,1)-integral(s-reach,1))
     out.set([X-ahead*sin(a),Z-ahead*cos(a),a,0,s,s],i*M)
   }
   for(let i=0;i<n;i++)out[i*M+3]=atan(reach*wrap(out[min(n-1,i+1)*M+2]-out[max(0,i-1)*M+2])/step)
 }else{
   // The axle behind each hinge.
   const tail=hinges.map((h,k)=>h-Math.min(...(row.axles??[]).filter(q=>(q[3]??0)===k+1).map(q=>q[0])))
   // The heading of a pole of length l whose far end only rolls where it points,
   // while the near one goes straight on to x, z: that has a formula.
   const pull=(P,x,z,l)=>{
     const X=x-P[0],Z=z-P[1],way=hypot(X,Z)
     if(way>1e-9){
       const a=atan2(X,Z)
       P[2]=a+2*atan(tan(wrap(P[2]-a)/2)*exp(-way/l))
     }
     P[0]=x;P[1]=z
     return P[2]
   }
   const start=line.loop?-min(n-1,ceil(5*row.long/step)):0,R=along(line,start*step+front).slice(),T=hinges.map(h=>along(line,start*step+h).slice())
   let rolled=0,drawn=0,last=null
   for(let i=start;i<n;i++){
     const [x,z,a]=along(line,i*step+front),b=pull(R,x,z,base),X=x-front*sin(b),Z=z-front*cos(b)
     const folds=hinges.map((h,k)=>wrap(pull(T[k],X+h*sin(b),Z+h*cos(b),tail[k])-b))
     const U=x-base*sin(b),V=z-base*cos(b)
     if(i>0){rolled+=hypot(x-last[0],z-last[1]);drawn+=hypot(U-last[2],V-last[3])}
     last=[x,z,U,V]
     if(i>=0)out.set([X,Z,b,wrap(a-b),rolled,drawn,...folds],i*M)
   }
 }
 // Each section from its front to its rear end, seen from the hinge before it.
 const ends=[row.long/2,...hinges,-row.long/2]
 return line.rides[row.id]={q:out,M,n:hinges.length,top:row.long/2,wide:row.wide/2+.12,half:hinges.map((h,k)=>(ends[k]-h)/2).concat((ends.at(-2)+row.long/2)/2)}
}
// The bodies that a vehicle consists of at `s` metres of its way, one for each
// section, with a hand's breadth on either side for the mirrors.
const pose={x:0,z:0,angle:0,steer:0,way:0,drawn:0,folds:null,lift:0,climb:0,nods:null}
const straight=[]
export function rides(line,row,s,out,whole=!out){
 const ride=line.rides[row.id]??rideOf(line,row),{q,M,n,half,wide}=ride
 const round=line.loop?floor(s/line.d):0
 s-=round*line.d
 const t=s/line.step,i=t<=0?0:min(line.n-2,t|0),f=t-i,g=f<0?0:f>1?1:f,j=i*M,k=j+M
 let x0=q[j]+(q[k]-q[j])*f,z0=q[j+1]+(q[k+1]-q[j+1])*f
 let a=q[j+2]+wrap(q[k+2]-q[j+2])*g,folds=straight
 // Beyond an open route the heading is held. Extend the pivot along it.
 // Extrapolating the centre would carry on the stern's last sideways swing.
 if(f!==g&&row.plan==='boat'){
   const end=f<0?j:k,over=(f-g)*line.step
   x0=q[end]+over*sin(a);z0=q[end+1]+over*cos(a)
 }
 if(n){folds=[];for(let h=0;h<n;h++)folds.push(q[j+6+h]+(q[k+6+h]-q[j+6+h])*g)}
 if(whole){
   const all=(line.n-1)*M
   pose.x=x0;pose.z=z0;pose.angle=a;pose.steer=q[j+3]+wrap(q[k+3]-q[j+3])*g;pose.folds=n?folds:null
   pose.way=round*q[all+4]+q[j+4]+(q[k+4]-q[j+4])*f;pose.drawn=round*q[all+5]+q[j+5]+(q[k+5]-q[j+5])*f
   pose.lift=pose.climb=0;pose.nods=null
   if(line.up)slope(line,row,s)
   if(!out)return pose
 }
 let x=x0+ride.top*sin(a),z=z0+ride.top*cos(a)
 out.length=n+1;out.frame=null
 for(let h=0;h<=n;h++){
   const l=half[h],c=cos(a),d=sin(a),b=out[h]??={x:0,z:0,c:1,d:0,w:0,l:0}
   b.x=x-l*d;b.z=z-l*c;b.c=c;b.d=d;b.w=wide;b.l=l+.08
   if(h<n){x-=2*l*d;z-=2*l*c;a+=folds[h]}
 }
 return whole?pose:out
}
// How a vehicle stands on ground that is not level: how high its middle is, how far its
// front points up, and how far each section behind a hinge does so more than the one
// before it. Its axles stand on the way, two that are close together as far off it on
// either side. Between the two bogies of a tram the middle hangs from both ends. A
// carriage of a train stands on its own two.
function slope(line,row,s){
 const {up,step,n}=line,front=row.front??.35*row.long,hinges=row.hinges??[],mean=list=>list.reduce((a,b)=>a+b,0)/list.length
 // The axles of a section that do not steer.
 const under=k=>(row.axles??[]).filter(q=>!q[1]&&(q[3]??0)===k).map(q=>q[0])
 const at=v=>{
   let t=s+v
   if(line.loop)t-=floor(t/line.d)*line.d
   const i=t<=0?0:min(n-2,t/step|0),f=min(1,max(0,t/step-i))
   return up[i]+(up[i+1]-up[i])*f
 }
 if(row.plan==='train'){
   let last=0,y=0
   const nods=[]
   for(const [k,{fore,back,a,b}] of bogies(row).entries()){
     const rise=(at(a)-at(b))/(a-b)
     if(!k)y=at(a)+(fore-a)*rise
     const tilt=atan((y-at(b)+(b-back)*rise)/(fore-back))
     if(k)nods.push(tilt-last);else{pose.climb=tilt;pose.lift=y-fore*sin(tilt)}
     y-=(fore-back)*sin(tilt);last=tilt
   }
   if(nods.length)pose.nods=nods
   return
 }
 const tram=row.plan==='tram',rear=tram?null:under(0)
 if(rear&&!rear.length)rear.push(front-(row.base??.7*row.long))
 const head=tram?atan((at(front+1)-at(front-1))/2):atan((at(front)-mean(rear.map(at)))/(front-mean(rear)))
 pose.climb=head;pose.lift=at(front)-front*sin(head)
 if(!hinges.length)return
 let y=pose.lift+hinges[0]*sin(head),last=head
 pose.nods=hinges.map((h,k)=>{
   let tilt
   if(!tram){
     const axles=under(k+1)
     tilt=atan((y-mean(axles.map(at)))/(h-mean(axles)))
   }else{
     tilt=atan((at(1-front)-at(-front-1))/2)
     if(k<hinges.length-1)tilt=atan((y-at(-front)-(front+hinges[k+1])*sin(tilt))/(h-hinges[k+1]))
   }
   const nod=tilt-last
   y-=(h-(hinges[k+1]??h))*sin(tilt);last=tilt
   return nod
 })
}
// How fast one may be at each place: a bend pushes sideways with 2.2 m/s² at most,
// and one brakes for it in time. A boat turns by 20 degrees a second at most, and it
// takes longer to slow down.
function limits(line,boat){
 const {at,n,step}=line,out=new Float32Array(n),r=max(1,round(1.5/step)),brake=boat?.35:1.7
 let tight=Infinity
 const near=i=>line.loop?(i%(n-1)+n-1)%(n-1):min(n-1,max(0,i))
 for(let i=0;i<n;i++){
   const a=near(i-r),b=near(i+r),bend=abs(wrap(at[3*b+2]-at[3*a+2]))/(2*r*step)
   out[i]=min(30,sqrt(2.2/max(bend,1e-4)),boat?.35/max(bend,1e-4):30)
   tight=min(tight,1/max(bend,1e-4))
 }
 for(let k=line.loop?2:1;k--;)for(let i=n-2;i>=0;i--){
   if(line.loop&&i===n-2)out[n-1]=min(out[n-1],out[0])
   out[i]=min(out[i],sqrt(out[i+1]**2+2*brake*step))
 }
 line.limit=out;line.tight=tight
 for(const c of line.corners){
   c.r=Infinity
   for(let i=ceil(c.enter/step);i<=c.exit/step&&i<n;i++){
     const bend=abs(wrap(at[3*near(i+r)+2]-at[3*near(i-r)+2]))/(2*r*step)
     c.r=min(c.r,1/max(bend,1e-4))
   }
 }
}
export const limitAt=(line,s)=>{
 if(line.loop)s-=floor(s/line.d)*line.d
 return line.limit[min(line.n-1,max(0,round(s/line.step)))]
}
// --- sizes -----------------------------------------------------------------
// What a way is made for: width, wheelbase and what hangs over in front and
// behind, at most. An articulated bus needs a little more than a long stiff one.
const sizes=[
 {id:'long bus',wide:2.6,base:7.21,over:2.73,rear:3.53,bus:true},
 {id:'bus',wide:2.56,base:6.01,over:2.73,rear:3.53,bus:true},
 {id:'truck',wide:2.54,base:5.26,over:1.68,rear:3.1},
 {id:'car',wide:2.06,base:3.7,over:1.1,rear:1.43},
 {id:'small',wide:1.86,base:2.83,over:.97,rear:1.21},
 {id:'cycle',wide:.8,base:1.9,over:.4,rear:.5},
].map(v=>({...v,long:v.over+v.base+v.rear,front:(v.base+v.rear-v.over)/2}))
const joined={id:'joined',long:18.13,wide:2.6,base:5.9,front:6.34,hinges:[-1.25],axles:[[6.34,1],[.44],[-6.4,0,0,1]]}
// Can something of this size follow the line? It needs a wide bend, it cuts the
// corner with its rear end, and that has to be back in its lane twelve metres on:
// it follows as a trailer does, and the rest of its way there halves with every
// step of .7 wheelbases.
const passes=({base,wide},line)=>line.tight>1.2*base&&line.corners.every(({r,room,apart})=>{
 if(room===undefined)return true
 const cut=r-sqrt(max(0,r*r-base*base))
 return .7*cut<room+.45&&wide/2+cut*exp(-12/base)<apart/2
})
// Does a kind of vehicle go where this line leads?
export function fits({long,wide,base=.7*long,front=.35*long},{size}){
 return wide<size.wide+.01&&base<size.base+.01&&long/2-front<size.over+.01&&(size.bus||long/2-base+front<size.rear+.01)
}
// The ground that such a vehicle passes over, to the left and to the right of its
// line, for every metre. In a bend the front swings out, and the rear end cuts the
// corner.
function ground(line,size=line.size,from=0,to=line.d){
 const {limit,step,d,n}=line,m=ceil(d)+1,out=new Float32Array(2*m).fill(size.wide/2+.12),box=[]
 for(const row of size.bus?[size,joined]:[size]){
   const far=ceil((row.long+2)/step)
   const own=size===line.size&&from===0&&to===d
   const start=max(0,floor(from/step)-3*far),stop=min(n,ceil(to/step)+far)
   for(let i=start,until=-1;i<stop;i++){
     if(limit[min(n-1,i+far>>0)]<29)until=i+2*far
     if(i>until)continue
     rides(line,row,i*step,box)
     for(const b of box)for(const u of [-b.w,b.w])for(let k=-2;k<=2;k++){
       const v=k/2*b.l,X=b.x+u*b.c+v*b.d,Z=b.z-u*b.d+v*b.c
       let t=i*step+(b.x-box[0].x)*box[0].d+(b.z-box[0].z)*box[0].c+box[0].l-row.long/2+v,w=0
       for(let j=0;j<3;j++){
         const [x,z,a]=along(line,t),dx=X-x,dz=Z-z
         w=dx*cos(a)-dz*sin(a)
         if(j<2)t+=dx*sin(a)+dz*cos(a)
       }
       if(line.loop)t-=floor(t/d)*d
       const q=round(t),e=2*q+(w>0)
       if(q>=0&&q<m)out[e]=max(out[e],min(5,abs(w)))
     }
   }
   if(own)delete line.rides[row.id]
 }
 // Between two samples in a bend.
 return out.map((w,i)=>max(w,out[i-2]??0,out[i+2]??0))
}
// A reservation for a truck can span two signals. A smaller car may
// wait beyond the first crossing if its own swept envelope fits in
// the lane between them. Retain every pedestrian crossing and every
// transverse conflict. Only opposing, nearly parallel lanes on the
// same road are candidates for this extra space.
function holdingRoom(line){
 if(line.loop)return
 for(const j of line.junctions)if(j.exit){
   const from=ceil(j.exit)
   const zone=line.zones.findIndex(z=>z.a<from&&z.b>from+9)
   if(zone<0)continue
   const at=min(...line.junctions.map(k=>k.at-gap(k,1)).filter(x=>x>from&&x<line.zones[zone].b))
   if(!Number.isFinite(at)||at-from<9)continue
   const room=[]
   for(let i=from;i<floor(at);i++){
     const p=line.marks[i]
     if(!p||p.flags&8)break
     // The two sampled centre lines need not be at the same station.
     const [x,z]=along(line,i+.5)
     const shift=abs((x-p.x)*p.c-(z-p.z)*p.d)
     const slack=p.flags&1?p.room-shift-.05:5.1
     if(!(slack>0))break
     room.push(slack)
   }
   if(room.length>=9)line.refuge={from,room,zone}
 }
}
const resolved=new WeakMap()
export function reservations(line,row){
 if(!line.refuge)return line.zones
 let cache=resolved.get(line)
 if(!cache)resolved.set(line,cache=new Map())
 if(cache.has(row))return cache.get(row)
 const {from,room,zone}=line.refuge
 const widths=ground(line,row,from,from+room.length)
 let end=from
 while(end<from+room.length){
   const i=2*end
   if(max(widths[i],widths[i+1],widths[i+2],widths[i+3])>room[end-from])break
   end++
 }
 let result=line.zones
 if(end-from>row.long+3.5){
   const a=end-.3
   result=line.zones.flatMap((z,i)=>i===zone?[
     {...z,b:from+.3},
     {...z,a,hold:a-.5,gate:a+.1}
   ]:[z])
 }
 cache.set(row,result)
 return result
}

// --- zones -----------------------------------------------------------------
// Where a way crosses another one, joins it or leads over a crossing, nobody may
// stand: zones. Whoever comes from a side street, turns or joins gives way there
// (`yields`). Those who just follow their lane need no permit for them: they have
// the right of way (`prior`). Lines that share a lane do not count, nor do those
// that part.
function conflicts(lines,crosses,laps){
 const cells=new Map(),size=5,P=[],names=new Map(),streams=[]
 const at=(i,j)=>i*65536+j
 for(const line of lines){
   const marks=line.marks=[],need=ground(line)
   let part=0
   for(let s=.5,m=0;s<line.d;s++,m++){
     while(part+1<line.parts.length&&line.parts[part].end<s)part++
     const {lane,after,into,rank=-1}=line.parts[part],name=lane??after+' to '+into+' at '+round(line.parts[part].end/8)
     let id=names.get(name)
     if(id===undefined){names.set(name,id=streams.length);streams.push({after,lane,rank,road:parseInt(lane,10)})}
     const [x,z,a]=along(line,s),i=floor(x/size),j=floor(z/size),key=at(i,j)
     let cell=cells.get(key)
     if(!cell)cells.set(key,cell=[])
     let p=cell.find(p=>p.id===id&&abs(p.x-x)<.6&&abs(p.z-z)<.6)
     if(!p){p={x,z,c:cos(a),d:sin(a),id,l:0,r:0,w:0,i,j,flags:0};cell.push(p);P.push(p)}
     p.w=max(p.w,line.size.wide/2+.12)
     p.l=max(p.l,need[2*m],need[2*m+2]);p.r=max(p.r,need[2*m+1],need[2*m+3])
     marks.push(p)
   }
 }
 // From here on a mark lies in the middle of its ground.
 for(const p of P){
   const aside=(p.r-p.l)/2
   p.half=(p.r+p.l)/2;p.X=p.x+aside*p.c;p.Z=p.z-aside*p.d
 }
 for(const p of P){
   const mine=streams[p.id]
   for(let i=p.i-1;i<=p.i+1;i++)for(let j=p.j-1;j<=p.j+1;j++)for(const q of cells.get(at(i,j))??[]){
     if(q.id===p.id)continue
     const other=streams[q.id],C=p.c*q.c+p.d*q.d
     if(C>.94&&mine.lane&&other.lane||other.after!==undefined&&other.after===(mine.lane??mine.after)||mine.after!==undefined&&mine.after===other.lane)continue
     const S=abs(p.c*q.d-p.d*q.c),x=q.X-p.X,z=q.Z-p.Z,u=abs(x*p.c-z*p.d),v=abs(x*p.d+z*p.c)
     const pinch=p.half+q.half*abs(C)+.5*S-u
     if(pinch<=0||v>=.5+q.half*S+.5*abs(C))continue
     // A small overlap in the .12 m margins of the swept envelopes
     // keeps parking clear. A tighter opposing bend needs the same
     // turn-taking as a junction, before either vehicle enters it.
     if(pinch<.12&&C<-.98&&mine.road===other.road&&abs((q.x-p.x)*p.c-(q.z-p.z)*p.d)>p.w+q.w+.5*S){
       p.swing=true
       continue
     }
     const opposed=mine.lane&&other.lane&&mine.road===other.road&&C<-.98
     const offset=abs((q.X-p.x)*p.c-(q.Z-p.z)*p.d)
     p.room=opposed?min(p.room??Infinity,offset-q.half*abs(C)-.5*S):0
     p.flags|=mine.rank<other.rank-.01?3:mine.rank<=other.rank+.01?1:mine.lane&&!other.lane?4:5
   }
 }
 for(const line of lines)if(line.size.plan==='boat')swings(line)
 // A long boat turns on a few metres, with its stern far from its line. All the others
 // whose way it lies on meanwhile wait until it has straightened up, and so does who
 // comes behind it.
 function swings(line){
   const {marks,size:row}=line,places=new Map(marks.map((p,i)=>[p,i])),box=[]
   let from=-1,last=-1
   const hold=()=>{for(let i=from;from>=0&&i<=max(from,last-row.long);i++)marks[min(i,marks.length-1)].flags|=1}
   for(let i=0;i<marks.length;i++){
     rides(line,row,i+.5-row.long/2,box)
     let met=false
     for(const b of box){
       const r=b.l+b.w+3
       for(let k=floor((b.x-r)/size);k<=floor((b.x+r)/size);k++)for(let j=floor((b.z-r)/size);j<=floor((b.z+r)/size);j++)for(const q of cells.get(at(k,j))??[]){
         const own=places.get(q)
         if(own===undefined?b.c*q.c+b.d*q.d>.94:own>i-row.long-6&&own<i+4)continue
         if(overlap(b,{x:q.X,z:q.Z,c:q.c,d:q.d,w:q.half,l:.5})){met=true;q.flags|=1}
       }
     }
     if(!met)continue
     if(last<i-7){hold();from=i}
     last=i
   }
   hold()
 }
 for(const k of crosses){
   const c=cos(k.a),d=sin(k.a),r=ceil((k.w*.56+2)/size),I=floor(k.x/size),J=floor(k.z/size)
   for(let i=I-r;i<=I+r;i++)for(let j=J-r;j<=J+r;j++)for(const p of cells.get(at(i,j))??[]){
     const x=p.x-k.x,z=p.z-k.z
     if(abs(x*c-z*d)<k.w*.56+.6&&abs(x*d+z*c)<(k.deep??2.1))p.flags|=k.group===6?24:8
   }
 }
 // The four incoming normals enclose the shared space. An island
 // between two zebras is not somewhere to leave or seed a vehicle.
 const sides=crosses.filter(c=>c.group===6&&c.approach).map(({x,z,a,approach:p})=>{
   const d=sin(a),c=cos(a),m=Math.sign(d*p.dx+c*p.dz)
   return {x,z,d:d*m,c:c*m}
 })
 if(sides.length===4)for(const p of P){
   if(sides.every(k=>(p.x-k.x)*k.d+(p.z-k.z)*k.c>0))p.flags|=24
 }
 // People also walk across the mouth of a street that has no signal.
 for(const {xz,along} of laps)for(let k=0,n=along.length;k<n;k++){
   const l=(k+1)%n,x=xz[2*k],z=xz[2*k+1],X=xz[2*l]-x,Z=xz[2*l+1]-z,e=max(.01,hypot(X,Z)),I=floor(x/size),J=floor(z/size)
   for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++)for(const p of cells.get(at(i,j))??[]){
     if(p.flags&8||abs(Z*p.c+X*p.d)>.7*e)continue
     const dx=x-p.X,dz=z-p.Z
     if(abs(dx*p.c-dz*p.d)<p.half+.6&&abs(dx*p.d+dz*p.c)<1.2)p.flags|=8
   }
 }
 for(const line of lines){
   const zones=line.zones=[],prior=line.prior=[]
   line.marks.forEach(({flags},i)=>{
     if(flags&4)if(prior.at(-1)?.b>=i-.5)prior.at(-1).b=i+1;else prior.push({a:i,b:i+1})
     if(!(flags&9))return
     const zone=zones.at(-1)
     // Between two of them nobody finds room to wait.
     if(zone&&i-.3-zone.b<6.5){zone.b=i+1.3;zone.flags|=flags}
     else zones.push({a:i-.3,b:i+1.3,flags})
   })
   if(line.loop&&zones.length>1&&zones[0].a+line.d-zones.at(-1).b<6.5){zones[0].a=zones.pop().a-line.d}
   for(const zone of zones){
     // One waits at the stop line, if there is one.
     const j=line.junctions.map(j=>j.at-(j.gaps?j.gaps[0]:j.clear)).filter(at=>at<=zone.a+1&&at>zone.a-9)
     zone.hold=min(zone.a-.5,...j)
     // From here on one is in it.
     zone.gate=max(zone.a+.1,...j.map(at=>at+.2))
     zone.yields=!!(zone.flags&2)
   }
   // Once the nose has entered the square, the tail must clear the
   // final zebra. Some of the traffic zones continue into another
   // junction, well past that point.
   for(const j of line.junctions)if(j.group>=4){
     const at=j.at-gap(j,1)
     let last=at
     for(let i=max(0,floor(at));i<line.marks.length&&i<last+8;i++)if(line.marks[i].flags&16)last=i+1
     j.exit=min(line.d,last)
   }
   holdingRoom(line)
   delete line.marks
   // Nobody lets people on and off in a zone or with the rear end in it.
   for(const k of line.stops)for(const zone of zones)if(k.at>zone.hold&&k.at<zone.b+6)k.at=k.at<zone.b||k.over?zone.hold-.3:zone.b+6
 }
 // Does anybody need this ground, with a hand's breadth on either side? Nor may
 // anything stand within `more` metres of a zone on the way that passes it.
 return (box,more)=>{
   const r=box.l+more+3
   for(let i=floor((box.x-r)/size);i<=floor((box.x+r)/size);i++)for(let j=floor((box.z-r)/size);j<=floor((box.z+r)/size);j++)for(const p of cells.get(at(i,j))??[]){
     const mark={x:p.X,z:p.Z,c:p.c,d:p.d,w:p.half+.2,l:.6}
     if(overlap(box,mark))return true
     if((p.flags||p.swing)&&overlap({...box,w:box.w+4,l:box.l+more},mark))return true
   }
   return false
 }
}
// `most`: the largest size that the streets of a line have room for, or the row of
// the only vehicle that is meant for it.
export function prepare(line,most='car',rest){
 limits(line,most.plan==='boat')
 line.size=most.wide?most:sizes.slice(sizes.findIndex(v=>v.id===most)).find(v=>passes(v,line))??sizes.at(-1)
 return Object.assign(line,rest)
}
// --- the plan of a map -------------------------------------------------------
// Who can enter where, and the way from there: `entries` has a row for every lane
// that comes into the map, and `lines` are the ways themselves.
function planWays(city,height){
 const {routes,left}=city,lines=[],entries=[],seen=new Map()
 // A map can have a house over a street. Nobody drives through it.
 const blocked=line=>{
   let n=0
   for(let s=0;s<line.d&&n<3;s++){
     const [x,z]=along(line,s)
     n+=!dryAt(city,x,z,line.decks.some(e=>s>e[0]-1&&s<e[1]+1))
   }
   return n>2
 }
 const add=(line,loop,most)=>{
   if(!line||line.d<12)return -1
   const name=line.parts.map(p=>p.lane??'>').join(',')+(loop?'o':'')+line.d.toFixed(1)+(most==='long bus'?'b':'')
   let id=seen.get(name)
   if(id===undefined){
     const way=compile(line,loop,height)
     id=blocked(way)?-1:lines.length
     seen.set(name,id)
     if(id>=0)lines.push(prepare(way,most))
   }
   return id
 }
 // Two lorries have room beside one another.
 const wide=line=>line?.parts.every(p=>{
   const path=routes[p.lane?.split(' ')[0]]
   return !path||(path.least??path.w)>=(path.one?4.3:6.5)
 })?'truck':'car'
 for(const path of routes){
   if(path.circuit){entries.push({route:path.index,m:1,k:0,of:1,lines:[add(laneLine(path,1,0,left),true,'car')]});continue}
   for(const m of oneWay(path)?[1]:[1,-1]){
     if(!opens(routes,path,m))continue
     const n=lanesOf(path,left).length
     for(let k=0;k<n;k++){
       const ways=[1,2,3].map(v=>{
         const line=journey(routes,path,m,k,left,lotSeed(path.seed,m,k,v),v===3)
         return add(line,false,wide(line))
       }).filter(id=>id>=0)
       if(ways.length)entries.push({route:path.index,m,k,of:n,lines:ways})
     }
     // Buses need wide bends, which the lane at the kerb does not have.
     const ways=[4,5,6].map(v=>{
       const line=journey(routes,path,m,min(1,n-1),left,lotSeed(path.seed,m,9,v),v>5,true)
       return line?.stops.length&&wide(line)==='truck'?add(line,false,'long bus'):-1
     }).filter(id=>id>=0&&lines[id].size.bus)
     const door=entries.find(e=>e.route===path.index&&e.m===m)
     if(door&&ways.length)door.buses=ways
     // One bicycle turns off here and there, the other goes on to the end.
     const rides=[7,8].map(v=>add(journey(routes,path,m,0,left,lotSeed(path.seed,m,11,v),v>7,false,null,true),false,'cycle')).filter(id=>id>=0)
     if(door&&rides.length)door.cycles=rides
   }
 }
 // A street that nobody comes through: somebody has to turn into it. Nobody appears
 // there out of nothing.
 const used=(path,m)=>lines.some(l=>l.size.id!=='cycle'&&l.parts.some(p=>p.lane?.startsWith(path.index+' '+m+' ')))
 const doors=entries.filter(e=>!routes[e.route].circuit)
 for(const path of routes)if(!path.circuit&&!path.ring)for(const m of oneWay(path)?[1]:[1,-1])for(let v=10;v<16&&!used(path,m);v++)for(const {route,m:way,k,lines:ways} of doors){
   const line=journey(routes,routes[route],way,k,left,lotSeed(routes[route].seed,way,k,v),false,false,[path,m])
   if(!line?.parts.some(p=>p.lane?.startsWith(path.index+' '+m+' ')))continue
   const id=add(line,false,wide(line))
   if(id>=0&&!ways.includes(id)){ways.push(id);break}
 }
 // A roundabout that nobody comes through has its own traffic.
 for(const path of routes)if(path.ring&&!path.circuit&&!used(path,1)){
   const lanes=lanesOf(path,left)
   lanes.forEach((_,k)=>{
     const line=laneLine(path,1,k,left),id=add(line,true,wide(line))
     if(id>=0)entries.push({route:path.index,m:1,k,of:lanes.length,lines:[id]})
   })
 }
 return {lines,entries}
}
// --- ways of their own ---------------------------------------------------------
// A line through places that are close together.
export function drawn(points,parts){
 const tx=[]
 let d=0
 for(let i=1,[x,z]=points[0];i<points.length;i++){
   const [X,Z,bridge=0]=points[i],l=hypot(X-x,Z-z)
   if(l<.03)continue
   tx.push({x,z,a:atan2(X-x,Z-z),l,d,bridge});d+=l;x=X;z=Z
 }
 // How far each part goes is told by the number of its last point.
 const at=i=>{let s=0;for(let k=1;k<=i&&k<points.length;k++)s+=hypot(points[k][0]-points[k-1][0],points[k][1]-points[k-1][1]);return s}
 return {tx,d,junctions:[],corners:[],stops:[],parts:parts.map(({to,...p})=>({...p,end:to===undefined?d:at(to)}))}
}
// Which lanes a line of `n` places follows, one after the other. at(k) says in which
// one a place lies. One that it only touches does not count, and between two there is
// a piece that leaves the first and joins the second.
export function lanesAlong(n,at){
 const parts=[],named=[]
 for(let k=0;k<n;k++){
   const lane=at(k),last=parts.at(-1)
   if(last?.lane===lane.lane)last.to=k;else parts.push({...lane,to:k})
 }
 for(const p of parts.filter((p,k)=>p.to-(parts[k-1]?.to??0)>24)){
   const last=named.at(-1)
   if(last?.lane===p.lane)last.to=p.to
   else{if(last)named.push({after:last.lane,into:p.lane,to:last.to+12});named.push({...p})}
 }
 if(named.length)delete named.at(-1).to
 return named
}
// Does somebody walk or drive lengthwise where a path of the map lies?
export function taken({routes},laps){
 const cells=new Map(),key=(x,z)=>floor(x/2)*65536+floor(z/2)
 for(const {xz,along} of laps)for(let i=0,n=along.length;i<n;i++){
   const j=(i+1)%n,x=xz[2*i],z=xz[2*i+1],k=key(x,z),l=hypot(xz[2*j]-x,xz[2*j+1]-z)
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(x,z,(xz[2*j]-x)/l,(xz[2*j+1]-z)/l)
 }
 return (x,z,a,wide)=>{
   const c=cos(a),d=sin(a)
   for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
     const list=cells.get(key(x+2*i,z+2*j))
     if(list)for(let k=0;k<list.length;k+=4)if(hypot(list[k]-x,list[k+1]-z)<wide+.4&&abs(list[k+2]*d+list[k+3]*c)>.7)return true
   }
   return routes.some(path=>path.tx.some(e=>{
     const X=x-e.x,Z=z-e.z,v=X*sin(e.a)+Z*cos(e.a)
     return v>-1&&v<e.l+1&&abs(X*cos(e.a)-Z*sin(e.a))<.56*(e.w??path.w)+wide+.1&&abs(cos(e.a-a))>.7
   }))
 }
}
// The cycle paths of the map as rounds: there on one side of the path, back on the
// other, with a turn at both ends, so that nobody comes out of nothing. Only where
// it is clear and dry, and where nobody walks or drives along it.
const REACH=300,ASIDE=.6
function cyclePaths(city,laps,lines,tracks,height){
 const side=city.left?-1:1,busy=taken(city,laps)
 const list=(city.map?.paths??[]).filter(([kind,,,f])=>kind==='cycleway'&&!(f?.top>0)).map(([,,p,f])=>({p,over:+!!f?.bridge}))
 for(const [i,chain] of chains(list).entries()){
   const free=([x,z,a,o],more)=>hypot(x,z)<REACH&&dryAt(city,x,z,list[o].over)&&boxFree(city,{x,z,c:cos(a),d:sin(a),w:1.3+more,l:.4})&&!busy(x,z,a,1.1+more)
   const dots=swerve(dotted(chain),free)
   for(let [a,b] of runs(dots.length,k=>dots[k][4],120)){
     const out=(k,u)=>{const [x,z,h,o]=dots[k];return [x+cos(h)*u*side,z-sin(h)*u*side,list[o].over]}
     // To the other side of the path in a bulb of 1.3 metres. The rear wheel cuts it.
     const bulb=(k,way,part=1)=>{
       const [x,z,h,o]=dots[k],at=(u,v)=>[x+(cos(h)*u*side+sin(h)*v)*way,z+(cos(h)*v-sin(h)*u*side)*way,list[o].over],all=[]
       for(let i=1;i<20;i++){
         const t=i/20,s=1-t,A=s*s*s,B=3*s*s*t,C=3*s*t*t,D=t*t*t
         all.push(at(part*(A*ASIDE+B*(ASIDE+1.9)-C*(ASIDE+1.9)-D*ASIDE),part*3.9*(B+C)))
       }
       return all
     }
     const clear=list=>list.every(([x,z,over])=>dryAt(city,x,z,over)&&boxFree(city,{x,z,c:1,d:0,w:.5,l:.5}))
     const turns=(k,way)=>[1,.6,.2].every(part=>clear(bulb(k,way,part)))
     while(b-a>100&&!turns(b,1))b-=2
     while(b-a>100&&!turns(a,-1))a+=2
     if(b-a<=100)continue
     const there=[],back=[],name='cycle '+i+' '+a
     for(let k=a;k<=b;k++)there.push(out(k,ASIDE))
     for(let k=b;k>=a;k--)back.push(out(k,-ASIDE))
     const far=bulb(b,1),near=bulb(a,-1),points=[...there,...far,...back,...near,there[0]]
     const line=prepare(compile(drawn(points,[
       {lane:name+' 1',rank:-.2,to:there.length-1},{after:name+' 1',into:name+' -1',to:there.length+far.length},
       {lane:name+' -1',rank:-.2,to:there.length+far.length+back.length-1},{after:name+' -1',into:name+' 1'}]),true,height),'cycle')
     tracks.push({kind:'cycle',line:lines.push(line)-1,x:dots[a][0],z:dots[a][1]})
   }
 }
}
// Trams on the rails of the map. Where these lie in a lane, the tram drives in that
// lane like everybody else there, and elsewhere it has its own.
// A tram on rails set into a traffic lane meets the same stop line as
// the car ahead. Intersect its own centreline with that cross section.
// A rail merely passing across the road, or on a bridge, stays separate.
function sharedSignals(rail,lanes){
 let start=0
 for(const {lane,end} of rail.parts){
   const begin=start
   start=end
   if(!lane||lane.startsWith('rail '))continue
   const [i,m,k]=lane.split(' ').map(Number)
   const {path,all}=lanes.find(q=>q.path.index===i)
   for(const j of path.junctions){
     const clear=gap(j,m),stop=j.at-m*clear
     const e=path.tx.find(q=>q.d<=stop&&q.d+q.l>=stop)
     if(!e||e.bridge)continue
     const c=cos(e.a),d=sin(e.a)
     const x=e.x+d*(stop-e.d)+m*all[k]*c,z=e.z+c*(stop-e.d)-m*all[k]*d
     for(const r of rail.tx){
       if(r.bridge||r.d+r.l<begin||r.d>end)continue
       const along=cos(r.a-e.a)
       if(m*along<.94)continue
       const t=((x-r.x)*d+(z-r.z)*c)/along
       if(t<-.0001||t>r.l+.0001||r.d+t<begin||r.d+t>end)continue
       if(hypot(r.x+t*sin(r.a)-x,r.z+t*cos(r.a)-z)>1.3)continue
       rail.junctions.push({...j,at:r.d+t+clear,...j.gaps&&{gaps:[clear,gap(j,-m)]}})
       break
     }
   }
 }
 rail.junctions.sort((a,b)=>a.at-b.at)
}
function tramways(city,lines,tracks,height){
 const list=(city.map?.rails??[]).filter(([kind,,f])=>kind==='tram'&&!(f?.top>0)&&!f?.service).map(([,p,f])=>({p,over:+!!f?.bridge}))
 if(!list.length)return
 const row=vehicles[vehicleId('streetcar')],lanes=city.routes.filter(p=>!p.circuit).map(path=>({path,all:lanesOf(path,city.left)}))
 const laneAt=([x,z,a])=>{
   for(const {path,all} of lanes)for(const e of path.tx){
     const X=x-e.x,Z=z-e.z,v=X*sin(e.a)+Z*cos(e.a),along=cos(a-e.a)
     if(e.bridge||v<0||v>e.l||abs(along)<.94||oneWay(path)&&along<0)continue
     const m=along>0?1:-1,u=(X*cos(e.a)-Z*sin(e.a))*m,k=all.findIndex(o=>abs(o-u)<1.3)
     if(k>=0)return {lane:[path.index,m,k].join(' '),rank:path.w}
   }
   return null
 }
 for(const [i,chain] of chains(list).entries()){
   const dots=dotted(chain,.5,1),own={lane:'rail '+i,rank:9}
   for(const [a,b] of runs(dots.length,k=>dryAt(city,dots[k][0],dots[k][1],list[dots[k][3]].over),120)){
     const named=lanesAlong(b-a+1,k=>laneAt(dots[a+k])??own)
     if(!named.length)continue
     const rail=drawn(dots.slice(a,b+1).map(([x,z,,o])=>[x,z,list[o].over]),named)
     sharedSignals(rail,lanes)
     const line=prepare(compile(rail,false,height),row)
     tracks.push({kind:'tram',line:lines.push(line)-1,x:dots[a][0],z:dots[a][1]})
   }
 }
}
// The stops of the map on the street that they stand at, on the side of those who
// drive past them.
function halts({routes,map,left}){
 for(const [x,z] of map?.things?.busstop??[]){
   let best=6,found=null
   for(const path of routes)if(!path.circuit)for(const e of path.tx){
     const X=x-e.x,Z=z-e.z,v=X*sin(e.a)+Z*cos(e.a),u=X*cos(e.a)-Z*sin(e.a),d=abs(u)-.56*(e.w??path.w)
     if(e.bridge||v<0||v>e.l||d<-2||d>=best)continue
     best=d;found={path,at:e.d+v,m:oneWay(path)?1:Math.sign(u)*(left?-1:1)}
   }
   if(!found)continue
   const {path,at,m}=found,list=path.stops??=[]
   // Two poles beside one another are one stop.
   if(!list.some(k=>k.m===m&&abs(k.at-at)<25))list.push({at,m})
 }
}
// Everything that moves needs a way, and all of them are worked out with the map.
// Whatever is drawn by lot for a street follows from where it lies. A map that is built
// again, for an eye at another place or for another hour, keeps its plan, and with it
// the streets and crossings that the plan is about.
const plans=new WeakMap()
export function planTraffic(city,s,sample){
 const {map,routes,crosses,boundaries}=city,own=JSON.stringify([s.seed,s.ox,s.oz,city.left,crosses,routes.map(r=>[r.d,r.tx.length,r.tx[0].x,r.tx[0].z])]),last=map&&plans.get(map)
 if(last?.own===own&&last.boundaries.length===boundaries.length&&last.boundaries.every((v,i)=>v===boundaries[i])){
   city.routes=last.routes;city.crosses=last.crosses
   return last.plan
 }
 const plan=planned(city,s,sample)
 if(map)plans.set(map,{own,routes,crosses,boundaries,plan})
 return plan
}
// How high the ground lies for whoever drives. Beyond the level town a street leans with
// the land, on a bed as thick as streets.js gives it. Whoever is on a bridge drives over
// whatever is highest there.
const BED=.104
function groundOf(map){
 if(!map?.ground?.y)return null
 return (x,z,bridge)=>{
   const y=landAt(map,x,z),land=map.ground.graded?y+.02:abs(y)<.06?0:y+BED
   return bridge?max(land,heightAt(map.ground,x,z,Infinity)):land
 }
}
function planned(city,{seed=1,ox=0,oz=0},sample){
 for(const [i,path] of city.routes.entries()){
   const e=path.tx[0]
   path.index=i
   path.seed=lotSeed(seed,round((e.x+ox)*10),round((e.z+oz)*10),round(e.a*1000))
 }
 halts(city)
 const height=groundOf(city.map),plan=planWays(city,height),laps=planLaps(city,sample),tracks=plan.tracks=[]
 cyclePaths(city,laps,plan.lines,tracks,height)
 laps.push(...planWalks(city,laps,{seed,ox,oz}))
 tramways(city,plan.lines,tracks,height)
 boatWays(city,plan.lines,tracks)
 // Several lines may begin at the same place.
 const begun=new Map()
 for(const t of tracks){
   const at=[round((t.x+ox)*10),round((t.z+oz)*10)],n=begun.get(at.join())??0
   begun.set(at.join(),n+1);t.seed=lotSeed(seed,...at,809+1009*n)
 }
 const used=conflicts(plan.lines,city.crosses,laps),{parked,bays}=planParking(city,{...plan,laps},used)
 for(const lap of laps)if(lap.room){lap.ease=easeOf(lap);lap.wide=wideOf(lap)}
 return {...plan,laps,parked:[...parked,...moorings(city,used)],bays}
}
function unplanned(way){
 return prepare(compile(way),'car',{zones:[],prior:[]})
}
// The way of a route that was not planned: a street and a side of it, or a line.
export function wayOf({line,path,m=1,offset=0,drive}){
 if(line)return line
 const known=drive?drive:path.ways??={},key=drive?'way':m+'/'+offset
 return known[key]??=unplanned(drive??laneLine({index:0,junctions:[],...path},m,0,false,offset))
}
