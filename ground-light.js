// The solid angle of a sole or chassis as seen from the ground. Use
// metre coordinates so an offscreen foot can still shade the pavement.
// The last fixed parameter indexes a wrapped grid in the same packet as tracks and wakes.
import {makerOf,poseOf,frameAt} from './made.js?v=a24778a34563'
import {vehicles,vehicleId} from './vehicles.js?v=a24778a34563'
import {rearOf} from './tyre-tracks.js?v=a24778a34563'
import {bodyOf,skeletonOf,newPose} from './people.js?v=a24778a34563'
import {agesOf} from './wardrobe.js?v=a24778a34563'
import {resting} from './postures.js?v=a24778a34563'
import {walking} from './gait.js?v=a24778a34563'

export {groundLightAt} from './practical.js?v=a24778a34563'
const {abs,min,max,sin,cos,floor,sqrt}=Math
const pose=newPose(),level=()=>.003,shapes=new Map()
// Reuse dimensions without constructing clothing or drawing a mesh.
// They must be the same on a seek and on the first lower-detail frame.
function body(a){
 const role=a.role??a.route?.role??'',key=a.seed+' '+role+' '+(a.climate??'')
 let t=shapes.get(key)
 if(!t){
   t=skeletonOf(bodyOf(a.seed,agesOf(role,a.seed,a.climate)))
   if(shapes.size>2048)shapes.clear()
   shapes.set(key,t)
 }
 return t
}
function person(a,time,weight,emit){
 const {x,z,spot,walk}=a
 if(!spot&&!walk)return
 const t=body(a),origin=spot?.floor??0,scale=t.stature/1.75
 let c,d
 if(spot){
   resting(pose,t,spot,a.act??'rests',time,a.seed)
   c=a.c;d=a.d
 }else{
   walking(pose,t,walk,x,z,a.ground??level,time,a.seed)
   c=cos(walk.heading);d=sin(walk.heading)
 }
 const ground=spot?origin:(a.ground??level)(x,z)
 const height=max(.26,origin+pose.hips[1]-ground)
 emit(x,ground,z,d,c,scale*.24,scale*.175,.74*height,weight*.93,true)
 const half=(t.heel+t.toe)*.5,offset=half-t.heel
 for(const f of pose.foot){
   const u=x+f.u*c+f.v*d,v=z-f.u*d+f.v*c
   const dx=d*cos(f.yaw)+c*sin(f.yaw),dz=c*cos(f.yaw)-d*sin(f.yaw)
   const y=origin+f.y-t.ankle,high=max(0,y-ground)
   // A shoe rolls up from one end. Move the patch towards the low
   // edge, then broaden and weaken its shadow with the rise.
   const at=offset+.6*half*min(1,max(-1,f.lean*3))
   const lift=max(0,high-min(.08,abs(f.lean)*half))
   emit(u+dx*at,ground,v+dz*at,dx,dz,.064*scale,half,.045*scale+lift,.94*weight)
   emit(.92*u+.08*x,ground,.92*v+.08*z,d,c,.081*scale,.094*scale,.16*scale+high,.89*weight)
 }
}
function vehicle(a,weight,emit){
 const row=vehicles[a.kind]
 if(!row?.wheel||row.plan==='boat'||row.plan==='air'||row.plan==='tram'||row.long>16||row.wide<1)return
 const d=sin(a.angle),c=cos(a.angle),half=row.wide*.445,len=row.long*.43,y=a.lift??0
 emit(a.x,y,a.z,d,c,half,len,max(.17,min(.42,.14*row.high)),.98*weight,true)
 const rear=rearOf(a)
 if(!rear||!(row.base>0))return
 for(const m of [-1,1])for(const v of [rear.at,rear.at+row.base]){
   emit(a.x+c*m*rear.out+d*v,y,a.z-d*m*rear.out+c*v,d,c,rear.half,.14,.052,.93*weight)
 }
}
export function groundShapes(s,city,emit){
 const [X,,Z]=s.target
 // A maker can supply its own footprint at every level of detail.
 // Only upright objects have a stable supporting plane.
 for(const r of s.made??[]){
   const ground=makerOf(r.what)?.ground
   if(!ground||!r.at||r.turn&&frameAt(r))continue
   const {x,y,z,yaw}=r.turn?poseOf(r,s.time):{x:r.at[0],y:r.at[1],z:r.at[2],yaw:0}
   const far=(x-X)**2+(z-Z)**2
   if(far>=576)continue
   const c=cos(yaw),d=sin(yaw),weight=min(1,3*(1-far/576))
   ground(r,(u,v,turn,w,l,h,power)=>emit(x+c*u+d*v,y,z+c*v-d*u,
     sin(yaw+turn),cos(yaw+turn),w,l,h,power*weight))
 }
 for(const a of city?.population??[]){
   if(a.pet||a.route?.pet||a.train!=null)continue
   const r=a.car?38:24,d2=(a.x-X)**2+(a.z-Z)**2
   if(!(d2<r*r))continue
   const weight=min(1,3*(1-d2/(r*r)))
   if(a.car)vehicle(a,weight,emit)
   else if(!a.route?.with?.cart||!vehicles[a.cartKind??vehicleId(a.route.with.cart)]?.seat)person(a,s.time,weight,emit)
 }
}

