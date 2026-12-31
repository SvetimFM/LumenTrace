// Somebody else drives: along a way (routeTo in wayfinding.js) with the pedals and the
// wheel that a visitor has too. They stop at red, and motoring.js brakes for whoever is in
// the way, as it does for everybody.
import {follow} from './wayfinding.js?v=a24778a34563'
import {signalAt,gap} from './junctions.js?v=a24778a34563'
import {steeringLock} from './vehicle-dynamics.js?v=a24778a34563'
const {abs,min,max,sin,cos,atan,hypot,sqrt,tan}=Math
const clamp=(v,a,b)=>max(a,min(b,v))
// The stop lines on a way: how far from its start, and which phase lets one go.
export function lightsOn(route,paths){
 const out=[],p=route.points
 for(const path of paths??[])for(const j of path.junctions??[]){
   const e=path.tx.find(e=>e.d+e.l>=j.at)??path.tx.at(-1),u=j.at-e.d,x=e.x+u*sin(e.a),z=e.z+u*cos(e.a),wide=.6*(e.w??path.w)
   let last=null
   for(let i=0;i<p.length-1;i++){
     const dx=p[i+1][0]-p[i][0],dz=p[i+1][1]-p[i][1],l=hypot(dx,dz)||1,along=(dx*sin(e.a)+dz*cos(e.a))/l
     if(abs(along)<.8){last=null;continue}
     const m=along>0?1:-1,X=p[i][0]-x,Z=p[i][1]-z,ahead=-(X*sin(e.a)+Z*cos(e.a))*m,aside=X*cos(e.a)-Z*sin(e.a),line=gap(j,m)
     if(abs(aside)<wide&&last!==null&&last>line&&ahead<=line)out.push({at:route.at[i],group:j.group})
     last=abs(aside)<wide?ahead:null
   }
 }
 return out.sort((a,b)=>a.at-b.at)
}
// How far the front wheels turn for a point beside the way (Coulter 1992).
export function toward(b,spec,x,z){
 const dx=x-b.x,dz=z-b.z,l=max(.5,hypot(dx,dz)),aside=(dx*cos(b.angle)-dz*sin(b.angle))/l
 return atan(2*spec.base*aside/l)
}
export function chauffeur(route,spec,row,road,paths){
 const lights=lightsOn(route,paths),order={pedal:0,brake:0,steer:0}
 let come=0
 const it={route,lights,left:route.metres,done:false,lost:false,waits:false,drive(b,time,surface=road){
   const v=max(0,b.ahead),aim=follow(route,come,b.x,b.z,v)
   come=aim.progress;it.left=aim.left;it.lost=aim.lost;it.waits=false
   const grip=surface.peak
   let wish=min(aim.speed*(surface.pace??sqrt(grip)),surface.limit??Infinity,sqrt(max(0,aim.left-.3)*2*1.6*grip))
   for(const {at,group} of lights){
     const far=at-come-row.long/2-.5
     if(far<-.6||far>60)continue
     const light=signalAt(group,time),needs=v*v/(2*3*grip)
     if(light==='red'||light==='amber'&&far>needs){if(far>needs*.55||v<3){wish=min(wish,sqrt(max(0,far)*2*2*grip));it.waits=far<8}}
     break
   }
   it.done=aim.left<.8&&v<.3||aim.done
   if(it.done)wish=0
   const e=wish-v
   order.pedal=e>.15?clamp(e*.45,.12,.75):0
   order.brake=wish<.2&&v<.6?.5:e<-.25?clamp(-e*.32,.05,.7):0
   // What a full turn of the wheel means at this speed is worked out as the car does it.
   const full=steeringLock(spec,surface,v,b.press)
   order.steer=clamp(toward(b,spec,aim.x,aim.z)/full,-1,1)
   return order
 }}
 return it
}
