// A shoal is a set of ordinary animal records sharing a home range.
// Integrate in the water frame. The tail supplies thrust relative to
// the local current, but collisions and intercepts use ground speed.
// Work from the complete previous state, never the order of drawing.
import {speciesOf} from './species.js?v=a24778a34563'
import {impactHistory,impactPacket,waterChart,waterBase,basinFloor} from './water.js?v=a24778a34563'
import {submergedFlow} from './eddies.js?v=a24778a34563'
import {displace,pressureSources,pressureFlow,throughGills,mouthOffset} from './displacement.js?v=a24778a34563'
import {hullsOf,hullsAt,changedHulls,shellAt,slideUnder} from './immersion.js?v=a24778a34563'
import {grassBeds,bendBed,obscurity} from './grass-beds.js?v=a24778a34563'
import {stirred} from './stir.js?v=a24778a34563'
import {add} from './made.js?v=a24778a34563'
const {abs,cos,sin,atan2,exp,min,max,sqrt,hypot,round,floor,PI}=Math
const tau=2*PI,angle=x=>x-tau*round(x/tau),limit=(v,r)=>min(r,max(-r,v))
const ramp=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
const hz=24,dt=1/hz,page=4*hz,span=300*hz,lead=8*hz,blend=8*hz,keep=2,quiet=[]
// Same first 14 slots as a swimmer's skin, then quarry and swim speed.
// [alarm, cycles, recovery, effort, fatigue, quarry, speed, braking]
// start at 9. Relative gape and opening rate occupy 17 and 18.
const stride=19
export const shoalMemory=(span+lead+blend)/hz+4
const hunts=new Map([['trout','minnow']])
const owns=r=>r.does?.shoal&&(r.what==='animal:trout'||r.what==='animal:minnow')&&!r.does.path
export const hasShoal=s=>s.made?.some(owns)
const cache=new Map()

export function stageShoal(s,x=19.98,z=12.55,count=16){
 const y=waterBase(s,x,z),fish=[]
 const does={shoal:'inlet',roam:1.02,since:s.time,flowTurning:true}
 // A phyllotactic disc supplies separated initial conditions. No fish
 // is designated as the leader or as the target of the trout.
 for(let i=0;i<count;i++){
   const a=2.39996323*i,r=.082*sqrt(i)
   fish.push({what:'animal:minnow',at:[x+.16+r*cos(a),y-.104-.024*sin(9*a),z+.72*r*sin(a)],
     turn:2.8+.37*sin(3*a),does})
 }
 fish.push({what:'animal:trout',at:[x-.68,y-.242,z+.39],turn:2.04,does})
 const bed=basinFloor(s,x,z)??y-1.45
 fish.push({what:'shape:gravel',at:[x,bed,z],size:[19.2,max(.08,y-bed-.33),18],does:{seed:s.seed,fixed:true,crown:6,planted:true}})
 return add(s,fish)
}
function member(r){
 const row=speciesOf(r.what.slice(7)),k=typeof r.size==='number'?max(.05,round(r.size*(r.size<.3?20:10))/(r.size<.3?20:10)):1
 const L=row.long*k,x=r.at[0],z=r.at[2],y=r.at[1]+.5*k*row.tall
 return {id:r.id,since:Number.isFinite(r.does.since)?r.does.since:0,name:row.name,x,y,z,L,yaw:r.turn[0],prey:hunts.get(row.name),
   cruise:row.speeds.swim*sqrt(k),top:row.speeds.top*sqrt(k),mass:row.mass*k**3,
   seed:tau*(.61803398875*r.id%1)}
}

