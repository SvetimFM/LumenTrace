import {sheetCode} from './flower-chart.js?v=e4181a4310c5'
import {blooms,linkedRadius,seedStem,stemProxy,stemPose} from './flower-stem.js?v=e4181a4310c5'
import {bloomCentre} from './spatial.js?v=e4181a4310c5'
import {solverInstant} from './forces.js?v=e4181a4310c5'
// A generated field study in the bundled Seattle east/up/north coordinate frame.
// The tracked blooms share the close-up garden's first three rosette offsets,
// face directions and 3.6 s feeding cycle. All distances here are metres.
import {onCafeLot} from './pier-site.js?v=e4181a4310c5'
import {pier,digest,plantingTag} from './continuum.js?v=e4181a4310c5'
import {beds,waterfrontBed,landingBed} from './beds.js?v=e4181a4310c5'
import {lotSeed} from './architecture.js?v=e4181a4310c5'
import {rng} from './world.js?v=e4181a4310c5'
import {pollinatorFlight,wingAngle} from './bee.js?v=e4181a4310c5'

const {cos,sin,hypot,atan2,min,max,floor,PI}=Math
const clamp=x=>min(1,max(0,x))
const [X,Y,Z]=pier.anchor,heading=atan2(-42,23),C=cos(heading),S=sin(heading)
const origin=(s,u,y,v)=>[X+u*C+v*S-(s.ox||0),y+(s.bedLift||0),Z-u*S+v*C-(s.oz||0)]
const add=(p,v,d)=>[p[0]+v[0]*d,p[1]+v[1]*d,p[2]+v[2]*d]
function axis(a,elevation){return [sin(a)*cos(elevation),sin(elevation),cos(a)*cos(elevation)]}
function pose(s,i,t){
 const [[x,height,v],r,tilt,az,tone]=blooms[i]
 const u=x-bloomCentre[0],y=Y+height-bloomCentre[1],base=origin(s,u,y,v)
 // A rooted cantilever's first mode: mostly tip deflection. Each forcing
 // frequency has the corresponding damped oscillator response and phase lag.
 const wind=clamp((s.wind??0)/2.5),phase=u*8-v*3.6
 function deflection(w,phi){
   const f=w/(8.5+.7*i),q=1-f*f,b=.41*f
   return sin(w*t+phi-atan2(b,q))/hypot(q,b)
 }
 const gust=wind*(.021*deflection(2.9,phase)+.007*deflection(5.1,phase*2)+.003*deflection(9,i))
 const lean=.011*wind+gust,side=.007*wind*deflection(3.12,.4+phase)
 const sag=-(lean*lean+side*side)*.6
 const p=origin(s,u+lean,y+sag,v+side)
 // The macro stem has five links. Apply the same head rotation as the
 // constraint solver at the handoff, including the first joint's tilt.
 const roll=-5.8*lean,pitch=5.8*side
 function orient(x,y,z){
   const h=y*cos(pitch)-z*sin(pitch),u=x*cos(roll)-h*sin(roll)
   const v=y*sin(pitch)+z*cos(pitch)
   return [u*C+v*S,x*sin(roll)+h*cos(roll),-u*S+v*C]
 }
 const n=orient(sin(az)*cos(tilt),sin(tilt),-cos(az)*cos(tilt))
 const up=orient(-sin(az)*sin(tilt),cos(tilt),cos(az)*sin(tilt))
 const right=orient(cos(az),0,sin(az))
 return {base,p,n,up,right,r,tone,a:heading+PI-az,offset:[lean,sag,side],perch:add(add(p,n,r*1.015*.205+.0057),up,-.005)}
}
// Transfer positions AND velocities into the garden's Verlet stepper.
// The rooted node stays fixed and the untracked neighbours start at rest.
const waterfrontTag=digest('waterfront')
// The sheltered beds are stationary at the moment of handoff. Wind and
// stem contacts take over from that same pose inside the macro simulation.
export function seedBlooms(s,base,patch){
 const sheltered=patch?!patch.waterfront:s.continuum?.kind==='flower'&&s.continuum.path.at(-1)?.[1]!==waterfrontTag
 const state=t=>{
   const nodes=base.rest.slice()
   if(sheltered)return nodes
   for(let i=0;i<blooms.length;i++){
     const {offset}=pose(s,i,t)
     seedStem(nodes,i*18,offset)
   }
   return nodes
 }
 const {steps,lag}=solverInstant(s.time,90)
 s.blooms={points:state(lag?s.time:steps/90),prev:state((steps-1)/90),steps,residual:0,gust:0,
   ...lag&&{tick:state(steps/90)}}
 return s.blooms
}
function localBed(s,patch){
 if(!patch||patch.waterfront)return s
 // Static flowers, their worker and the two cameras use one local frame.
 // The anchor marks the first flower head, one metre above its roots.
 const [x,y,z]=patch.anchor
 return {ox:(s.ox||0)+X-x,oz:(s.oz||0)+Z-z,time:s.time,wind:0,target:s.target,
   bedLift:y-Y,seed:patch.id,worldSeed:s.continuum?.root||s.worldSeed||s.seed,wildlife:s.wildlife}
}
export const bloomPoint=(s,i=0,patch)=>pose(localBed(s,patch),i,s.time||0).p
function flight(s,t){
 const {from,to,f,lift,x:u,y,z:v}=pollinatorFlight(t)
 const A=pose(s,from,t),B=pose(s,to,t)
 const blend=(a,b)=>a.map((x,n)=>x+(b[n]-x)*f)
 let p=blend(A.perch,B.perch)
 p[0]+=C*u+S*v;p[2]+=-S*u+C*v;p[1]+=y
 return {p,lift,n:blend(A.n,B.n)}
}
export const beePoint=(s,patch)=>flight(localBed(s,patch),s.time||0).p
export function hasWorker(s,patch){
 const amount=s.wildlife??(!s.field&&!s.home&&s.people===0&&s.traffic===0&&!patch?.waterfront?0:1)
 return !!patch&&amount>0&&(patch.waterfront||s.alt>-.05&&(s.weather??0)<.92&&(s.rain??0)<.92)
}
function distance(p,s,target=s.target){
 const [x,y,z]=p.anchor
 return hypot(x-(s.ox||0)-target[0],y-target[1],z-(s.oz||0)-target[2])
}
export function nearbyHabitat(s,city,maxDistance=24,accept=null){
 let closest=null
 for(const p of city?.habitat?.patches||[]){
   const d=distance(p,s)
   if(d<=maxDistance&&(!accept||accept(p))){maxDistance=d;closest=p}
 }
 return closest?{...closest,distance:maxDistance}:null
}
export function findHabitat(s,city,hit){
 if(!hit||hit.flight||hit[5]!==9||![83,84,85,86].includes(hit[9]))return null
 if(hit.patch)return hit.patch
 const target=[hit[2],hit[3],hit[4]]
 for(const p of city?.habitat?.patches||[]){
   if(distance(p,s,target)<(p.waterfront?.54:.364))return {...p,distance:distance(p,s)}
 }
 return null
}
export function habitatView(s,patch,mode='flower'){
 return waterfront(localBed(s,patch),mode)
}
export function bloomHit(s,hit){
 if(s.key!=='seattle'||!hit||hit.flight||hit[5]!==9||![83,84,85,86].includes(hit[9]))return false
 return hypot(hit[2]-X,hit[3]-Y,hit[4]-Z)<.54
}
export function waterfront(s,mode='walk'){
 const bee=mode==='bee',walk=mode==='walk'
 const p=bee?beePoint(s):bloomPoint(s)
 const target=walk?origin(s,0,1.62,-40):add(p,axis(heading+PI,bee?.48:.26),bee?.264:.86)
 const [x,y,z]=p.map((n,i)=>n-target[i])
 return {target,yaw:atan2(x,z),pitch:atan2(-y,hypot(x,z)),lens:walk?31:bee?155:65,
   focus:hypot(x,y,z),stop:walk?5.6:bee?22:9,optic:0,distance:0}
}
// Reserve the approach inside a real grass polygon. The path is on the land
// side of the shore, with both planted verges clear of the walking capsule.
export function onWalk(x,z,margin=1.3){
 const dx=x-X,dz=z-Z
 return hypot(dx*C-dz*S,max(0,dx*S+dz*C,-50-dx*S-dz*C))<margin||onCafeLot(dx*C-dz*S,dx*S+dz*C,margin)
}
export function shoreline(A,box,s,limit,full,flocks){
 if(s.key!=='seattle')return
 const root=s.continuum?.root||s.worldSeed||s.seed
 // Gulls patrol the unobstructed strip between the bank and pier.
 // The whole trajectory is fixed in world space across camera LOD changes.
 const [x,y,z]=origin(s,-12,5.4,-11)
 flocks.push({x,y,z,rx:1.67,rz:13.5,c:C,d:S,marine:true,corridor:true,gulls:true,seed:lotSeed(root,36,47,13)})
 const along=41
 function plank(u,y,v,w,h,l,theme=93,type=7,profile=0){
   if(A.length<limit)box(A,...origin(s,u,y,v),type,w,h,l,heading,.35,theme,profile)
 }
 // Edge joists, deck boards, guard cables and weathered seating.
 plank(0,.021,-along/2,1.085,.013,along/2,0)
 for(let j=0;j<205;j++)plank(0,.039,-.1-j*.2,1.06,.012,.0975,93,7,2)
 for(const sign of [-1,1])plank(sign*1.075,.039,-along/2,.025,.026,along/2,95)
 for(let i=0;i<=20;i++)plank(-1.08,.52,-i*2-.5,.034,.52,.039,0)
 for(let i=1;i<6;i++)plank(-1.08,.16*i,-20.5,.006,.006,20,95,7,1)
 plank(-1.08,1.046,-20.5,.072,.027,20.06)
 for(let i=0;i<3;i++){
   const z=-5-14*i
   for(let j=0;j<4;j++)plank(1.27+j*.124,.445,z,.056,.035,.94)
   for(const side of [-1,1]){
     plank(1.66,.45,z+side*.73,.03,.44,.032,0)
     plank(1.32,.223,z+side*.73,.03,.22,.032,0)
     plank(1.49,.404,z+side*.73,.23,.028,.032,0)
   }
   for(let j=0;j<3;j++)plank(1.681,.56+.133*j,z,.03,.054,.94)
   plank(1.74,1.84,z-1.62,.061,1.84,.061,0)
   plank(1.53,3.62,z-1.62,.29,.056,.26,0)
   plank(1.53,3.52,z-1.62,.24,.05,.21,0,8)
 }
 for(let i=-9;i<65&&A.length<limit-26;i++){
   const r=rng(lotSeed(root,i,83,7)),v=i<0?r()*1.42:-i*.61-r()*.52
   const u=i<0?(i%2?-1:1)*(.42+r()*.37):(i%2?-1:1)*(1.32+r()*1.4)
   if(i>=0&&onCafeLot(u,v,.21))continue
   if(i>=0&&u>0&&u<2&&Math.abs((v+5)/14-Math.round((v+5)/14))<.163)continue
   if(i>=0&&hypot(X+u*C+v*S-landingBed[0],Z-u*S+v*C-landingBed[1])<.75)continue
   const h=i<0?.57+r()*.56:.15+.72*r(),tone=r()
   // One 19-primitive plant in the original footprint. The coarse
   // hierarchy stores three pieces of stalk, seven blades, eight
   // petals and a disc. Each blade is a curved two-sided sheet.
   function organ(p,w,h,l,a,tilt,tone,theme,code=0){
     box(A,...origin(s,u+p[0],p[1],v+p[2]),9,w,h,l,a+heading,tone,theme,code)
     const q=A.at(-1);q[14]=sin(tilt);q[15]=cos(tilt)
   }
   function spanOrgan(p,q,w,depth,tone,theme,code,extend=.5,face){
     const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2]
     const center=p.map((x,k)=>(x+q[k])*.5)
     const a=atan2(dx,dz),tilt=-atan2(dy,hypot(dx,dz))
     if(face){
       // Project the receptacle normal onto the plane orthogonal
       // to this petal. Yaw and pitch alone turn its edge to the sun.
       const x=face[0]*cos(a)-face[2]*sin(a)
       const y=(face[0]*sin(a)+face[2]*cos(a))*sin(tilt)+face[1]*cos(tilt)
       code=sheetCode(3,-x/hypot(x,y),code)
     }
     organ(center,w,depth,extend*hypot(dx,dy,dz),a,tilt,tone,theme,code)
   }
   const variant=rng(lotSeed(root,i,84,9)),angle=variant()*2*PI
   const lean=min(.071,h*.12)*(.37+.63*variant())
   const top=[0,h+.018,0],stalk=[[0,-.008,0],add([0,h*.33,0],axis(angle,0),lean*.59),
     add([0,h*.72,0],axis(angle+.43,0),lean),top]
   const weight=.0039+.00125*variant()
   for(let j=0;j<3;j++){
     const radius=weight*(1-.112*j)
     spanOrgan(stalk[j],stalk[j+1],radius,radius,.23+.08*j,83,0,j===2?.501:.574)
   }
   for(let j=0;j<7;j++){
     const at=.269+.36*j+.18*variant(),k=floor(at)
     const node=stalk[k].map((x,t)=>x+(stalk[k+1][t]-x)*(at-k))
     const a=angle+2.39996*j+.29*variant(),rise=.18+.66*r()
     const size=(.86+.19*sin(j*.67))*min(1,h*3)
     const length=size*(.113+.119*variant())
     const tip=add(node,axis(a,rise),length)
     spanOrgan(node,tip,length*(.124+.08*variant()),length*.15,.19+r()*.54,83,sheetCode(2,.28*sin(2*a),variant()))
   }
   // Reserve the old draws for the two removed leaf pairs so the
   // season of each plant remains identical in earlier shared views.
   r();r();r();r()
   if(i>=0&&r()>full)continue
   const facing=variant()*2*PI,slope=.22+.86*variant(),size=.058+variant()*.041
   const normal=axis(facing,PI*.5-slope)
   const across=axis(facing+PI*.5,0),up=axis(facing,-slope)
   const rootPoint=add(top,normal,-size*.041)
   const cup=-.09+.32*variant()
   for(let j=0;j<8;j++){
     const a=angle+j*PI/4+(variant()-.5)*.11
     const ray=add(add(add([0,0,0],across,cos(a)),up,sin(a)),normal,cup+.13*variant())
     const length=size*(.87+.21*variant())
     const tint=clamp(tone+.075*(variant()-.5))
     spanOrgan(rootPoint,add(rootPoint,ray,length),size*(.32+.077*variant()),size*.157,tint,84,variant(),.5,normal)
   }
   organ(top,size*.227,size*.122,size*.227,facing,slope,.97,84)
 }
}

