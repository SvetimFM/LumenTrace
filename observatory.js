// Far Meridian. All spans are in metres. The tangential supports, struts and
// panels have finite thickness for silhouettes, reflections and grazing shadows.
import {rng} from './world.js?v=404052f204e8'
const {sin,cos,hypot,atan2,PI,abs,max,min,floor}=Math
const TAU=2*PI

// The same local frame handles the ring's radial panels, the reflector's
// inclined facets and arbitrary links joining two hard points.
function frame(A,box,x,z){
 function metal(u,y,v,w,h,l,finish=91,yaw=0,pitch=0){
   box(A,x+u,y,z+v,7,w,h,l,yaw,.42,finish)
   if(pitch){
     const o=A[A.length-1]
     o[14]=sin(pitch);o[15]=cos(pitch)
   }
 }
 function beam([a,b,c],[u,y,v],r,finish=91){
   const dx=u-a,dy=y-b,dz=v-c
   metal(.5*(a+u),.5*(b+y),.5*(c+v),r,r,hypot(dx,dy,dz)*.5+.012,
     finish,atan2(dx,dz),-atan2(dy,hypot(dx,dz)))
 }
 function lamp(u,y,v,w,h,l,color=0){
   box(A,x+u,y,z+v,13,w,h,l,0,.2,color)
 }
 return {metal,beam,lamp}
}
function emitter({metal,beam,lamp},r,key,level){
 const high=level>=2,mid=level>=1,Y=r*.75
 const N=high?64:mid?40:24
 const depth=.85+(key%5)*.13,offset=key%2?3.26:2.53
 const point=(t,R,v)=>[R*sin(t),Y+R*cos(t),v]
 for(let i=0;i<N;i++){
   const t=(i+.5)*TAU/N,arc=PI*r/N
   const [x,y]=point(t,r,0)
   if(y< -arc-.9)continue
   // Air gap between the laminated core and the outer tension band.
   const strip=(shift,v,w,h,l,mat)=>metal(x+shift*sin(t),y+shift*cos(t),v,w,h,l,mat,PI/2,t)
   strip(0,0,depth,.74,arc+.064,mid?0:95)
   if(!mid)continue
   const accent=i%8===0||i%8===7
   for(const sign of [-1,1]){
     strip(0,sign*(depth+.083),.091,.66,arc*.955,accent?90:95)
     if(high){
       // Riveted expansion joints, inset seams and running lights.
       strip(-.42,sign*(depth+.18),.027,.074,arc*.81,91)
       strip(-.74,sign*(depth-.22),.085,.09,arc*.99,accent?95:90)
       if(key%3===0)strip(offset-.17,sign*.41,.21,.14,arc*(1+offset/r)+.031,90)
       if(i%3===0){
         const [u,H]=point(t,r-.21,0)
         lamp(u,H,sign*(depth+.20),.089,.084,.051,i%8===0?2:0)
       }
     }
   }
   strip(offset,0,depth*.46,.134,arc*(1+offset/r)+.031,91)
   if(high){
     const a=TAU*i/N,b=TAU*(i+1)/N
     // Alternating Warren truss, both sides of the load path.
     for(const sign of [-1,1]){
       const z=sign*depth*.41
       beam(point(a,r+(i%2?.68:offset),z),point(b,r+(i%2?offset:.68),z),.069,95)
     }
     if((i&3)===1){
       strip(offset+.21,0,.93,.126,arc*.817,90)
       strip(.5*(offset+.57),0,.82,.5*(offset-.62),.105,91)
     }
   }else if(i%2===0)strip(.5*(offset+.57),0,.34,.5*(offset-.62),.129,95)
 }
 for(const sign of [-1,1]){
   const u=sign*r
   metal(u,1.04,0,4.04,1.04,5.63,91)
   metal(u,Y*.51,0,1.46,Y*.51,2.6,95)
   if(!mid)continue
   metal(u,Y*.77,0,1.78,Y*.15,2.85,0)
   for(let k of [-1,1]){
     beam([u+sign*3.48,1.73,k*5.23],[u,Y*.95,k*1.85],.335,95)
     metal(u,Y*.78,k*2.92,1.61,.186,.119,90)
     lamp(u,Y*.78,k*3.049,.69,.051,.028,2)
     if(high){
       for(let n=0;n<6;n++)metal(u+1.6*sign,2.46+n*.62,k*2.22,.432,.18,.56,91)
       for(let n=0;n<3;n++)metal(u+(n-1)*.71,Y*.39,2.71*k,.114,Y*.29,.086,n===1?90:0)
       metal(u+sign*3.41,2.31,k*4.95,.539,.26,.69,0)
     }
   }
 }
}
function runway({metal,lamp},key,level){
 // Each section covers [-48,48] in lot space. The coil is 32 m north.
 const Z=-32
 metal(0,.012,Z,4.83,.012,48,0)
 for(const s of [-1,1]){
   // Leave a 3.6 m break at the transfer axis, six metres past lot centre.
   function split(x,y,w,h,m){
     metal(x,y,Z-21.9,w,h,26.10,m)
     metal(x,y,Z+27.9,w,h,20.10,m)
   }
   split(4.22*s,.235,.47,.22,91)
   metal(3.69*s,.094,Z,.063,.082,48,90)
   if(!level)continue
   split(4.22*s,.49,.313,.048,0)
   metal(2.21*s,.032,Z,.09,.009,48,95)
   for(let i=-4;i<4;i++){
     if(i===0)continue
     const v=Z+i*12+6
     metal(4.22*s,.59,v,.435,.131,1.3,95)
     lamp(4.22*s,.727,v,.078,.018,.92,i%3===0?2:0)
   }
   if(level===1)continue
   metal(.128*s,.065,Z,.038,.051,48,91)
   // Segmented service pipes, mounted above the outboard conduit.
   for(let k of [-1,1])split((5.38+k*.17)*s,.39,.121,.114,k>0?95:90)
   for(let i=0;i<12;i++){
     const v=Z+8*i-44
     metal(5.41*s,.224,v,.55,.21,.118,0)
     metal(5.41*s,.55,v,.385,.056,.159,91)
     if(i%4===0){
       const H=(key%2===0?1.96:2.54)
       metal(5.91*s,H/2,v,.141,H/2,.121,91)
       metal(5.91*s,H*.74,v,.211,.165,.186,90)
       metal(5.91*s,H-.26,v,.192,.24,.155,0)
       lamp(5.91*s,H-.26,v,.098,.14,.171,2)
     }
   }
   for(let i=-16;i<16;i++){
     const v=Z+i*3+1.5
     metal(1.135*s,.026,v,.954,.018,1.459,i%8===0?91:0)
     metal(2.936*s,.029,v,.478,.018,1.466,91)
     if(i%4===0)metal(3.53*s,.092,v,.068,.069,.78,95)
     if(i%8===0){
       lamp(.48*s,.047,v,.054,.013,.207,2)
       metal(.48*s,.043,v,.101,.009,.247,91)
     }
   }
 }
}
// Paraboloid z = r² / (4f) in the dish basis. The three feed struts
// converge at the focus independently of the number of radial segments.
function dish({metal,beam,lamp},h,key,level){
 const r=rng(key),R=4+h*.31,f=.615*R,a=TAU*r(),t=.45+.47*r()
 const N=level===2?24:level?14:8,M=level===2?5:level?3:2
 const ca=cos(a),sa=sin(a),ct=cos(t),st=sin(t)
 function p(x,y,z){
   return [ca*x+sa*(ct*z+st*y),h+ct*y-st*z,-sa*x+ca*(ct*z+st*y)]
 }
 const point=(angle,radius)=>p(radius*sin(angle),radius*radius/(4*f),radius*cos(angle))
 metal(0,.41,0,4.74,.41,4.74,91,a)
 metal(0,.48*h,0,1.17,.48*h,1.17,91,a)
 metal(0,.84*h,0,1.78,.74,1.78,90,a)
 if(level){
   for(let k of [-1,1]){
     metal(...p(k*1.65,-.28,0),.27,1.12,.87,0,a,t)
     for(let n of [-1,1])beam([k*3.2,.84,n*3.2],[k*1.08,h*.72,n*1.08],.24,95)
   }
   for(let j=1;j<=4;j++)metal(0,j*.153*h,0,1.32,.14,1.32,0,a)
 }
 const center=p(0,f,0)
 // Strip the reflector in elevation angles. Each facet is tangent
 // along its own meridian. Finite panel thickness covers the seam.
 const slices=level===2?20:level?10:6
 for(let i=0;i<slices;i++){
   const x=R*(2*(i+.5)/slices-1),z=Math.sqrt(R*R-x*x)
   const thickness=.054+R/slices*abs(x)/(2*f)
   for(let j=0;j<M;j++){
     const v=z*(2*(j+.5)/M-1)
     const y=(x*x+v*v+(z/M)**2)/(4*f)
     const angle=atan2(v,2*f)
     metal(...p(x,y,v),R/slices+.002,thickness,z/(M*cos(angle))+.011,95,a,t-angle)
   }
 }
 for(let i=0;i<N;i++){
   const angle=i*TAU/N
   if(i%2===0&&level)beam(p(0,-1.21,0),point(angle,R),.09,91)
   if(level)beam(point(angle,R),point(angle+TAU/N,R),.11,91)
   if(level===2&&i%6===0)lamp(...point(angle,R),.13,.13,.13,1)
 }
 for(let i=0;i<3;i++)beam(point(i*TAU/3,R),center,.064,91)
 metal(...center,.34,.35,.34,90,a,t)
 lamp(center[0],center[1]+.37,center[2],.056,.047,.056,1)
}
function panels({metal,beam},h,key,level){
 const pitch=.26+.34*rng(key)()
 const n=level===0?1:5
 metal(0,h-.19,0,15.4,.16,.21,91)
 for(const i of [-1,1])metal(10*i,h/2,0,.18,h/2,.21,91)
 for(let i=0;i<n;i++){
   const x=((i+.5)/n-.5)*31
   metal(x,h,0,15.44/n,.074,4,92,0,pitch)
   if(level===2){
     for(let j of [-1,1]){
       metal(x+j*3.051,h,0,.037,.122,4.012,91,0,pitch)
       metal(x,h-j*4*sin(pitch),j*4*cos(pitch),3.075,.112,.05,95,0,pitch)
     }
     metal(x,h-.18,0,.084,.13,4,91,0,pitch)
     for(const j of [-1,1])beam([x,h-.25,0],[x,j*-3.75*sin(pitch)+h,j*3.75*cos(pitch)],.046)
   }
 }
}
function control({metal,beam,lamp},h,key,level){
 // Observation strip is a genuine glass floor in the city BVH.
 metal(0,h*.5,0,4.81,h*.5,5.2,0)
 for(const y of [h-.21,h+4])metal(0,y,0,6.54,.24,8.09,95)
 const mast=(key%3+1)*3.1
 metal(0,h+4+mast*.5,0,.091,.5*mast,.091,91)
 lamp(0,h+4.1+mast,0,.12,.16,.12,1)
 if(!level)return
 for(const s of [-1,1]){
   metal(s*4.8,1.1,0,1.71,1.1,7.85,91)
   metal(s*5.71,h*.49,0,.35,h*.49,3.65,95)
   metal(s*5.82,.53*h,0,.41,.41,4.01,90)
   for(let n of [-1,1]){
     beam([s*6,.9,n*7],[s*4.2,h,n*4],.36,95)
     if(level===2)for(let i=0;i<7;i++)metal(s*4.89+(i-3)*.36,h*.42,n*5.19,.089,h*.38,.31,91)
   }
 }
}
// A walkable transfer lock with a matching landing cradle across the rails.
// The null-gravity transfer car sits on articulated jacks while docked.
// x follows the pressure tunnel, z follows the runway, y is local vertical.
function transfer({metal,beam,lamp},key,length,level){
 const r=rng(key^0x78b2f35),fine=level===2,trim=r()<.32?91:90
 const z=6,axis=1.71,start=8,end=length,mid=(start+end)/2
 const n=fine?16:8,R=1.73
 // The tube has an open entrance. The inboard end terminates at the
 // control tower's hatch. Even low detail keeps the same passage clear.
 function shell(at,half,radius,depth,material){
   for(let i=0;i<n;i++){
     const a=TAU*i/n
     metal(at,axis+radius*cos(a),z+radius*sin(a),half,depth,(radius+depth)*Math.tan(PI/n)+.002,material,0,a)
   }
 }
 metal(0,.067,z,8.12,.066,1.53,91)
 metal(mid,.09,z,(end-start)*.5,.09,1.09,91)
 shell(mid,(end-start)*.5,R,.106,95)
 for(const x of [start,end-.34])shell(x,.183,1.72,.202,trim)
 metal(end,axis,z,.12,1.55,1.29,0)
 metal(end-.129,axis,z,.042,1.41,1.12,91)
 lamp(8,3.754,z,.2,.048,.34)
 if(!level)return
 // Docking guide and regolith-proof teeth around the airlock.
 for(const s of [-1,1]){
   metal(0,.144,z+s*1.31,8.1,.019,.052,trim)
   for(let i=0;i<4;i++){
     metal(s*(i*1.8+1.6),.146,z+s*1.06,.06,.025,.128,95,PI*.21)
     lamp(s*(i*1.8+1.6),.159,z-s*1.25,.044,.016,.049,2)
   }
   metal(7.75,1.72,z+1.64*s,.231,1.64,.29,91)
   metal(7.455,1.56,z+1.64*s,.075,1.46,.215,0)
   lamp(7.358,1.57,z+1.64*s,.034,.911,.052,s<0?2:0)
   metal(end-.183,axis,z+s*.46,.062,1.274,.424,95)
   metal(end-.254,axis+.22,z+s*.46,.04,.299,.247,92)
   lamp(end-.25,axis+1.33,z+s*.36,.044,.034,.27,2)
   metal(mid,.352,z+1.13*s,(end-start)*.5,.257,.304,0)
   metal(mid,.651,z+1.15*s,(end-start)*.5,.043,.153,95)
   lamp(mid,.329,z+.831*s,(end-start)*.5,.029,.022,2)
   for(let h=0;h<2;h++)
     metal(mid,1.38+h*.4,z+1.983*s,(end-start)*.5,.088,.111,h?91:trim)
 }
 const bays=4+(key%2),step=(end-start)/bays
 for(let i=0;i<bays;i++){
   const x=start+step*(i+.5)
   if(i)shell(x-step*.5,.136,1.733,.22,i===bays-1?trim:91)
   metal(x,3.246,z,step*.46,.106,.29,0)
   lamp(x,3.128,z,step*.345,.035,.117,0)
   if(!fine)continue
   metal(x,.184,z,step*.486,.011,.81,i%2?91:95)
   for(const s of [-1,1]){
     // Recessed side displays, rails and external service covers.
     metal(x,1.672,z+1.569*s,step*.277,.38,.081,91)
     metal(x,1.692,z+1.478*s,step*.26,.313,.034,92)
     metal(x,1.211,z+1.358*s,step*.38,.043,.069,trim)
     lamp(x-step*.22,1.692,z+1.429*s,.017,.241,.019,i%2?0:2)
     metal(x,2.61,z+1.644*s,step*.407,.235,.135,95,0,-s*.52)
     metal(x,1.55,z+1.982*s,.098,1.188,.201,91)
     for(let j=0;j<4;j++)metal(x+step*(j-1.5)*.112,3.54,z+s*.48,.158,.105,.185,91)
   }
 }
 // A thermal loop rises to two opposing banks of radiator panels.
 const X=mid+1.1,Y=4.86+r(),Z=z-3.77
 metal(X,1.65,Z,2.21,1.65,.97,91)
 metal(X,3.2,Z,2.4,.19,1.19,trim)
 metal(X,(Y+3.21)/2,Z,.13,(Y-3.21)/2,.172,91)
 metal(X,Y,Z,4.58,.111,.165,91)
 const fins=3+floor(r()*4)
 for(const s of [-1,1]){
   metal(X+s*1.44,2.2,Z+1.26,.098,.107,1.05,trim)
   beam([X,3.37,Z],[X+3.91*s,Y-.11,Z],.089,91)
   for(let i=0;i<fins;i++){
     const x=X+s*(.44+(i+.5)*4.08/fins)
     metal(x,Y,Z,1.924/fins,1.554,.079,95,0,.16)
     if(fine){
       metal(x,Y,Z-.117,.055,1.557,.06,91,0,.16)
       metal(x,Y+1.123,Z+.054,1.955/fins,.132,.119,trim,0,.16)
     }
   }
   lamp(X+s*4.57,Y,Z,.084,.086,.082,1)
 }
}
// A servicing arm folds over the occupied lander or swings back toward
// its cargo rack. Each elbow has paired links with a cable reel at the wrist.
function crane({metal,beam,lamp},H,r,fine){
 const reach=r()<.59
 const root=[-18.76,1.28,6],elbow=[-18.33,H+3.02,5.7]
 const wrist=reach?[-13,H+3.62,6]:[-18.61,H+1.32,1.77]
 const end=reach?[-13,H+2.28,6]:[-18.61,1.69,1.77]
 metal(-18.76,.62,6,.832,.62,.882,91)
 metal(-18.76,1.16,6,.956,.116,.981,90)
 for(const [a,b] of [[root,elbow],[elbow,wrist],[wrist,end]]){
   beam(a,b,.137,91)
   if(!fine)continue
   for(const sign of [-1,1]){
     const side=v=>[v[0]+(a===elbow&&!reach?.276*sign:0),v[1],v[2]+(a===elbow&&!reach?0:.276*sign)]
     beam(side(a),side(b),.071,90)
   }
 }
 for(const point of [root,elbow,wrist]){
   metal(...point,.269,.282,.385,95)
   if(fine)for(const d of [-1,1])metal(point[0],point[1],point[2]+d*.392,.14,.133,.027,0)
 }
 metal(...end,.413,.156,.461,90)
 lamp(wrist[0],wrist[1]+.338,wrist[2],.069,.069,.083,1)
 if(!reach){
   metal(-18.61,.81,1.77,.972,.82,1.084,91)
   if(fine)for(const side of [-1,1])metal(-18.61+side*.667,.81,1.77,.094,.847,1.103,95)
 }
}
function lander(kit,key,level){
 const {metal,beam,lamp}=kit
 const r=rng(key^0x19cd72),X=-13,Z=6,trim=r()<.36?91:90,H=3.13+.92*r(),fine=level===2
 const n=fine?16:8
 function ring(y,rad,height,mat,tilt=0){
   for(let i=0;i<n;i++){
     const a=TAU*i/n,b=rad+abs(height*sin(tilt))
     metal(X+sin(a)*rad,y,Z+cos(a)*rad,b*Math.tan(PI/n)+.003,height,.098,mat,a,tilt)
   }
 }
 metal(X,.072,Z,5.156,.072,5.156,91)
 metal(X,H-1.045,Z,1.36,.77,1.36,0)
 ring(H-1.156,2.193,.486,trim)
 ring(H-.24,1.872,.495,95,-.515)
 ring(H+.54,1.628,.48,92)
 ring(H+1.34,1.328,.546,95,-.624)
 metal(X,H+1.786,Z,1.13,.109,1.132,0)
 for(let i=0;i<4;i++){
   const a=(i+.5)*TAU/4
   const p=(rad,y,k=0)=>[X+rad*sin(a)+k*cos(a),y,Z+rad*cos(a)-k*sin(a)]
   beam(p(2.046,H-1.21),p(4.22,.324),.128,95)
   metal(...p(4.22,.258),.466,.119,.391,0,a)
   if(!level)continue
   beam(p(1.543,H-.19),p(4.219,.324),.092,91)
   for(let s of [-1,1])beam(p(1.907,H-1.47,s*.973),p(3.47,.795),.068,trim)
   metal(...p(2.437,H-1.084),.313,.621,.432,91,a)
   metal(...p(2.524,H-.281),.119,.214,.221,95,a)
   lamp(...p(2.51,H-.023),.061,.093,.109,i&1?2:0)
   if(fine)for(let j=0;j<4;j++)metal(...p(2.821,H-.854-j*.142),.274,.032,.081,0,a)
 }
 if(!level)return
 ring(.152,4.75,.014,95)
 ring(H+.147,1.7,.046,91)
 ring(H+1.962,.642,.151,trim)
 metal(X,H+1.96,Z,.567,.118,.571,91)
 // Docking collar and ladder to the cargo pallet.
 for(const s of [-1,1]){
   for(let k=0;k<2;k++){
     metal(X+5*s,.189,Z+(k?4.91:-4.91),.157,.102,.159,0)
     lamp(X+5*s,.307,Z+(k?4.91:-4.91),.067,.048,.066,2)
   }
   beam([X+3.343,.17,Z+.523*s],[X+1.979,H-.412,Z+.523*s],.043,95)
   metal(X+2.313,H-1.031,Z+s*.813,.13,.646,.178,91)
 }
 for(let i=1;i<=7;i++)metal(X+3.34-i*.17,.17+i*(H-.575)/8,Z,.074,.033,.516,91)
 crane(kit,H,r,fine)
 const antenna=X-.944
 metal(antenna,H+2.69,Z,.032,1.03,.033,95)
 lamp(antenna,H+3.75,Z,.037,.057,.039,1)
 if(!fine)return
 for(let i=0;i<n;i++){
   const a=TAU*(i+.5)/n
   metal(X+1.67*sin(a),H+.543,Z+1.67*cos(a),.05,.515,.094,95,a)
   if(i%2===0)lamp(X+4.83*sin(a),.19,Z+4.83*cos(a),.053,.035,.052,0)
 }
}

