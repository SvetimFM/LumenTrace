import {compactBounds} from './threaded.js?v=2dd5bd0e76d4'
import {flightTag} from './flight.js?v=2dd5bd0e76d4'
import {actorLimit as MAX,indexActors} from './actor-id.js?v=2dd5bd0e76d4'
import {here,digest,seedOf} from './continuum.js?v=2dd5bd0e76d4'
import {localMaterial} from './surface-material.js?v=2dd5bd0e76d4'
import {districtVector} from './spatial.js?v=2dd5bd0e76d4'
import {conditions} from './weather.js?v=2dd5bd0e76d4'
import {pollinatorStudy} from './seasons.js?v=2dd5bd0e76d4'
import {wildlife} from './ecology.js?v=2dd5bd0e76d4'
import {structural} from './structure-geometry.js?v=2dd5bd0e76d4'
import {sculpture} from './lettering.js?v=2dd5bd0e76d4'
import {vehicleModel,lengths,widths} from './traffic.js?v=2dd5bd0e76d4'
// Spatially partition whole actors. Keep all parts of a person or vehicle in
// the same subtree, with straight-line writes into a reusable staging buffer.
// The final packed tree is immutable so a previous frame can still be in flight.
const {cos,sin,sqrt,abs,min,max,floor}=Math;
const parts=new Float32Array(MAX*16);
// A joint is posed around its own centre. The other pieces have offsets
// in the parent frame, independent of the live position, bend and yaw.
// Memoize only the map from immutable commuter addresses to material IDs.
const anchors=new Float32Array(4*MAX)
let palette,originKey
function actorMaterials(s){
 const {root,path}=here(s)
 const key=JSON.stringify([root,path,s.setupId])
 if(key!==originKey||palette.size>8192){
   palette=new Map()
   originKey=key
 }
 return g=>{
   if(g.flight){
     const flight=g.flight.slice()
     const hit=Object.assign([-4,0,0,0,0,9],{flight})
     for(let i=g.first;i<g.end;i++){
       flight[11]=g.joints[i]
       const {mode,material}=localMaterial(s,hit)
       const value=seedOf(digest(root,path,flightTag(flight)),mode)
       anchors.set([0,0,material,-value],4*i)
     }
     return
   }
   const {seed,car}=g.actor
   const code=car?-seed-1:seed
   let owner=palette.get(code)
   if(!owner)palette.set(code,owner=new Map())
   for(let i=g.first;i<g.end;i++){
     const joint=g.joints?.[i]??0
     const type=parts[16*i+3],finish=parts[16*i+10]
     const index=joint+16+32*(finish+256*type)
     let value=owner.get(index)
     if(value==null){
       const actor=[seed,+car,joint,finish]
       const hit=Object.assign([-4,0,0,0,0,type],{actor})
       value=seedOf(digest(root,path,['commuter',...actor]),localMaterial(s,hit).mode)
       owner.set(index,value)
     }
     if(joint){
       const j=4*i
       anchors[j]=anchors[j+1]=anchors[j+2]=0
       anchors[j+3]=-value
     }else anchors[4*i+3]=value
   }
 }
}
// Only the compacted tree, rest frames and solids escape this call.
const bounds=new Float32Array(4+16*MAX)
// Match refinedAt in the linked ray query. Keep the f32 boundary band
// for the kernel to decide. The source geometry, charged population
// budget, chart offsets and order of the other leaves stay unchanged.
function covered(beds,start){
 if(!beds?.length)return
 return leaf=>{
   const i=leaf-start
   if(parts[i+3]!==9||parts[i+11]>=0||parts[i+10]<83||parts[i+10]>86)return false
   for(let j=0;j<beds.length;j+=3){
     if(parts[i+11]!==beds[j+2])continue
     const x=parts[i]-beds[j],z=parts[i+2]-beds[j+1]
     if(x*x+z*z<.63999)return true
   }
   return false
 }
}
function hierarchy(groups,n,exposure,s,beds){
 if(!n)return new Float32Array(4);
 const charts=groups.some(g=>g.actor||g.flight||g.sculpture),at=4+8*(2*n-1)
 const start=at+(charts?4*n:0),buf=bounds
 if(charts){
   const coat=actorMaterials(s)
   for(const g of groups)if(g.actor||g.flight)coat(g)
 }
 buf[0]=2*n-1;buf[1]=start;
 let next=4;
 function leaf(j,i){
   const p=16*i,x=parts[p],y=parts[p+1],z=parts[p+2];
   const c=abs(parts[p+7]),s=abs(parts[p+8]),w=parts[p+4],h=parts[p+5],l=parts[p+6];
   const tilt=abs(parts[p+14]),a=tilt?abs(parts[p+15]):1;
   const dz=l*a+h*tilt,dx=c*w+s*dz+abs(parts[p+12])*exposure+.0002;
   const dy=h*a+l*tilt+.0002,d=s*w+c*dz+abs(parts[p+13])*exposure+.0002;
   buf[j]=x-dx;buf[j+1]=y-dy;buf[j+2]=z-d;buf[j+3]=(next-4)/8;
   buf[j+4]=x+dx;buf[j+5]=y+dy;buf[j+6]=z+d;buf[j+7]=start+p
 }
 function join(j,k){
   for(let i=0;i<3;i++){
     buf[j+i]=min(buf[j+8+i],buf[k+i]);
     buf[j+4+i]=max(buf[j+12+i],buf[k+4+i])
   }
   buf[j+3]=(next-4)/8;buf[j+7]=0
 }
 function branch(lo,hi){
   const j=next;next+=8;
   if(hi===lo+1){leaf(j,lo);return}
   const mid=(hi+lo)>>1;branch(lo,mid);const k=next;branch(mid,hi);join(j,k)
 }
 // Split the widest occupied span in the local frame. A fixed world-grid
 // split scatters neighbouring pedestrians across the origin and makes
 // their parent boxes overlap the camera even on an empty pavement.
 // Traverse nearer children first. Leaves stay in the original part order.
 function top(lo,hi){
   const a=groups[lo]
   if(hi===lo+1){branch(a.first,a.end);return}
   const j=next;next+=8
   let lx=Infinity,ly=Infinity,lz=Infinity,hx=-Infinity,hy=-Infinity,hz=-Infinity
   for(let i=lo;i<hi;i++){
     const p=groups[i].first*16,x=parts[p],y=parts[p+1],z=parts[p+2]
     lx=min(lx,x);hx=max(hx,x)
     ly=min(ly,y);hy=max(hy,y)
     lz=min(lz,z);hz=max(hz,z)
   }
   const X=hx-lx,Y=hy-ly,Z=hz-lz
   const axis=X>=Z&&X>=Y?0:Y>=Z?1:2
   const cut=(axis===0?lx+hx:axis===1?ly+hy:lz+hz)*.5
   const left=s.target[axis]<=cut
   let mid=lo
   for(let i=lo;i<hi;i++){
     const g=groups[i]
     if((parts[g.first*16+axis]<cut)===left){
       groups[i]=groups[mid];groups[mid++]=g
     }
   }
   if(mid===lo||mid===hi)mid=(lo+hi)>>1
   top(lo,mid);const k=next;top(mid,hi);join(j,k)
 }
 top(0,groups.length);
 const trim=compactBounds(buf,.48,covered(beds,start))
 const packet=new Float32Array(start-trim+16*n)
 packet.set(buf.subarray(0,at-trim))
 if(charts)packet.set(anchors.subarray(0,4*n),at-trim)
 packet.set(parts.subarray(0,16*n),start-trim)
 return indexActors(packet,groups)
}
// Pose the same joint centres for both the ellipsoid mesh and a retained
// material point. Side and joint number survive level-of-detail changes.
function gait(s,a,sky){
 const {seed,speed}=a
 const H=.9+.19*seed,pace=a.route?.pace||a.cruise||1.45
 const phase=s.time*pace*5.4+seed*71,step=sin(phase)*min(1,speed/1.24)
 const bob=abs(step)*.019,rain=(seed*13%1)<sky.wet*.69
 const ground=a.route?.bridge?.071:a.route?.crossing?.045:.003
 return {H,phase,step,bob,rain,ground,speed}
}
function limbs({step,phase,speed,rain},j,add,full=true){
 const stride=j*step,leg=.46*stride,bend=leg+.41*max(0,-j*cos(phase))*(speed?1:0)
 const kneeZ=-.39*sin(leg),kneeY=.854-.39*cos(leg)
 add(j,j*.098,.854-.195*cos(leg),kneeZ*.5,.091,.255,.1,0,leg)
 add(j*2,j*.1,kneeY-.197*cos(bend),kneeZ-.197*sin(bend),.069,.246,.076,0,bend)
 if(!full)return
 add(j*3,j*.101,max(.07,kneeY-.394*cos(bend)),kneeZ-.394*sin(bend)+.063,.084,.066,.143,6,0)
 const arm=rain&&j===1?-.24:-.35*stride
 add(j*4,j*.216,1.205,-.126*sin(arm),.073,.211,.088,1,arm)
 const elbow=-.28*sin(arm),lower=rain&&j===1?-1.94:arm-.32
 add(j*5,j*.241,1.047-.122*cos(lower),elbow-.122*sin(lower),.063,.174,.07,1,lower)
 add(j*6,j*.241,1.047-.272*cos(lower),elbow-.272*sin(lower),.046,.066,.052,2,lower)
}
export function actorPose(s,a,joint){
 let at=[0,a.bridge?.04:0,0],pitch=0
 if(!a.car){
   const gaitPose=gait(s,a,conditions(s)),{H,ground,bob}=gaitPose
   at=[0,ground+bob*H,0]
   if(joint)limbs(gaitPose,Math.sign(joint),(id,u,y,v,w,h,l,c,tilt)=>{
     if(id!==joint)return
     at=[u*H,ground+(y+bob)*H,v*H];pitch=tilt
   })
 }
 const origin=districtVector(at,a.angle)
 origin[0]+=a.x;origin[2]+=a.z
 const d=sin(pitch),c=cos(pitch)
 return {origin,basis:[[1,0,0],[0,c,d],[0,-d,c]].map(v=>districtVector(v,a.angle))}
}
export function actors(s,side=1440,live=false,city=null){
 const groups=[],queue=[],sky=conditions(s)
 // Part offsets are absolute within this packet. Use one dense signed
 // table instead of a sparse array per person indexed from the first
 // part in the entire city. Delayed picks keep their own table.
 const joints=new Int8Array(MAX)
 const [cx,cy,cz]=s.target,scale=side*s.lens/[36,23.5,17.3,13.2,43.8,36][s.sensor||0];
 let count=0,x,z,dx,dz,k,vx,vz,code,ground=0,bobOffset=0;
 function start(X,Z,angle,seed,velocity,id=0){
   x=X;z=Z;dx=sin(angle);dz=cos(angle);k=seed;code=id;
   vx=velocity*dx;vz=velocity*dz;
   groups.push({first:count,end:0})
 }
 function part(u,y,v,w,h,l,t,c=0,pitch=0,tone=k,joint=0){
   if(joint)joints[count]=joint
   const rest=count*4
   anchors[rest]=u;anchors[rest+1]=y-bobOffset;anchors[rest+2]=v;anchors[rest+3]=0
   const j=count++*16;
   parts[j]=x+u*dz+v*dx;parts[j+1]=y+ground;parts[j+2]=z-u*dx+v*dz;parts[j+3]=t;
   parts[j+4]=w;parts[j+5]=h;parts[j+6]=l;parts[j+7]=dz;parts[j+8]=dx;
   parts[j+9]=tone;parts[j+10]=c;parts[j+11]=code;parts[j+12]=vx;parts[j+13]=vz;
   parts[j+14]=pitch?sin(pitch):0;parts[j+15]=pitch?cos(pitch):1
 }
 function finish(){groups[groups.length-1].end=count;ground=bobOffset=0}
 function item(o,i,ext){
   start(o.x,o.z,o.angle,i,0);
   if(o.form>=4&&o.form<=9||structural(o.form)){
     const r=o.r
     // A stroke is placed in its parent's chart. Keep this transform
     // alongside the district bounds even if there are no other actors.
     groups[groups.length-1].sculpture=true
     code=1
     for(const [u,y,v,w,h,l,tilt] of sculpture(o).parts){
       part(u*r,o.y+y*r,v*r,w*r,h*r,l*r,19,0,tilt)
       // The frame's fourth word stays zero. The object already has
       // a material address. A quarter-turn also rotates the offset.
       const offset=4*(count-1)
       anchors[offset]=(tilt?-v:u)*r
       anchors[offset+1]=y*r
       anchors[offset+2]=(tilt?u:v)*r
       if(tilt){
         // A quarter-turn puts local Z along the baseline. The same pitch
         // transform as an articulated limb now gives a slanted extrusion.
         const j=(count-1)*16;parts[j+7]=-dx;parts[j+8]=dz
       }
     }
   }else part(0,o.y,0,...ext,o.form?19:18);
   finish()
 }
 function person(a,px){
   const {x,z,angle,seed,speed}=a;
   const style=floor(seed*531)%8,coat=style===0||style===3||style===6
   const pose=gait(s,a,sky),{H,bob,rain}=pose
   ground=pose.ground;bobOffset=bob*H
   start(x,z,angle,seed,speed,style);vx=a.vx??vx;vz=a.vz??vz;
   function p(u,y,v,w,h,l,c,pitch=0,t=14){part(u*H,(y+bob)*H,v*H,w*H,h*H,l*H,t,c,pitch)}
   // A recognizable silhouette even below 18 projected pixels.
   p(0,1.09,0,.219,.395,.147,1,.065);
   if(px<17)p(0,.51,0,.158,.48,.116,0);
   else{
     p(0,coat?.833:.885,-.013,coat?.233:.197,coat?.297:.184,.163,1);
     if(px>45){
       p(0,1.332,.013,.269,.122,.144,1);
       p(0,1.443,.018,.084,.089,.083,2);
       p(0,1.396,.02,.147,.062,.136,style%3===0?4:1);
       if(style===2||style===5)p(0,1.146,-.163,.168,.257,.095,5,-.085);
       if(style===3)p(-.105,1.223,.136,.052,.218,.035,4,.12)
     }
     groups[groups.length-1].joints=joints
     function limb(id,u,y,v,w,h,l,c,pitch){
       joints[count]=id
       p(u,y,v,w,h,l,c,pitch)
     }
     for(let j=-1;j<=1;j+=2)limbs(pose,j,limb,px>33)
   }
   p(0,1.607,.024,.117,.157,.131,2,-.09);
   p(0,1.685,-.008,.132,.111,.153,3);
   if(px>50){
     p(0,1.605,-.055,.128,.124,.107,3);
     if(style===1||style===6)p(0,1.527,-.097,.147,.213,.097,3);
     if(style===4){p(0,1.731,-.008,.143,.102,.152,4);p(0,1.695,.076,.147,.021,.161,4)}
     if(style===7)p(0,1.665,-.144,.082,.087,.085,3);
     if(px>96){
       p(0,1.587,.145,.023,.034,.03,2);
       for(let j=-1;j<=1;j+=2){
         p(j*.045,1.624,.146,.016,.007,.009,7);
         p(j*.047,1.647,.137,.029,.006,.012,3);
         p(j*.116,1.578,.01,.019,.037,.024,2)
       }
     }
   }
   if(px>105){
     // Cuffs, joined shoulder straps, a collar and carried accessories.
     for(const j of [-1,1]){
       if(style===2||style===5)p(j*.136,1.239,.121,.024,.173,.022,5,.115)
       if(coat)p(j*.086,1.335,.143,.057,.111,.027,4,-.42)
       if(style===1||style===6)p(j*.108,1.565,.061,.042,.139,.056,3,-.21)
       if(px>182&&seed*113%1<.26)p(j*.049,1.619,.15,.044,.026,.011,7)
     }
     p(0,1.54,.141,.03,.005,.008,8)
     if(style===2)p(0,1.767,-.099,.068,.071,.078,3)
     if(style===0||style===7){
       p(-.278,1.031,-.004,.072,.126,.184,5)
       p(-.226,1.245,0,.021,.188,.039,5,-.22)
     }
     if(style===6||style===7)p(.062,1.241,.158,.048,.154,.037,4)
     if(px>162&&coat)for(let n=0;n<4;n++)p(.017,1.25-.086*n,.148,.01,.01,.01,6)
   }
   if(rain){
     p(.046,1.885,.052,.644,.237,.644,1,0,15);
     if(px>27){p(.046,2.128,.052,.023,.049,.023,3,0,7);p(.223,1.561,.258,.012,.41,.012,0,0,7)}
   }
   finish()
 }
 // Taxi, hatch, saloon, estate, crossover, coupe and delivery van.
 function vehicle(a,px){
   const {x,z,angle,seed,speed}=a;
   const model=vehicleModel(seed),van=model===7,suv=model===5,fast=model===6;
   const w=widths[model],l=lengths[model];
   const h=[0,1.49,1.45,1.43,1.52,1.72,1.26,2.18][model];
   const hood=fast?.794:van?1.065:suv?.995:.91;
   const back=model===4||suv||van||model===2;
   const roof=back?l*.736:l*.624;
   start(x,z,angle,seed,speed,model);vx=a.vx??vx;vz=a.vz??vz;
   ground=a.bridge?.04:0;
   const turn=a.route?.drive?.corner,brake=speed<.7*(a.route?.cruise||0);
   const indicating=turn&&a.travel>turn.enter-16&&a.travel<turn.exit&&((s.time*1.45+seed)%1)<.5;
   const lamps=s.alt<.25||sky.wet>.43||sky.haze>.67;
   part(0,(hood+.254)/2,0,w,(hood-.254)/2,l,10);
   part(0,(hood+h)*.5-.02,-.23,w*.934,(h-hood)*.5+.039,roof,11);
   part(0,h,-.27,w*.86,.042,roof-.338,10);
   if(px>117){
     // Sealed roof glazing, window surrounds, grille, split lamps, rails.
     if(!van&&model!==1&&seed*151%1<.61)part(0,h+.044,-.25,w*.695,.007,(roof-.34)*.57,7,92)
     for(const j of [-1,1]){
       part(j*w*.935,(hood+h)*.5,-roof*.54,.018,(h-hood)*.49,.051,7)
       part(j*w*.936,hood+.02,-.238,.012,.015,roof*.92,7,91)
       part(j*(w+.065),hood+.11,.667,.078,.038,.009,7,92)
       part(j*(w+.012),hood-.02,-.17,.022,.019,l*.72,7,91)
       if(lamps)part(j*w*.56,hood-.216,l+.034,.087,.017,.012,13,0)
       if(brake)part(j*w*.64,hood-.19,-l-.043,.129,.017,.012,13,1)
     }
     if(px>214){
       for(let i=0;i<4;i++)part(0,.56+i*.036,l+.042,.318,.007,.011,7,91)
       if(brake)part(0,hood-.112,-l-.039,.43,.014,.012,13,1)
       if(van)part(0,1.496,-2.421,.021,.583,.013,7)
     }
   }
   if(van)part(0,1.516,-.847,w*.962,.637,1.571,10,4);
   if(model===1)part(0,h+.109,-.17,.267,.079,.15,13,2);
   if(px>48){
     for(let j=-1;j<=1;j+=2){
       part(j*(w+.064),hood+.099,.761,.103,.059,.094,10);
       part(j*w*.934,(h+hood)*.5,-.136,.021,(h-hood)*.5,.046,7);
       part(j*w,.343,0,.016,.052,l*.81,7);
       if(px>118){
         part(j*w,hood-.115,.115,.016,.018,.098,17);
         part(j*w,hood-.115,-.91,.016,.018,.098,17);
         if(suv||model===4)part(j*w*.68,h+.064,-.35,.032,.042,roof*.76,7)
       }
     }
     for(let d=-1;d<=1;d+=2){
       part(0,.383,d*(l+.014),w*.92,.052,.036,7);
       part(0,.615,d*(l+.013),.362,.092,.025,7);
       part(0,.514,d*(l+.03),.204,.058,.022,17)
     }
   }
   for(let j=-1;j<=1;j+=2){
     part(j*w*.7,hood-.16,l+.001,.211,lamps?(fast?.037:.061):.019,.029,13,0);
     part(j*w*.7,hood-.111,-l-.015,.203,brake?(van?.141:.082):.026,.031,13,1);
     if(indicating&&turn.dir===j){
       part(j*w*.91,hood-.154,l+.026,.064,.047,.038,13,2);
       part(j*w*.91,hood-.102,-l-.044,.064,.046,.036,13,2);
     }
     const radius=suv||van?.353:.309;
     if(px>16)for(let d=-1;d<=1;d+=2){
       part(j*(w-.055),radius+.033,d*l*.624,.144,radius,radius,12);
       if(px>57)part(j*(w+.079),radius+.033,d*l*.624,.025,radius*.62,radius*.62,12,1)
     }
   }
   finish()
 }
 let serial=0;
 function add(car,x,z,angle,seed,speed,route=null){
   const id=serial++;
   const r2=(x-cx)**2+(z-cz)**2+(cy-1)**2;
   if(r2>(car?260:168)**2)return
   queue.push({x,z,angle,seed,speed,car,r2,route,id})
 }
 function airborne(x,z,a,vX,vZ,flight,tag=0){
   start(x,z,a,0,0,tag);vx=vX;vz=vZ
   if(flight)Object.assign(groups[groups.length-1],{flight,joints})
 }
 function build(population,beds){
   pollinatorStudy(s,scale,min(410,MAX-count-80),airborne,part,finish,city?.habitat)
   wildlife(s,city?.habitat,scale,min(330,MAX-count-80),airborne,part,finish)
   // Projected error orders the geometry only. Neither the camera nor
   // the finite mesh buffer ever removes a simulated traffic participant.
   let reserve=0
   const ready=[]
   for(const actor of population??queue){
     const r2=(actor.x-cx)**2+(actor.z-cz)**2+(cy-1)**2
     // Below 16 projected pixels a walker keeps torso, legs, head,
     // hair and optional umbrella. A car keeps its body and lamps.
     reserve+=actor.car?12:5
     ready.push({actor,r2})
   }
   // Keep the tracked participant detailed even when it is offscreen.
   const selected=s.observedSite?.actor??s.inspect?.site?.actor
   const tracked=a=>selected&&a.seed===selected[0]&&+a.car===selected[1]
   ready.sort((a,b)=>selected?+tracked(b.actor)-+tracked(a.actor)||a.r2-b.r2:a.r2-b.r2);
   // Reserve every remaining silhouette first. The motion hierarchy also
   // serves the backwards-facing rays from mirrors, glass and emitters.
   // A pathological map may need a single body per distant participant.
   if(count+ready.length>MAX)throw RangeError('Crowd exceeds the district address space')
   // Keep the former near-field allocation even on a very dense new
   // road graph. Only compress reservations at the far end of the list.
   let single=ready.length
   const distant=MAX-max(5600,count+76)
   while(reserve>distant&&single)reserve-=ready[--single].actor.car?11:4
   for(let i=0;i<ready.length;i++){
     const {actor:a,r2}=ready[i]
     const base=a.car?12:5
     reserve-=i<single?base:1
     const free=MAX-count-reserve
     const px=free<76?0:tracked(a)?Infinity:scale/sqrt(max(.02,r2))
     if(free<base){
       start(a.x,a.z,a.angle,a.seed,a.speed,a.car?vehicleModel(a.seed):floor(a.seed*531)%8)
       vx=a.vx??vx;vz=a.vz??vz
       if(a.car){
         const model=vehicleModel(a.seed)
         part(0,.84,0,widths[model],.63,lengths[model],10)
       }else{
         const {H,bob,ground:y}=gait(s,a,sky)
         ground=y;bobOffset=bob*H
         part(0,.87*H+bobOffset,0,.219*H,.866*H,.147*H,14,1)
       }
       finish()
     }else if(a.car)vehicle(a,px*3)
     else person(a,px*1.76)
     groups[groups.length-1].actor={seed:a.seed,car:a.car}
   }
   if(city)city.bodies=population??queue;
   return hierarchy(groups,count,live?0:s.shutter*.5,s,beds)
 }
 return {build,item,walker:(...v)=>add(false,...v),car:(...v)=>add(true,...v)}
}