// The same poses feed the camera, the shutter, tracking and actor BVH.
// Subdivide close flowers only. Leave enough dynamic slots for street users.
export function pollinatorStudy(s,scale,budget,begin,part,finish,habitat){
 if(budget<32)return
 // Spend the original 410-primitive budget on the nearest visible
 // workers. Keep a full reserve for the waterfront on its approach.
 const pierActive=s.key==='seattle'&&distance(waterfrontBed,s)<=115
 if(pierActive&&budget>=145)renderStudy(s,scale,budget,begin,part,finish,'full',waterfrontBed.id)
 let free=budget-(pierActive?263:0)
 if(free<32||!habitat?.patches?.length)return
 const workers=[]
 for(const patch of habitat.patches){
   if(patch.waterfront||!hasWorker(s,patch))continue
   const d=distance(patch,s)
   if(d>27||scale/max(.01,d)<48)continue
   workers.push({patch,d})
 }
 workers.sort((a,b)=>a.d-b.d)
 for(const {patch} of workers){
   if(free<32)break
   renderStudy(localBed(s,patch),scale,32,begin,part,finish,'worker',patch.id)
   free-=32
 }
}
function renderStudy(s,scale,budget,begin,part,finish,layer,id){
 const tag=plantingTag(id)
 const soil=s.bedLift||0
 const d=hypot(s.target[0]-X+(s.ox||0),s.target[1]-Y-soil,s.target[2]-Z+(s.oz||0))
 if(d>115)return
 const t=s.time||0,detail=scale/max(.1,d),close=detail>350&&budget>325
 const r=rng(lotSeed(s.continuum?.root||s.worldSeed||s.seed,83,81,7))
 const delta=1/600
 let vx=0,vz=0
 function oval(p,w,h,l,a,tilt,tone,theme){
   if(!budget)return
   begin(p[0],p[2],a,vx,vz,null,tag)
   part(0,p[1],0,w,h,l,9,theme,tilt,tone)
   finish()
   budget--
 }
 function segment(p,q,r,tone,theme){
   const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2]
   oval(p.map((x,j)=>(x+q[j])/2),r,r,hypot(dx,dy,dz)*.55,atan2(dx,dz),-atan2(dy,hypot(dx,dz)),tone,theme)
 }
 function velocity(p,q){
   vx=(q[0]-p[0])/delta;vz=(q[2]-p[2])/delta
 }
 if(layer!=='worker')for(let i=0;i<3;i++){
   const {p,n,up,right,r:R,tone,offset}=pose(s,i,t),next=pose(s,i,t+delta)
   const phase=r()*PI
   const sprout=stemProxy(s.continuum?.root||s.worldSeed||s.seed,digest(id),i)
   const now=stemPose(sprout,offset),later=stemPose(sprout,next.offset)
   const world=(v,j)=>origin(s,v[j]-bloomCentre[0],v[j+1]+Y-bloomCentre[1],v[j+2])
   function link(a,b,s,t,w,h,tone,reach){
     const center=a.map((x,k)=>(x+b[k])*.5)
     velocity(center,s.map((x,k)=>(x+t[k])*.5))
     const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
     oval(center,w,h,hypot(dx,dy,dz)*reach,atan2(dx,dz),-atan2(dy,hypot(dx,dz)),tone,83)
   }
   for(let j=0;j<5;j++){
     const k=j*3,width=linkedRadius[0]+(j+.5)*linkedRadius[1]
     link(world(now.p,k),world(now.p,k+3),world(later.p,k),world(later.p,k+3),width,width,.35,.55)
   }
   for(const {start:k,breadth,tone} of sprout.leaves){
     link(world(now.tips,k),world(now.tips,k+8),world(later.tips,k),world(later.tips,k+8),breadth,.002,tone,.5)
   }
   velocity(p,next.p)
   const center=add(p,n,.007)
   for(let j=0;j<8;j++){
     const f=phase+j*PI/4,dir=add(add([0,0,0],up,sin(f)),right,cos(f))
     const line=add(dir,n,.13+.09*cos(f*5))
     const az=atan2(line[0],line[2]),pitch=-atan2(line[1],hypot(line[0],line[2]))
     // Ellipsoids support yaw and pitch only. Round the cross-section for
     // near-vertical petals so their silhouette stays continuous at the poles.
     const h=.004+.012*Math.abs(dir[1])
     oval(add(p,line,R*.55),R*.27,h,R*.54,az,pitch,tone+.045*cos(3*f),84)
     if(close)oval(add(add(p,line,.61*R),n,.003),R*.145,h*.84,R*.456,az,pitch,tone+.11,84)
   }
   oval(center,.009,.009,.009,0,0,.91,84)
   if(close)for(let j=0;j<42;j++){
     const f=j*2.399963,r=.0158*Math.sqrt((j+.3)/42)
     const disc=add(add(add(p,n,.013+.002*cos(112*r)),up,r*sin(f)),right,r*cos(f))
     oval(disc,.0022,.0022,.0022,0,0,j%5?.96:.25,84)
   }
 }
 if(layer==='bed'||(s.wildlife??1)<=0||budget<32)return
 const {p,lift,n}=flight(s,t)
 velocity(p,flight(s,t+delta).p)
 const a=atan2(n[0],n[2])+.18+.12*sin(t*1.46)
 const place=(u,y,v)=>[p[0]+u*cos(a)+v*sin(a),p[1]+y,p[2]-u*sin(a)+v*cos(a)]
 const body=(u,y,v,w,h,l,tone,tilt=0,theme=85)=>oval(place(u,y,v),w,h,l,a,tilt,tone,theme)
 body(0,0,0,.0041,.004,.0042,.23)
 body(.0063,.0001,0,.0061,.0037,.0038,.82)
 body(-.0057,.0002,0,.0033,.0032,.0031,.015)
 for(const u of [.003,.006,.009])body(u,.0001,0,.00124,.004,.004,.035)
 const flap=wingAngle(t,lift)
 for(const side of [-1,1]){
   body(-.0067,.0013,.0023*side,.0016,.0016,.0013,.006)
   segment(place(-.0068,.002,.0015*side),place(-.011,.0055,.0032*side),.00041,.015,85)
   for(const u of [-.004,.0001,.0033]){
     const knee=place(u+.001,-.003,.005*side)
     segment(place(u,0,.002*side),knee,.00051,.035,85)
     segment(knee,place(u-.002,-.006,.007*side),.00044,.035,85)
   }
   for(const u of [.001,.004]){
     const L=u<.002?.0078:.0057
     body(u,.003+L*sin(flap),side*(.001+L*cos(flap)),.0022,.00045,L,.44,-side*flap,86)
     body(u-.001,.0034+L*sin(flap),side*(.001+L*cos(flap)),.00015,.00018,L,.05,-side*flap,86)
   }
 }
}