export function observatory(A,box,g,view,limit){
 const start=A.length
 const dist=([x,z])=>hypot(x-view.x,z-view.z,view.altitude||0)
 const lod=d=>d<106&&view.pixels/d>7?2:d<230&&view.pixels/d>3.5?1:0
 // Build whole assemblies, nearest first. A partial hoop is much more
 // distracting than losing a tiny instrument at the far horizon.
 for(const entry of g.hoops.slice().sort((a,b)=>dist(a)-dist(b))){
   const [x,z,r,key]=entry,d=dist(entry)
   if(d>469)continue
   const kit=frame(A,box,x,z)
   const level=min(lod(d),A.length+1400<limit?2:A.length+420<limit?1:0)
   emitter(kit,r,key,level);runway(kit,key,level)
 }
 // Transfer bays share the global rail coordinate, surviving origin changes.
 const pads=g.hoops.map(([x,z,,key])=>[x,z-32,key]).sort((a,b)=>dist(a)-dist(b))
 for(const pad of pads){
   const [x,z,key]=pad,d=dist(pad)
   if(d>256)continue
   const tower=g.installations.find(([u,v,t])=>t==='control'&&u-x>=32&&u-x<35&&abs(v-z-11.5)<=2.51)
   if(!tower)continue
   // Protect the distant instrument silhouettes before adding interior fit-out.
   const room=limit-A.length-1680
   const level=min(d<64?2:lod(d),room>=605?2:room>=330?1:room>=115?0:-1)
   if(level<0)break
   const kit=frame(A,box,x,z)
   transfer(kit,key,tower[0]-x-4.81,level);lander(kit,key,level)
 }
 const kinds={control,array:panels,antenna:dish}
 for(const entry of g.installations.slice().sort((a,b)=>dist(a)-dist(b))){
   const [x,z,kind,key,h]=entry,d=dist(entry)
   if(d>371&&kind!=='control')continue
   const level=min(lod(d),A.length+280<limit?2:A.length+80<limit?1:0)
   if(A.length+25>limit&&kind!=='control')continue
   kinds[kind](frame(A,box,x,z),h,key,level)
 }
 return A.length-start
}

// Rails are spaced at five 96 m cells. Exclude regolith boulders from the
// landing apron, pressure tunnel, tracking antenna and solar foundations.
export function clearPlatform(g,x,z,r){
 const X=x+g.ox,Z=z+g.oz
 const u=X-480*Math.round(X/480),v=Z-96*Math.round(Z/96)
 return abs(u)<44+r&&(abs(v-6)<15+r||abs(v+23)<5+r)
}
