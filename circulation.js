import {lotSeed} from './architecture.js?v=5e3975753feb'
import {rng} from './world.js?v=5e3975753feb'
import {pedestrian,sidewalk,seedCar} from './junctions.js?v=5e3975753feb'
import {laneOffset,planLane,drivePose,curbLine} from './lanes.js?v=5e3975753feb'

const {sin,cos,floor,round,min,max,PI}=Math
const sat=x=>min(1,max(0,x))
function crossing(s,cross,walker){
 const {x,z,a,w,group}=cross,t=s.time
 const cycle=group?40:28,phase=t%cycle
 const seed=lotSeed(s.seed,round((x+(s.ox||0))*10),round((z+(s.oz||0))*10),912)
 const r=rng(seed)
 for(let i=0;i<round(s.people*(cross.circuit?1.7:group?6:10));i++){
   const dir=(i%2===0?1:-1)*(floor(t/cycle)%2?-1:1),k=r()
   const row=(i>>1)%3,b=(i%2?1:-1)*(.24+.39*row+.07*(r()-.5))
   const delay=.97*floor(i/6)+.6*r()
   const span=w*1.12+2.11+delay,duration=min(11.6,span/(1.13+.37*r()))
   const f=sat((phase-delay)/duration),v=f>0&&f<1?span/duration:0,u=(f-.5)*span*dir
   walker(x+u*cos(a)+b*sin(a),z-u*sin(a)+b*cos(a),a+dir*PI/2,k,v,{crossing:true})
 }
}
function sidewalks(s,path,m,sample,walker,seed,density){
 if(path.circuit){
   const curb=path.curb??=curbLine(path)
   const count=round(s.people*density*curb.d/37)
   const r=rng(lotSeed(seed,m,0,801))
   for(let i=0;i<count;i++){
     const k=r(),pace=1.29+.39*r(),fraction=(i+r()*.74)/count
     const at=(fraction*curb.d+pace*s.time)%curb.d
     const travel=m>0?at:curb.d-at
     const [x,z,a]=drivePose(curb,travel)
     const bridge=curb.tx.find(t=>t.d+t.l>=travel)?.bridge
     const offset=(r()-.5)*(bridge?.22:1.15)
     walker(x+cos(a)*offset,z-sin(a)*offset,a+(m<0?PI:0),k,pace,{bridge,pace})
   }
   return
 }
 const {w,d}=path,n=min(15,round(s.people*min(d,120)/6*density))
 const r=rng(lotSeed(seed,m,0,801))
 for(let i=0;i<n;i++){
   const k=r(),v=1.29+.39*r(),fraction=(i+r()*.74)/n
   const [travel,speed]=pedestrian(path,m,s.time,v,fraction,k*.63)
   const pos=m>0?travel:d-travel,segment=path.tx.find(t=>t.d+t.l>=pos)||path.tx.at(-1)
   const stream=r()
   let shoulder=0
   for(const span of path.spans){
     if(span[0]>pos+7)break
     const f=sat(1-max(span[0]-pos,pos-span[1])/7)
     shoulder=max(shoulder,f*f*(3-2*f))
   }
   // Rails are inside the deck. Ease inward before the abutment to
   // avoid a discontinuity where the shore pavement meets the bridge.
   const verge=.84+1.23*stream
   const offset=w*.56+verge-shoulder*(verge+.936+.221*stream)
   if(shoulder&&w<7.8)continue
   const [x,z,a]=sidewalk(path,pos,m,offset,sample)
   walker(x,z,a,k,speed,{bridge:segment.bridge,shoulder,pace:v})
 }
}
function vehicles(s,city,path,m,car,seed,density){
 const {d,w}=path,n=min(28,round(s.traffic*d/22*density))
 if(!n)return
 const r=rng(lotSeed(seed,m,0,802)),offset=r()
 const plan=path.drives[m]??=planLane(city.routes,path,m,city.left)
 if(!plan.straight)return
 const lane=laneOffset(path,m,city.left)
 // The available map layer does not encode individual speed-limit signs.
 // Width, rain, bend radius and junction controls bound the local cruise.
 const flow=min(11,w*.94+1.1)*(1-.19*s.rain)*(.88+.16*r())
 for(let i=0;i<n;i++){
   const k=r(),v=flow*(.92+.16*r()),turn=plan.turn&&(plan.required||r()<.28)
   const drive=turn?plan.turn:plan.straight
   let time=s.time
   if(drive.cross!==undefined)time=floor(time/28)*14+max(0,time%28-14)
   let at=(((i+offset)/n+v*time/drive.d)%1)*drive.d,speed=v
   if(drive.cross!==undefined&&s.time%28<14){
     const distance=drive.cross-at
     if(distance>-5){
       at=min(at,max(0,drive.cross-5.25))
       speed=min(v,Math.sqrt(8*max(0,drive.cross-5.38-at)))
     }
   }
   if(drive.junctions.length)[at,speed]=seedCar(drive,1,s.time,at,v)
   if(drive.corner&&at>drive.corner.enter-2&&at<drive.corner.exit)speed=min(speed,4.1)
   const [x,z,a]=drivePose(drive,at)
   car(x,z,a,k,speed,{path,m,offset:lane,cruise:v,travel:at,drive})
 }
}
// Independent RNGs per centreline, direction, agent type and crossing.
// Adding a crossing or changing crowd density cannot reshuffle car models.
export function circulate(s,city,sample,walker,car){
 for(const cross of city.crosses)crossing(s,cross,walker)
 for(const path of city.routes){
   if(!path.drives){
     const e=path.tx[0]
     path.drives={}
     path.seed??=lotSeed(s.seed,round((e.x+(s.ox||0))*10),round((e.z+(s.oz||0))*10),round(e.a*1000))
     path.spans=path.tx.filter(e=>e.bridge).map(e=>[e.d,e.d+e.l])
   }
   for(const m of [-1,1]){
     const density=path.circuit?.48:path.best>40?.36:1
     sidewalks(s,path,m,sample,walker,path.seed,density)
     if((path.circuit||path.one||path.w<4.5)&&m<0)continue
     vehicles(s,city,path,m,car,path.seed,density)
   }
 }
}