// Worker-built stage furniture and flowers remain visible when wildlife
// is disabled, after dark, or in rain. Only the worker enters the live BVH.
export function plantBeds(A,box,g,s,view,limit,active){
 const trail=s.key==='seattle'
 const out=trail?[waterfrontBed]:[]
 if(!active)return out
 const avoid=(x,z)=>trail&&onWalk(x,z,3.6)
 const frame={ox:g.ox,oz:g.oz,target:[view.x,1,view.z],time:0,worldSeed:s.continuum?.root||s.worldSeed||s.seed}
 for(const bed of beds(A,g,s,view,avoid)){
   const {anchor:[x,y,z],d,id,planter}=bed
   // Always register the address. Proxy triangles are a coarse
   // representation, with a separate resident primitive cap.
   out.push({id:bed.id,heading:bed.heading,anchor:bed.anchor,waterfront:false})
   if(out.length>14||limit-A.length<68)continue
   const local=localBed(frame,bed)
   local.target=[view.x,y,view.z]
   const u=x-(g.ox||0),v=z-(g.oz||0)
   if(planter){
     const k=(id%997)/997
     box(A,u,local.bedLift+.146,v,7,.316,.146,.257,heading,k,91)
     box(A,u,local.bedLift+.286,v,7,.34,.023,.28,heading,k,93)
     box(A,u,local.bedLift+.312,v,7,.315,.009,.257,heading,.12)
   }
   let px=0,pz=0,yaw=0
   function begin(x,z,a){px=x;pz=z;yaw=a}
   function leaf(_,y,_z,w,h,l,kind,theme,tilt,tone){
     box(A,px,y,pz,kind,w,h,l,yaw,tone,theme,plantingTag(id))
     const q=A.at(-1);q[14]=sin(tilt);q[15]=cos(tilt)
   }
   const detail=d<35&&view.pixels>2048&&limit-A.length>330
   renderStudy(local,detail?20000:0,detail?326:64,begin,leaf,()=>{},'bed',id)
 }
 return out
}