function colony(s,records,trial){
 const relay=trial?.mute?0:.83,hear=trial?.hear
 // Isolate the sources of alignment in a private school. Turning
 // off social steering leaves contact and the water field intact.
 const senseLengths=trial?.social===false?0:5
 const match=trial?.matching===false?0:.88,predict=trial?.prediction===false?0:.23
 const fish=records.map(member),count=fish.length,width=count*stride
 const cx=fish.reduce((a,p)=>a+p.x,0)/count,cz=fish.reduce((a,p)=>a+p.z,0)/count
 const {since,roam,flowTurning}=records[0].does
 // The journal records the rule with the initial conditions.
 // Existing saved schools retain their original velocity response.
 const turns=flowTurning===true
 const start=Number.isFinite(since)?since:0
 const radius=max(.1,Number(roam)||1,...fish.map(f=>hypot(f.x-cx,f.z-cz)))
 const level=waterBase(s,cx,cz),bed=basinFloor(s,cx,cz)
 if(bed===null)return null
 // A still inlet has no imposed current or eddies. The swimmers
 // continue to displace water and to turn in each other's flow.
 const current=trial?.still?null:waterChart(s)?.current,packet=impactPacket(s)
 const ox=s.ox||0,oz=s.oz||0
 const stamp={...s},cells=[],blocks=new Map()
 const beds=grassBeds(s).filter(b=>hypot(b.x-cx,b.z-cz)<radius+b.radius+b.length)
 const intake=new Int32Array(count),cover=[],displaced=pressureSources(count+fish.filter(f=>f.prey).length)
 const saved=new Map()
 let bridge=null

 // A narrow band of vertical water belongs to each fish. If all
 // steering failed, the contact solver still separates two centres
 // inversely by mass, and keeps an animal inside its home pool.
 function project(p,k,shell,rounds=18){
   for(let pass=0;pass<(turns?rounds:9);pass++){
     let worst=0
     for(let i=0,j=k;i<count;i++,j+=stride){
       const f=fish[i]
       for(let h=0,l=k;h<i;h++,l+=stride){
         // Capsules keep the side-by-side spacing small while
         // preventing a turning nose from passing through a flank.
         const g=fish[h],ri=.34*f.L,rh=.34*g.L,d=.136*(f.L+g.L)
         const x=p[j]-p[l],y=p[j+1]-p[l+1],z=p[j+2]-p[l+2]
         if(x*x+y*y+z*z>=(ri+rh+d)**2)continue
         const c=sin(p[j+6]),s=cos(p[j+6]),C=sin(p[l+6]),S=cos(p[l+6])
         const dot=c*C+s*S,u=x*c+z*s,v=x*C+z*S
         const b=limit((dot*v-u)/max(1e-10,1-dot*dot),ri)
         const a=limit(v+b*dot,rh),e=limit(a*dot-u,ri)
         const X=x+c*e-C*a,Z=z+s*e-S*a
         const len=hypot(X,y,Z)
         if(len>=d)continue
         const scale=(d-len)/(len||1),w=g.mass/(f.mass+g.mass)
         let U=(len?X:1)*scale,V=Z*scale,H=y*scale
         if(pass===9&&d-len>.04*d&&abs(y)>=.9*len){
           // Axis crossings push almost vertically. At the free
           // surface a third body below can block that correction.
           // At the present height each capsule needs this much
           // horizontal clearance. Project on both side normals
           // and take the shorter of the two separating moves.
           const gap=sqrt(max(0,d*d-y*y)),sine=abs(c*S-s*C)
           const side=x*s-z*c,other=x*S-z*C
           const a=gap+rh*sine-abs(side),b=gap+ri*sine-abs(other)
           const normal=a<=b,shift=normal?(side<0?-a:a):(other<0?-b:b)
           U=shift*(normal?s:S);V=-shift*(normal?c:C);H=0
         }
         p[j]+=w*U;p[j+2]+=w*V;p[l]-=(1-w)*U;p[l+2]-=(1-w)*V
         p[j+1]+=w*H;p[l+1]-=(1-w)*H
         worst=max(worst,d-len)
       }
       if(shell)worst=max(worst,slideUnder(shell,p,j,f.L))
       p[j+1]=min(level-.19*f.L-.025,max(bed+.2*f.L,p[j+1]))
       const x=p[j]-cx,z=p[j+2]-cz,r=hypot(x,z)
       if(r>radius){
         p[j]=cx+x*radius/r;p[j+2]=cz+z*radius/r;worst=max(worst,r-radius)
       }
     }
     if(worst<1e-5)break
   }
 }
 // The controlled releases compare different math libraries over
 // hundreds of contacts. Snap only the private trial state after
 // contact, then derive velocity from the saved positions. A step
 // in position is about 60 nm. Interactive histories never opt in.
 function roundState(p,k){
   const f=2**24
   for(let j=k;j<k+width;j++)p[j]=round(p[j]*f)/f
 }
 function initial(p){
   for(let i=0,j=0;i<count;i++,j+=stride){
     const {x,y,z,L,yaw,cruise,seed}=fish[i]
     p[j]=x;p[j+1]=min(level-.19*L-.025,max(bed+.2*L,y));p[j+2]=z
     p[j+3]=cruise*.55*sin(yaw);p[j+5]=cruise*.55*cos(yaw)
     p[j+6]=yaw;p[j+10]=seed/tau;p[j+12]=.35;p[j+14]=-1;p[j+15]=cruise*.55
   }
   project(p,0)
 }

 const free=new Float64Array(width)
 function step(p,k,time,events,hulls,shell){
   // Advance from the corrected boundary, preserving the free
   // endpoint that the preceding interval interpolates towards.
   if(shell){free.set(p.subarray(k-width,k));project(p,k-width,shell)}
   stamp.time=time;cells.length=0
   // Build the pressure field before moving any of the neighbours.
   let cursor=0
   for(let i=0;i<count;i++){
     const a=k-width+stride*i,f=fish[i]
     cursor=displace(displaced,cursor,f,p,a)
     if(f.prey){intake[i]=cursor+mouthOffset;cursor=throughGills(displaced,cursor,f,p,a)}
   }
   if(events.length)stirred(stamp,current,[cx,level,cz],q=>cells.push(q),events)
   for(let i=0;i<beds.length;i++)cover[i]=bendBed(beds[i],current,time,cells,displaced,hulls)
   for(let i=0,j=k;i<count;i++,j+=stride){
     const f=fish[i],{prey,L,seed,cruise,top}=f,a=j-width
     const x=p[a],y=p[a+1],z=p[a+2],vx=p[a+3],vz=p[a+5],theta=p[a+6]
     const dx=sin(theta),dz=cos(theta),depth=level-y
     const w=submergedFlow(current,x,z,time,depth,.16*L,cells,level)
     const tx=turns?dx:0,tz=turns?dz:0
     pressureFlow(displaced,w,x,y,z,.09*L,f.id,tx,tz)
     if(hulls)pressureFlow(hulls,w,x,y,z,.09*L,-1,tx,tz)
     // Station keeping, alignment and local packing. An alarm spreads
     // only one neighbour per tick and loses strength at each transfer.
     let gx=0,gz=0,avoidX=0,avoidZ=0,weight=0,alarm=p[a+9]*exp(-dt/.48)
     let best=Infinity,target=-1,threat=0,sender=null
     const rest=max(0,p[a+11]-dt),tired=p[a+13]
     for(let h=0,b=k-width;h<count;h++,b+=stride){
       if(h===i)continue
       const g=fish[h],u=p[b]-x,v=p[b+2]-z,Y=p[b+1]-y
       const r2=u*u+v*v+Y*Y
       if(f.name===g.name){
         const sense=senseLengths*L
         if(r2>=sense*sense)continue
         const share=(1-r2/(sense*sense))**2
         const du=p[b+3]-vx,dv=p[b+5]-vz
         const closest=min(predict,max(0,-(u*du+v*dv)/(.01+du*du+dv*dv)))
         const X=u+du*closest,Z=v+dv*closest,d=hypot(X,Z,Y)
         const apart=1.9*max(0,(.69*(L+g.L)-d)/L)/(d+.1*L)
         gx+=share*(1.27*u+match*du);gz+=share*(1.27*v+match*dv)
         avoidX-=X*apart;avoidZ-=Z*apart;weight+=share
         const heard=p[b+9]*relay*share
         if(heard>alarm){alarm=heard;sender=g.id}
       }else if(prey===g.name){
         // A narrower bearing and continuity of attention matter as
         // well as range. Look a fraction of a second ahead.
         const r=sqrt(r2),dot=(dx*u+dz*v)/(r||1)
         if(dot<=-.45||r>=1.65)continue
         let cost=r+.33*(1-dot)-(p[a+14]===h?.11:0)
         if(cost>=best)continue
         // Measure intervening leaves from just behind the snout.
         // A target immediately in front of the eyes can come back
         // into view even when both fish are among the stems.
         const X=.34*L*dx,Z=.34*L*dz
         let shade=0
         for(const b of cover)shade+=obscurity(b,x+X,y,z+Z,u-X,Y,v-Z)
         cost+=1.8*shade
         if(shade<.46&&cost<best){best=cost;target=h}
       }else if(g.prey===f.name){
         // React to a closing mouth, including its heading and depth.
         const port=intake[h],U=displaced[port]-x,V=displaced[port+2]-z
         const d=hypot(U,V,displaced[port+1]-y),speed=-(U*(p[b+3]-vx)+V*(p[b+5]-vz))/(d||1)
         const gain=ramp((.321+.18*limit(speed,1)-d)/.31)
         threat=max(threat,gain)
         avoidX-=gain*3*U/(d+.01);avoidZ-=gain*3*V/(d+.01)
       }
     }
     if(weight>.1){gx/=weight;gz/=weight}
     let shock=0
     for(const [X,Z,at,power=1] of events){
       const age=time-at
       if(age<=0||age>=4)continue
       const u=x-(X-ox),v=z-(Z-oz),r=hypot(u,v)
       const gain=min(1,5*power*packet(r,age)*exp(-depth/.26))
       shock=max(shock,gain)
       avoidX+=gain*4*u/(r+.018);avoidZ+=gain*4*v/(r+.018)
     }
     // Record only in the paired study. Positions projected for
     // display can differ from the inputs to this contact step.
     if(hear&&!prey)hear(time,f.id,sender,alarm,shock,threat)
     alarm=max(alarm,shock,threat)
     const homeX=cx-x,homeZ=cz-z,r=hypot(homeX,homeZ)
     const edge=ramp((r/radius-.55)/.39)
     const sway=.6*sin(.84*time+seed)+.28*sin(2.34*time-2*seed)
     let ux=.38*dx+.23*dz*sway+gx/cruise,uz=.38*dz-.23*dx*sway+gz/cruise
     let speed=cruise*.76,aimY=f.y-.045*alarm+.014*sin(2*time+seed)
     let pause=rest,reach=0
     if(prey){
       if(target>=0&&rest===0&&alarm<.35){
         const b=k-width+stride*target
         const ahead=min(.32,.12+.2*best)
         ux=(p[b]-x+ahead*(p[b+3]-w.vx))*3
         uz=(p[b+2]-z+ahead*(p[b+5]-w.vz))*3
         aimY=p[b+1]
         const bearing=(ux*dx+uz*dz)/(hypot(ux,uz)||1)
         speed=cruise*(.51+2.68*ramp((.97-best)*1.5)*ramp(bearing))
         const port=intake[i],X=p[b]-displaced[port],Y=p[b+1]-displaced[port+1],Z=p[b+2]-displaced[port+2]
         const gap=hypot(X,Y,Z)
         // How much of the target crosses the approaching mouth?
         // Follow its transverse and vertical motion over the opening
         // stroke. A minnow passing behind a cheek cannot trigger it.
         const U=X+.061*(p[b+3]-vx),V=Z+.061*(p[b+5]-vz)
         const aheadOfJaw=(U*dx+V*dz)/L
         const offset=(U*dz-V*dx)/L
         const height=(Y+.061*(p[b+4]-p[a+4]))/L
         reach=ramp((.39-aheadOfJaw)/.26)*ramp((aheadOfJaw+.16)/.12)*
           ramp(1-(offset/.22)**2-(height/.17)**2)*ramp(speed/cruise)
         if(gap<.055||tired>.73)pause=1.65+1.1*tired
       }else{
         ux=dx+.32*dz*sway+2*homeX;uz=dz-.32*dx*sway+2*homeZ
         speed=cruise*.58
       }
     }
     // Cover competes with schooling and escape. A frightened
     // minnow can enter between the leaves. The longer, deeper
     // trout has to turn aside or slow down to get through.
     let brush=0
     for(const b of cover){
       const u=b.x-x,v=b.z-z,d2=u*u+v*v
       if(d2>(b.wide+3*L)**2)continue
       if(prey){
         // The whole head has to pass. Take the closest approach
         // from the eyes to the projected mouth at the end of a short
         // reaction interval, in coordinates of the bent grass clump.
         const tip=intake[i],rx=b.wide+.13*L,ry=b.tall+.12*L
         const X=x+.31*L*dx-b.x,Y=y-b.y,Z=z+.31*L*dz-b.z
         const D=displaced[tip]+.16*vx-b.x-X
         const E=displaced[tip+1]+.16*p[a+4]-b.y-Y
         const F=displaced[tip+2]+.16*vz-b.z-Z
         const ratio=(rx/ry)**2
         const t=max(0,min(1,-(X*D+Y*E*ratio+Z*F)/(.0001+D*D+E*E*ratio+F*F)))
         const A=X+t*D,C=Y+t*E,B=Z+t*F
         const drag=b.density*ramp(1-(A*A+B*B+C*C*ratio)/(rx*rx))
         brush=max(brush,drag)
         ux+=3.6*drag*A/b.wide;uz+=3.6*drag*B/b.wide
       }else if(alarm>.02){
         const d=sqrt(d2)
         const reach=alarm*ramp((b.wide+3*L-d)/(2.6*L))*ramp((b.y+b.tall-y+.22)/.28)
         ux+=2.3*reach*u/(d+.65*L);uz+=2.3*reach*v/(d+.65*L)
         aimY+=reach*(b.y+.38*b.tall-aimY)
       }
     }
     const pull=(.21+4*edge)/radius
     ux+=pull*homeX+avoidX-.86*w.vx/cruise
     uz+=pull*homeZ+avoidZ-.86*w.vz/cruise
     const confidence=min(1,hypot(ux,uz))
     const sprint=prey?.41:.81
     speed=min(top,max(speed,sprint*top*alarm))*(1-.59*tired)*(.54+.46*confidence)
     const turn=angle(atan2(ux,uz)-theta)
     // Use the cross-flow gradient from the same previous tick as
     // the displacement. Keep the joint turn within the body limit.
     const yaw=theta+limit(turn*(prey?.27:.42)+dt*(w.yawRate??0),(prey?4.5+2*alarm:8+6*alarm)*dt)
     speed*=(.26+.74*max(0,cos(turn)))*(1-.56*brush)
     const old=p[a+15]
     speed=old+limit(speed-old,(prey?3.6:4.5)*dt)
     const vy=w.vy+limit((aimY-y)*(prey?3.6:5),.32*speed)
     const X=speed*sin(yaw)+w.vx,Z=speed*cos(yaw)+w.vz
     p[j]=x+X*dt;p[j+1]=min(level-.19*L-.025,max(bed+.2*L,y+vy*dt));p[j+2]=z+Z*dt
     // Fraction of the available deceleration in use. The fin
     // musculature takes several ticks to deploy and fold again.
     const brake=max(0,(old-speed)/((prey?3.6:4.5)*dt))
     p[j+16]=.7*p[a+16]+.3*min(1,brake)
     const change=(reach-p[a+17])*(reach>p[a+17]?.64:.41)
     p[j+17]=p[a+17]+change;p[j+18]=max(0,change)*hz
     p[j+15]=speed;p[j+6]=yaw;p[j+7]=atan2(vy,speed+.08);p[j+8]=.72*p[a+8]+.28*limit(1.8*(yaw-theta),.5)
     p[j+9]=alarm;p[j+10]=p[a+10]+dt*max(.3,.5*(old+speed)/(.7*L))
     p[j+11]=pause;p[j+12]=min(1,.28+.48*speed/cruise+.26*abs(turn))
     p[j+13]=max(0,min(1,tired+dt*(1.34*(speed/cruise-1)**2*(speed>cruise)-.24)))
     p[j+14]=prey&&pause===0&&alarm<.35?target:-1
   }
   project(p,k)
   if(trial?.stable)roundState(p,k)
   for(let i=k;i<k+width;i+=stride){
     for(let d=0;d<3;d++)p[i+3+d]=(p[i+d]-p[i-width+d])*hz
   }
   if(shell)p.set(free,k-width)
 }

 // Keep four seconds dense and just one state per page further
 // back. A normal frame advances from the last tick, a local seek
 // needs at most one page. Dropping this cache cannot change a pose.
 function inputs(b,rows,hulls){
   const first=changedHulls(b,hulls)
   if(first<Infinity)invalidate(b,first)
   if(b.source===rows)return
   b.source=rows
   const after=start+b.first*dt-4
   const next=rows.filter(r=>r[2]>after)
   const old=b.events
   let i=0
   while(i<old.length&&i<next.length){
     const a=old[i],q=next[i]
     if(a.length!==q.length||a.some((v,j)=>v!==q[j]))break
     i++
   }
   if(i===old.length&&i===next.length)return
   const at=min(old[i]?.[2]??Infinity,next[i]?.[2]??Infinity)
   b.events=next.map(q=>q.slice())
   invalidate(b,at)
 }
 function invalidate(b,at){
   const known=max(0,floor((at-start)*hz)-b.first)
   if(bridge)bridge.done=min(bridge.done,max(-1,floor((at-start)*hz)-bridge.first))
   b.frames.length=min(b.frames.length,1+floor(known/page))
   if(b.offset>known)b.offset=-1
   else b.done=min(b.done,known-b.offset)
   for(const t of saved.keys())if(t>=at-dt)saved.delete(t)
 }
 function stream(n,rows,hulls){
   let b=blocks.get(n)
   if(!b){
     if(blocks.size>=keep){
       saved.clear()
       const oldest=blocks.keys().next().value
       b=blocks.get(oldest);blocks.delete(oldest)
     }else b={p:new Float64Array(width*(page+1))}
     const frame=new Float64Array(width)
     initial(frame)
     Object.assign(b,{first:n*span-(n?lead:0),frames:[frame],offset:-1,events:[],source:null})
   }else blocks.delete(n)
   blocks.set(n,b)
   inputs(b,rows,hulls)
   return b
 }
 function advance(b,end){
   const {events,offset,first,p}=b
   while(b.done<end){
     const time=start+(first+offset+(++b.done-.5))*dt
     // Only the four-second pressure packet can still be present.
     let lo=0,hi=events.length
     while(lo<hi){
       const m=(lo+hi)>>1
       if(events[m][2]<=time-4)lo=m+1
       else hi=m
     }
     let stop=lo
     while(stop<events.length&&events[stop][2]<time)stop++
     // A sample released part way through the step cannot affect
     // the pose interpolated before its release. Hold the boundary
     // from the beginning of the fish tick, including on a cold seek.
     step(p,b.done*width,time,stop===lo?quiet:events.slice(lo,stop),hullsAt(b.tape,time-.5*dt),shellAt(b.tape,time-.5*dt))
   }
 }
 function history(b,tick){
   const i=tick-b.first,k=floor(i/page)
   while(k>=b.frames.length){
     const a=b.frames.length-1
     if(b.offset!==page*a){b.offset=page*a;b.p.set(b.frames[a]);b.done=0}
     advance(b,page)
     b.frames.push(b.p.slice(page*width))
   }
   if(b.offset!==k*page){b.offset=k*page;b.p.set(b.frames[k]);b.done=0}
   advance(b,i-b.offset+1)
   return (i-b.offset)*width
 }
 // Bound cold seeks even days from the onset. Advance the next
 // window alongside the present one before the handoff. At the
 // join, fix ONE turn and tail phase offset per animal. Taking a
 // fresh shortest arc every frame flips antiparallel headings.
 function handoff(a,b,i,n){
   const joint=n*span,fromA=lead/page,fromB=(joint-b.first)/page
   if(!bridge||bridge.first!==joint)
     bridge={first:joint,done:-1,p:new Float64Array((blend+1)*width),wish:new Float64Array(width)}
   const {p,wish}=bridge
   while(bridge.done<i){
     const m=++bridge.done,j=joint+m,k=m*width,t=m/blend,w=ramp(t)
     const at=history(a,j),bt=history(b,j)
     const firstA=a.frames[fromA],firstB=b.frames[fromB]
     for(let h=0;h<width;h++){
       const d=h%stride,A=a.p[at+h],B=b.p[bt+h]
       const turn=d===6?tau:d===10?1:0
       const shift=turn?turn*round((firstB[h]-firstA[h])/turn):0
       const goal=d===14?(w<.5?B:A):B+w*(A+shift-B)
       // A capsule pushed off the nominal curve must travel round
       // the obstacle, not jump through its medial axis next tick.
       // Return smoothly to the curve once the bodies are clear.
       const correction=m&&d<3?p[k-width+h]-wish[h]:0
       wish[h]=goal
       p[k+h]=goal+.86*ramp((1-t)*8)*correction
     }
     if(!m)continue
     // Two individually feasible schools can cross during a handoff.
     // Allow the rare dense stack extra passes to converge here.
     project(p,k,null,64)
     for(let h=k;h<k+width;h+=stride)
       for(let d=0;d<3;d++)p[h+3+d]=(p[h+d]-p[h-width+d])*hz
   }
   return p
 }
 function sample(time,rows,hulls){
   const t=max(0,(time-start)*hz),n=floor(t/span),u=t-n*span
   const i=floor(t),frac=t-i
   const a=stream(n,rows,hulls),b=n&&u<blend?stream(n-1,rows,hulls):null
   if(saved.has(time))return saved.get(time)
   const at=b?floor(u)*width:history(a,i)
   const p=b?handoff(a,b,floor(u)+1,n):a.p
   if(u>=span-lead)history(stream(n+1,rows,hulls),i)
   const v=new Float64Array(width)
   for(let j=0;j<width;j++){
     const x=p[at+j]
     v[j]=j%stride===14?x:x+(p[at+width+j]-x)*frac
   }
   project(v,0,shellAt(hulls,time))
   const out=new Map()
   for(let i=0;i<count;i++){
     const body=fish[i],state=v.subarray(i*stride,(i+1)*stride)
     out.set(body.id,{body,state,target:fish[state[14]]?.id})
   }
   if(saved.size>=24)saved.delete(saved.keys().next().value)
   saved.set(time,out)
   return out
 }
 return sample
}
// Read a series of past body states from one immutable water history.
// A wake is sampled on a separate 4 Hz clock, independent of redraws.
export function shoalHistory(s,from=s.time,until=s.time,trial){
 if(!hasShoal(s))return null
 const groups=new Map(),systems=[]
 for(const r of s.made)if(owns(r)){
   const name=r.does.shoal
   if(!groups.has(name))groups.set(name,[])
   const list=groups.get(name)
   if(list.length<48)list.push(r)
 }
 const rows=impactHistory(s,shoalMemory+max(0,s.time-from)).filter(r=>r[2]>=from-shoalMemory&&r[2]<=until)
 const chart=waterChart(s),hulls=hullsOf(s)
 for(const records of groups.values()){
   records.sort((a,b)=>a.id-b.id)
   // A trial can inspect alarm or isolate steering rules. Never
   // share its pages with a camera, replay or another trial.
   if(trial){
     const sample=colony(s,records,trial)
     if(sample)systems.push(sample)
     continue
   }
   const key=JSON.stringify([s.ox,s.oz,s.seed,s.date,records,s.made.filter(r=>r.what==='shape:gravel')])
   let slot=cache.get(key)
   if(!slot||slot.chart!==chart){
     if(cache.size>=5)cache.delete(cache.keys().next().value)
     slot={chart,at:colony(s,records)};cache.set(key,slot)
   }
   if(slot.at)systems.push(slot.at)
 }
 if(!systems.length)return null
 if(systems.length===1)return time=>systems[0](time,rows,hulls)
 return time=>{
   const all=new Map()
   for(const system of systems)for(const [id,f] of system(time,rows,hulls))all.set(id,f)
   return all
 }
}
export function shoalAt(s,time=s.time){
 return shoalHistory(s,time,time)?.(time)??null
}
