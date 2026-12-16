// Metres, seconds and radians. Paths give free-flow positions. The contact
// solver owns the positions and velocities consumed by every rendering path.
import {stopping} from './junctions.js?v=e18846b59080'
import {inside} from './mapdata.js?v=e18846b59080'
import {barriers} from './lettering.js?v=e18846b59080'
import {halfSizes} from './stage.js?v=e18846b59080'
const {abs,min,max,sqrt,floor,cos,sin,PI}=Math
export const vehicleModel=seed=>seed<.154?1:2+floor(seed*87)%6
export const lengths=[0,2.13,1.76,2.15,2.33,2.19,2.12,2.48]
export const widths=[0,.875,.875,.875,.875,.948,.932,.987]
const mod=(t,n)=>t-floor(t/n)*n
const cell=x=>floor(x/6)
const index=(i,j)=>i*4096+j
function put(map,i,j,o){
 const k=index(i,j),list=map.get(k)
 if(list)list.push(o);else map.set(k,[o])
}
function box(map,x,z,w,l,c,d,top=2){
 const body={x,z,w,l,c,d,top,stamp:0}
 const a=w*abs(c)+l*abs(d),b=l*abs(c)+w*abs(d)
 for(let i=cell(x-a);i<=cell(x+a);i++)for(let j=cell(z-b);j<=cell(z+b);j++)put(map,i,j,body)
}
function boundaries(city){
 const map=new Map(),tree=city.static
 for(let k=tree[1];k<tree.length;k+=16){
   // The tapered trunk is a type-9 volume rather than a box. Reserve
   // the low stem only. Elevated limbs and leaf volumes are passable.
   if(tree[k+3]===9&&tree[k+10]>=126&&tree[k+10]<=128){
     if(tree[k+1]+tree[k+5]<.26||tree[k+1]-tree[k+5]>1.8||tree[k+4]<.06)continue
     box(map,tree[k],tree[k+2],tree[k+4],tree[k+6],1,0)
     continue
   }
   if((tree[k+3]!==1&&tree[k+3]!==7)||tree[k+1]-tree[k+5]>2.2||tree[k+1]+tree[k+5]<.12)continue
   box(map,tree[k],tree[k+2],tree[k+4],tree[k+6],tree[k+7],tree[k+8],tree[k+1]+tree[k+5])
 }
 return map
}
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
function lane(a,travel){
 const {drive}=a.route,path=drive||a.route.path,m=drive?1:a.route.m,offset=drive?0:a.route.offset
 a.travel=mod(travel,path.d)
 const pos=m>0?a.travel:path.d-a.travel,segments=path.tx
 let i=0
 while(i+1<segments.length&&segments[i].d+segments[i].l<pos)i++
 const line=segments[i],d=sin(line.a),c=cos(line.a),k=pos-line.d
 a.x=line.x+d*k+c*offset;a.z=line.z+c*k-d*offset
 a.angle=line.a+(m<0?PI:0);a.c=m*c;a.d=m*d
 a.bridge=line.bridge;a.segment=i
}
function advance(a,t,dt,others){
 const {drive,cruise}=a.route,path=drive||a.route.path,m=drive?1:a.route.m
 let space=min(18,stopping(path,a.travel,m,t,a.speed,a.l))
 if(path.cross!==undefined){
   const stop=(m===1?path.cross:path.d-path.cross)-2.55-a.l
   const dist=mod(stop-a.travel,path.d),phase=t%28
   if(phase<14||phase>26&&dist>a.speed*.36)space=min(space,dist)
 }
 let stationary=Infinity
 const corner=path.corner
 const approach=corner?corner.enter-a.travel:Infinity
 for(const b of others){
   const distance=gap(a,b,38)
   if(b.car&&b.speed<1&&a.c*b.c+a.d*b.d>.77)stationary=min(stationary,distance)
   space=min(space,distance)
   // Yield before entering a side road or roundabout. Predict conflicting
   // trajectories from the other driver's closing speed, even off axis.
   if(!b.car||!corner?.yield||approach<0||approach>13||b.speed<1.3)continue
   const e=path.tx.find(e=>e.d>=corner.exit-.0001)
   if(!e)continue
   const x=e.x-b.x,z=e.z-b.z,reach=x*b.d+z*b.c
   if(reach> -b.l&&reach<b.l+b.speed*2.3&&abs(x*b.c-z*b.d)<b.w+a.w)
     space=min(space,approach)
 }
 // Do not stop across the zebra stripes or in the box if the exit is full.
 for(const j of path.junctions||[]){
   const center=(m>0?j.at:path.d-j.at)-a.travel
   const curb=center-j.clear-a.l
   if(curb>=0&&stationary<center+j.clear+a.l+.8)space=min(space,curb)
 }
 const i=a.segment,next=path.tx[i],bend=path.tx[i+m]
 const curve=next&&bend?1-cos(next.a-bend.a):0
 const distance=next?(m>0?next.d+next.l-a.travel:path.d-a.travel-next.d):99
 let limit=curve>.045?sqrt(6/curve+6*max(0,distance-2)):cruise
 if(corner&&a.travel<corner.exit){
   const radius=(corner.exit-corner.enter)*.64
   limit=min(limit,sqrt(2.7*radius+6*max(0,approach-1)))
 }
 // Comfortable headway scales with speed. The hard contact bound below
 // remains in effect for unexpected stops and for irregular frame times.
 const buffer=.48+min(2.1,a.speed*.22)
 const desired=min(limit,cruise,sqrt(2*4.8*max(0,space-buffer)))
 const speed=min(a.speed+dt*2.9,max(a.speed-dt*6.4,desired))
 const step=min(max(0,space-.12),dt*(a.speed+speed)*.5)
 const original=a.travel
 if(step>0){
   lane(a,original+step)
   // A bend can change both the heading and the lateral offset. Reject
   // penetrations after the turn, including at the route's wrap point.
   for(const b of others)if(gap(a,b,.001)<0){lane(a,original);a.speed=0;return}
 }
 a.speed=space<=.12?0:min(speed,dt?max(0,space-.12)/dt:speed)
}
const STRIDE=8
export function resolveTraffic(s,city,queue){
 if(!queue.length){s.transit=null;return city.bodies=[]}
 const walls=city.walls??=boundaries(city),bins=new Map(),props=new Map()
 const [cx,cy,cz]=s.target
 for(const o of s.objects){
   if(barriers(o,(...shape)=>box(props,...shape)))continue
   const [w,h,l]=halfSizes(o)
   if(o.y-h<2.2&&o.y+h>.08)box(props,o.x,o.z,w,l,cos(o.angle),sin(o.angle),o.y+h)
 }
 if(cy<2.4)put(bins,cell(cx),cell(cz),{x:cx,z:cz,c:1,d:0,w:.35,l:.35,radius:.35})
 const prev=s.transit,key=[s.key,s.seed,s.people,s.traffic].join('/')
 const tile=[city.view?.x,city.view?.z].join('/')
 const delta=prev?.key===key?s.time-prev.time:Infinity
 const data=new Float64Array(((queue.at(-1)?.id??-1)+1)*STRIDE),cars=[],people=[],out=[],neighbors=[]
 let old=delta>=0&&delta<=.5?prev.data:null
 const dt=old?delta:0,reordered=old&&tile!==prev.tile
 // A new detail tile reorders streets by current distance. Match the
 // unchanged streams once on that boundary to preserve existing queues.
 if(reordered){
   const positions=new Map(),mapped=new Float64Array(data.length)
   for(let i=0;i<old.length;i+=STRIDE)if(old[i+7])positions.set(old[i],i)
   for(const a of queue){
     const i=positions.get(a.seed)
     if(i!==undefined)mapped.set(old.subarray(i,i+STRIDE),a.id*STRIDE)
   }
   old=mapped
 }
 const obstacles=JSON.stringify([s.target,s.objects,s.rain])
 const replay=dt===0&&old&&!reordered&&obstacles===prev.obstacles
 for(let i=0;i<queue.length;i++){
   const a=queue[i],j=a.id*STRIDE
   a.i=j;a.goalX=a.x;a.goalZ=a.z;a.cruise=a.speed
   a.hasPast=!!(old&&old[j]===a.seed&&old[j+7])
   if(replay&&!a.hasPast)continue
   a.c=cos(a.angle);a.d=sin(a.angle);a.stamp=0
   if(a.car){
     const model=vehicleModel(a.seed)
     a.w=widths[model]+.13;a.l=lengths[model]+.09
     if(a.hasPast){
       a.travel=old[j+3];a.speed=old[j+4];lane(a,a.travel)
       if(reordered&&(abs(a.x-old[j+1])>2.25||abs(a.z-old[j+2])>2.25)){
         a.hasPast=false;a.speed=a.cruise;lane(a,a.route.travel)
       }else{a.x=old[j+1];a.z=old[j+2]}
     }else if(a.route.drive)lane(a,a.route.travel)
     else a.travel=a.route.travel
     cars.push(a)
   }else{
     a.radius=s.rain*.69>a.seed*13%1?.465:.281
     a.w=a.l=a.radius
     if(a.hasPast&&(replay||abs(old[j+1]-a.x)<3.2&&abs(old[j+2]-a.z)<3.2)){
       a.x=old[j+1];a.z=old[j+2]
     }else a.hasPast=false
     people.push(a)
   }
   if(replay){
     a.vx=old[j+5];a.vz=old[j+6];a.speed=old[j+4]
     out.push(a);continue
   }
   if(a.hasPast)put(bins,cell(a.x),cell(a.z),a)
 }
 if(replay){city.bodies=out;return out}
 let stamp=city.contactStamp||0
 function collect(a,r){
   neighbors.length=0;stamp++
   const i0=cell(a.x-r),i1=cell(a.x+r),j0=cell(a.z-r),j1=cell(a.z+r)
   for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
     const k=index(i,j)
     for(let pass=0;pass<(props.size?3:2);pass++){
       const bucket=pass===0?bins.get(k):pass===1?walls.get(k):props.size?props.get(k):null
       if(!bucket)continue
       for(const b of bucket){
         if(b===a||b.stamp===stamp||b.skip)continue
         b.stamp=stamp
         if(b.top&&b.top<.2)continue
         if(b.radius||b.car){
           const dist=(a.x-b.x)**2+(a.z-b.z)**2
           if(dist>r*r)continue
         }
         neighbors.push(b)
       }
     }
   }
 }
 function dry(a){
   const {x,z}=a
   if(!city.water?.some(t=>x>t.x&&x<t.X&&z>t.z&&z<t.Z&&inside(x,z,t.p)))return true
   if(!a.car)return !!a.route?.bridge
   const {drive}=a.route,path=drive||a.route.path,m=drive?1:a.route.m,pos=m>0?a.travel:path.d-a.travel
   return !!path.tx.find(e=>e.d+e.l>=pos)?.bridge
 }
 function keep(a){
   const j=a.i
   a.vx=a.speed*a.d;a.vz=a.speed*a.c
   if(a.hasPast){
     if(dt===0){a.vx=old[j+5];a.vz=old[j+6];a.speed=old[j+4]}
     else if(!a.car){
       a.vx=(a.x-old[j+1])/dt;a.vz=(a.z-old[j+2])/dt
       const speed=sqrt(a.vx*a.vx+a.vz*a.vz)
       if(speed>2.8){a.vx*=2.8/speed;a.vz*=2.8/speed}
       a.speed=min(speed,2.8)
     }
   }
   data[j]=a.seed;data[j+1]=a.x;data[j+2]=a.z;data[j+3]=a.travel||0
   data[j+4]=a.speed;data[j+5]=a.vx;data[j+6]=a.vz;data[j+7]=1
   put(bins,cell(a.x),cell(a.z),a);out.push(a)
 }
 for(const a of cars){
   // A free-running car needs its braking distance plus body lengths.
   // Near merges, expand to cover incoming cross traffic. A stationary
   // queue does not need a full 42 x 42 metre search for every driver.
   const crossing=a.route.drive?.corner
   const full=crossing&&a.travel>crossing.enter-16&&a.travel<crossing.exit
   const search=full?21:min(21,8+.41*a.speed+a.speed*a.speed/9.6)
   collect(a,search)
   if(a.hasPast&&dt>0){
     const x=a.x,z=a.z
     advance(a,s.time,dt,neighbors)
     if(abs(x-a.x)>4||abs(z-a.z)>4)collect(a,21)
   }
   // Never place a newly arriving vehicle inside a reserved crossing,
   // building or player. Wait upstream if a lane position is occupied.
   let valid=false
   for(let k=0;k<5;k++){
     valid=true
     for(const b of neighbors)if(gap(a,b,.001)<-.00001){valid=false;break}
     if(valid)break
     if(a.travel<1.6)break
     lane(a,a.travel-1.6);a.speed=0;collect(a,8)
   }
   if(valid&&dry(a))keep(a);else a.skip=true
 }
 for(const a of people){
   collect(a,a.route?.crossing?8:4.2)
   if(a.hasPast&&dt>0){
     let x=a.goalX-a.x,z=a.goalZ-a.z
     const dist=sqrt(x*x+z*z),v=min(1,dt*max(1.2,a.cruise*1.24)/max(dist,.00001))
     x*=v;z*=v
     for(const b of neighbors){
       if(!b.radius||!b.cruise)continue
       const dx=b.x-a.x,dz=b.z-a.z,ahead=dx*a.d+dz*a.c
       if(ahead<0||ahead>1.35||a.d*b.d+a.c*b.c>.2)continue
       const side=dx*a.c-dz*a.d,clear=a.radius+b.radius+.07
       if(abs(side)<clear){
         const slide=(side>.05?-1:1)*(clear-abs(side))*dt
         x+=slide*a.c;z-=slide*a.d
       }
     }
     // Anticipate moving cars near the kerb. Never block an exit from a lane.
     for(const b of neighbors)if(b.car){
       const u=(a.x+x-b.x)*b.c-(a.z+z-b.z)*b.d
       const v=(a.x+x-b.x)*b.d+(a.z+z-b.z)*b.c
       const old=(a.x-b.x)*b.c-(a.z-b.z)*b.d
       if(abs(u)<b.w+a.radius+.18&&abs(u)<abs(old)&&v> -b.l-.3&&v<b.l+.55*b.speed+.52){x=0;z=0;break}
     }
     a.x+=x;a.z+=z
   }
   let valid=false
   for(let iter=0;iter<6;iter++){
     let touched=false
     for(const b of neighbors)if(separate(a,b))touched=true
     if(!touched){valid=true;break}
     if(iter===1||iter===3)collect(a,4.2)
   }
   if(valid&&dry(a)&&(a.x-a.goalX)**2+(a.z-a.goalZ)**2<10)keep(a);else a.skip=true
 }
 city.contactStamp=stamp
 s.transit={key,tile,time:s.time,data,obstacles}
 city.bodies=out
 return out
}
// A walking camera occupies a disk at ground level. Moving agents also see
// that disk in the collision grid, so the interaction works in both directions.
export function moveThroughTraffic(p,city){
 if(!city?.bodies||p[1]>2.4)return
 const player={x:p[0],z:p[2],radius:.33}
 for(let iter=0;iter<3;iter++)for(const a of city.bodies){
   if(abs(a.x-player.x)<4&&abs(a.z-player.z)<4)separate(player,a)
 }
 p[0]=player.x;p[2]=player.z
}