// A deterministic daily headwater bucket. This models a synthetic history
// independently of the viewfinder's instantaneous surface wetness control.
// Water stores and fluxes are mm over unit catchment area. A fixed spin-up
// makes cold starts, date scrubbing and revisits all reconstruct the same day.
export function catchment(seed,date,kind='alpine'){
 const end=Date.parse(date+'T00:00:00Z')/86400000
 if(!Number.isFinite(end))throw RangeError('Catchment date')
 const arid=kind==='canyon',capacity=arid?48:170
 let snow=0,soil=capacity*.5,ground=0,outlet=0,storage=0,precipitation=0,evaporation=0
 let inflow=0,melt=0,drain=0,temp=0
 for(let day=end-729;day<=end;day++){
   const phase=2*PI*(day-201)/365.2425,season=cos(phase)
   const storm=lotSeed(seed,day,29,499)/4294967296
   const amount=lotSeed(seed,day,29,500)/4294967296
   const front=lotSeed(seed,floor(day/4),21,501)/4294967296
   temp=(arid?16:3)+(arid?14:11)*season+7*(front-.5)
   const chance=arid?.095+.077*max(0,season):.39-.185*season
   const rain=storm<chance*(.59+.82*front)?(arid?37:25)*amount**2:0
   precipitation+=rain
   const frozen=rain*clamp((2-temp)/3)
   snow+=frozen
   melt=min(snow,max(0,2.8*temp));snow-=melt
   const water=rain-frozen+melt
   const uptake=min(capacity-soil,water,arid?9:24)
   soil+=uptake
   const et=min(soil,max(0,.18*temp+.55)*min(1,2*soil/capacity))
   soil-=et;evaporation+=et
   const seep=max(0,soil-capacity*.45)*.081
   soil-=seep;ground+=seep
   const base=ground*(arid?.11:.025)
   ground-=base;inflow=water-uptake+base
   storage+=inflow;drain=storage*(arid?.35:.055)
   storage-=drain;outlet+=drain
 }
 return {snow,soil,ground,storage,capacity,precipitation,evaporation,outlet,
    moisture:soil/capacity,melt,inflow,drain,temp}
}
export function seasonalLandscape(g,s){
 const dry=g.field==='canyon'
 if(!dry&&g.field!=='alpine')return g
 const {ox=0,oz=0}=g
 const hydro=catchment(s.seed,s.date||'2026-06-14',g.field)
 const water=[]
 if(!dry){
   // Move the shoreline in the original lake frame before subtracting
   // the local floating origin. Do not mutate a shared map or saved shot.
   const stage=1.4*Math.tanh((hydro.drain-2.3)*.38)
   for(const [kind,p] of g.water){
     const q=p.map((v,j)=>j%2?v+(v+oz-137)*stage/133:v+(v+ox)*stage/199)
     water.push([kind,q])
   }
 }
 // The central valley is level at street scale. Trace the channel in
 // northing order, with shoulders built from a second ordered bank.
 // Each sample is anchored at a fixed metre interval across tiles.
 const phase=lotSeed(s.seed,3,1,8)*2*PI/4294967296
 const left=[],right=[],delta=dry?0:.24
 const discharge=Math.sqrt(hydro.drain)
 const width=delta+min(dry?6:3,discharge*(dry?2.2:.84))
 if(width>.054){
   for(let z=oz-448;z<=oz+448;z+=4){
     if(!dry&&z>38)break
     const valley=dry?16+21*sin(z*.017):18-8*sin(z*.012)
     const x=valley+4.2*sin(z*.061+phase)+1.6*sin(z*.118+1.5*phase)+.31*sin(z*.29+phase)
     const h=width*(1+.19*sin(z*.142)+.13*sin(z*.036+phase))
     left.push(x-h-ox,z-oz);right.push(z-oz,x+h-ox)
   }
   if(left.length>=4)water.push(['stream',left.concat(right.reverse())])
 }
 return {...g,water,hydro}
}