// River stones are stationary. Keep the source addresses, so their
// tilt and radii are read from the same ellipsoids as the renderer.
const banks=new WeakMap()
function nearStones(s,city,emit){
 if(!city?.stats?.banks||!city.static?.[0])return
 const tree=city.static
 let list=banks.get(tree)
 if(!list){
   list=[]
   for(let j=0;j<tree[0];j++){
     const k=tree[11+8*j]
     if(k&&tree[k+3]===9&&tree[k+10]===82&&tree[k+1]>-.35&&max(tree[k+4],tree[k+5],tree[k+6])<=.65)list.push(k)
   }
   banks.set(tree,list)
 }
 const [x,,z]=s.target
 for(const k of list){
   const d2=(x-tree[k])**2+(z-tree[k+2])**2
   if(d2>=64)continue
   const weight=min(1,(64-d2)/28)
   emit(tree[k],tree[k+1],tree[k+2],tree[k+8],tree[k+7],tree[k+4],tree[k+6],tree[k+5],weight,false,tree[k+14])
 }
}

// Each sample has one body and a list of (address, next) pairs wherever
// its projected area matters. A wrapped cell cannot cast another copy.
const bins=1024
export function appendGround(data,start,s,city){
 // One dense row of body locations feeds the sun projection. Soles
 // and wheels still contribute to occlusion, without receiving a row.
 const count=start+bins,slots=min(1024,city?.population?.length??0)
 // The bank's much smaller footprints use half-metre cells.
 const scale=city?.stats?.banks?2:.5
 let cursor=count+2+slots
 if(!slots&&!s.made?.length&&!city?.stats?.banks||cursor+13>data.length)return start
 data.fill(0,start,cursor)
 data[count+1]=scale
 const add=(x,y,z,d,c,w,l,h,power,body,lean)=>{
   const stone=lean!=null
   const reach=stone?3.8*max(w,l,h):sqrt(w*w+l*l)+min(1.15,3*h)
   if(!(power>0&&w>0&&l>0&&h>0&&Number.isFinite(x+y+z+c+d+reach)))return
   const x0=floor((x-reach)*scale),x1=floor((x+reach)*scale)
   const z0=floor((z-reach)*scale),z1=floor((z+reach)*scale)
   if(cursor+11+2*(x1-x0+1)*(z1-z0+1)>data.length)return
   const k=cursor
   data[k]=x;data[k+1]=y;data[k+2]=z;data[k+3]=reach*reach
   data[k+4]=d;data[k+5]=c;data[k+6]=w;data[k+7]=l
   // Negative height selects the ellipsoid. Its ninth offset is
   // the sine of the pitch, in the stone's axes after yaw.
   data[k+8]=stone?-h:h;data[k+9]=stone?lean:power;cursor+=11
   const id=body&&data[count]<slots?++data[count]:0
   if(id)data[count+1+id]=k
   data[k+10]=stone?-power:id
   for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
     const head=start+(i&31)+32*(j&31)
     data[cursor]=k;data[cursor+1]=data[head];data[head]=cursor;cursor+=2
   }
 }
 groundShapes(s,city,add)
 nearStones(s,city,add)
 return cursor===count+2+slots?start:cursor
}
