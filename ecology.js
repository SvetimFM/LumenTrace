import {onWalk,shoreline,plantBeds} from './seasons.js?v=f8db8ccbd5dd'
import {lotSeed} from './architecture.js?v=f8db8ccbd5dd'
import {inside} from './mapdata.js?v=f8db8ccbd5dd'
import {rng} from './world.js?v=f8db8ccbd5dd'
import {urbanHabitat,pairBlooms} from './habitat.js?v=f8db8ccbd5dd'
import {phenology} from './canopy.js?v=f8db8ccbd5dd'
import {heightAt} from './ground.js?v=f8db8ccbd5dd'
import {coverAt,settlement} from './land-cover.js?v=f8db8ccbd5dd'

const {PI,cos,sin,max,min,round,hypot,abs,atan2}=Math, TAU=2*PI
// Vegetation is generated on the district worker. It never takes space
// reserved for roads, buildings, terrain or the dynamic object editor.
export function createHabitat(A,box,g,s,view,limit,stats){
 if(g.field==='orbit'||g.gates||g.biome==='sea'||g.ground?.code===4)return null
 const {ox=0,oz=0,field}=g,desert=field==='canyon'||g.biome==='arid',lake=field==='alpine'
 const wild=g.ground?settlement(g,view.x,view.z)<=.2:lake||desert||!!g.wild||!!g.synthetic
 const shore=!!g.water.length
 const start=A.length,end=min(start+2400,limit)
 const patches=[],nectar=[],flocks=[]
 const {leaf:leafAmount,bloom,fall}=phenology(s.date,g.lat)
 shoreline(A,box,s,end,leafAmount,flocks)
 const dormant=!(desert||leafAmount>.05||bloom>.15)
 const warm=desert?1:max(bloom,leafAmount*(1-fall))
 const barren=wild&&!field&&(abs(g.lat)>68||g.relief?.base>g.relief?.snow)
 const gardens=plantBeds(A,box,g,s,view,end-370,!barren&&!dormant&&warm>.04)
 const px=view.pixels,camX=view.x+ox,camZ=view.z+oz
 const footprint=(x,z,r=0)=>g.buildings.some(([,p,base])=>!base&&
   (inside(x,z,p)||r>0&&(inside(x-r,z,p)||inside(x+r,z,p)||inside(x,z+r,p)||inside(x,z-r,p))))
 const wet=(x,z)=>g.water.some(([,p])=>inside(x,z,p))
 function patch(x,z,planter=false,scale=1,angle=0,bank=false){
   const d=hypot(x-camX,z-camZ,view.altitude||0)
   if(barren||d>126||px/d*scale<5)return
   if(g.ground&&!planter){
     const soil=coverAt(g,x-ox,z-oz,.35)
     if(soil==='water'||soil==='building'||soil==='road'||soil==='sand'||soil==='farmland')return
     if(!soil&&settlement(g,x-ox,z-oz)>.2)return
   }
   if(s.key==='seattle'&&s.continuum&&onWalk(x,z,2.1))return
   if(gardens.some(({anchor:p})=>(x-p[0])**2+(z-p[2])**2<1.8))return
   const key=lotSeed(s.seed,round(10*x),round(10*z),45)
   patches.push({x:x-ox,z:z-oz,d,key,planter,scale,angle,bank})
 }
 if(g.ground?g.settlements:!wild)urbanHabitat(A,g,s,view,patch,flocks)
 // Low riparian plants grow in interrupted bands of shallow soil, including
 // the water's edge after a seasonal change. Test a fixed grid of root
 // locations against the current shoreline instead of following the camera.
 if((lake||desert)&&shore&&!barren&&!view.altitude){
   const step=1.28,cx=round(camX/step),cz=round(camZ/step)
   for(let i=cx-20;i<=cx+20;i++)for(let j=cz-20;j<=cz+20;j++){
     const r=rng(lotSeed(s.seed,i,j,476)),x=step*(i+r()),z=step*(j+r())
     const u=x-ox,v=z-oz
     if(r()<.3+.22*sin(x*1.21+z*.78)||wet(u,v))continue
     if(!(wet(u+1.41,v)||wet(u-1.41,v)||wet(u,v+1.41)||wet(u,v-1.41)))continue
     patch(x,z,false,.84+.53*r(),0,true)
   }
 }
 if(wild||g.ground){
   for(let i=round(camX/5)-9;i<=round(camX/5)+9;i++)for(let j=round(camZ/5)-9;j<=round(camZ/5)+9;j++){
     const r=rng(lotSeed(s.seed,i,j,56)),x=(i+.8*r())*5,z=(j+.8*r())*5
     if(hypot(x,z)<1.8||!g.ground&&wet(x-ox,z-oz)||r()<(desert?.74:.23))continue
     patch(x,z,false,.52+.51*r())
   }
 }else if(g.green.length){
   for(let i=round(camX/9)-8;i<=round(camX/9)+8;i++)for(let j=round(camZ/9)-8;j<=round(camZ/9)+8;j++){
     const r=rng(lotSeed(s.seed,i,j,91)),x=(i+r())*9,z=(j+r())*9
     if(!g.green.some(([kind,p])=>kind!=='sand'&&inside(x-ox,z-oz,p))||wet(x-ox,z-oz)||footprint(x-ox,z-oz))continue
     patch(x,z)
   }
 }
 patches.sort((a,b)=>a.d-b.d||a.key-b.key)
 const vigor=g.hydro?.moisture??1
 let reeds=0
 for(const p of patches){
   const {x,z,d,key,planter,scale,angle,bank}=p
   if(A.length+9>end)break
   const density=px*scale/max(.5,d),r=rng(key),lift=heightAt(g.ground,x,z),base=lift+(planter?.59:.003)
   const near=density>57,medium=density>24,parts=[],sites=[]
   if(planter){
     box(parts,x,lift+.276,z,7,.47,.276,.56,angle,.24)
     box(parts,x,lift+.559,z,7,.486,.028,.576,angle,.21,95)
     box(parts,x,lift+.58,z,7,.449,.015,.531,angle,.13)
     if(near)for(let i=0;i<6;i++)
       box(parts,x,lift+.081+.078*i,z,7,.48,.036,.57,angle,.21,key%3?93:91)
   }
   function leaf(u,y,v,w,h,l,a,tone,tilt=0,type=83){
     box(parts,x+scale*u,base+scale*y,z+scale*v,9,scale*w,scale*h,scale*l,a,tone,type)
     const q=parts.at(-1);q[14]=sin(tilt);q[15]=cos(tilt)
   }
   // The distal third of a blade bends down under its own weight. Tapered
   // overlapping sections preserve the outline and cast separate shadows.
   function blade(u,v,y,a,up,len,width,bend,tone,n){
     const dx=sin(a),dz=cos(a),step=len/n
     for(let i=0;i<n;i++){
       const f=(i+.5)/n,tilt=up-bend*f*f,out=cos(tilt)*step,rise=sin(tilt)*step
       leaf(u+dx*out*.5,y+rise*.5,v+dz*out*.5,width*(1-.68*f*f),min(.004,width*.31),step*.59,a,tone,-tilt)
       u+=dx*out;v+=dz*out;y+=rise
     }
   }
   const water=bank||g.hydro&&vigor<.7&&(wet(x+3,z)||wet(x-3,z)||wet(x,z+3)||wet(x,z-3))?1:vigor
   const growth=(.65+.35*min(1,water*1.6))*(.57+.43*max(leafAmount,warm))
   const dry=desert&&!bank,yucca=dry&&scale>.9
   const high=growth*(bank?.46+.54*r():planter?.39+.25*r():yucca?.82+.42*r():.23+.27*r())
   const phase=TAU*r(),hue=r()
   const n=near?(bank?20:yucca?35:15):medium?9:5
   for(let i=0;i<n;i++){
     // Phyllotaxis and curvature use a common stream at every detail level.
     const a=phase+2.399963*i,t=r(),reach=(bank?.104:planter?.22:.072)*r()
     const u=sin(a)*reach,v=cos(a)*reach
     const up=(bank?1.01:dry?.31:.63)+(bank?.52:dry?1.17:.86)*t
     const length=high*(.68+.48*r())*(bank?1:dry?1.24:.72)
     const width=(bank?.012:dry?.024:.031)*(.52+.63*r())
     const curve=(bank?1.45:dry?.34:1.43)*(1.13-.8*t)
     blade(u,v,0,a,up,length,width,curve,.11+.55*r()*growth,near?3:medium?2:1)
   }
   if(planter&&medium){
     // Smaller plants fill the edge of the container. Keep the roots on
     // its actual soil rectangle regardless of the planting's scale.
     const fill=rng(lotSeed(key,0,1,175))
     for(let i=0;i<9;i++){
       const t=i*TAU/9,a=angle+t
       const u=.34*sin(t)/scale,v=.40*cos(t)/scale
       const X=cos(angle)*u+sin(angle)*v,Z=cos(angle)*v-sin(angle)*u
       const spread=(.18+.067*fill())/scale
       leaf(X,.119/scale,Z,spread,.78*spread,spread,a,fill(),.12,121)
       parts.at(-1)[11]=round(29+67*leafAmount)+.15+.52*fall
       if(near)for(const side of [-1,1])
         blade(X,Z,0,a+side*.56,.85,.41/scale,.047,1.76,.18+.41*fill(),3)
     }
   }
   if(bank){
     // Reed spikes rise clear of their sheaths. Narrow woody seed heads
     // use tapered brown cylinders, below the trunk collision threshold.
     for(let i=0;i<(near?5:2);i++){
       const seed=rng(lotSeed(key,i,1,773)),a=seed()*TAU
       const dx=sin(a),dz=cos(a),h=high*(.91+.59*seed()),lean=.03+.24*seed()
       const u=.12*dx,v=.12*dz,out=h*sin(lean),height=h*cos(lean)
       leaf(u+.5*dx*out,height*.5,v+.5*dz*out,.005,h*.507,.005,a,.17+.44*seed(),lean)
       if(seed()<.68){
         leaf(u+dx*out,height,v+dz*out,.013,.061+.047*seed(),.013,a,.5,lean,127)
         parts.at(-1)[11]=.69
       }
     }
   }else if(yucca){
     // A few rosettes carry last season's panicle and dry seed capsules.
     if(hue<.59&&medium){
       const h=high*1.73
       leaf(0,h*.5,0,.015,h*.503,.015,phase,.55,0,126)
       parts.at(-1)[11]=.28
       for(let i=0;i<9;i++){
         const a=phase+i*2.4,y=h*(.68+.037*i),l=high*(.116-.006*i)
         leaf(.8*l*sin(a),y+.62*l,.8*l*cos(a),.011,.01,l*1.13,a,.31,-.66)
       }
     }
   }else if(!dormant&&warm>.04){
     // Flower sites, orientation and colour are independent of how many
     // blade sections fit. The insect visits the raised centre of the disc.
     const flower=rng(lotSeed(key,0,1,576))
     const count=dry&&flower()<.55||warm<.95&&flower()>warm?0:1+Math.floor(flower()*3)
     for(let i=0;i<count;i++){
       const a=phase+2.4*i,u=.143*sin(a),v=.143*cos(a)
       const h=high*(1+.47*flower()),radius=(planter?.054:.043)*(.72+.49*flower())
       const k=flower()*TAU,petals=5+Math.floor(5*flower())
       const rise=.23+.18*flower(),lean=.34*flower()
       leaf(u,h*.5,v,.0045,h*.512,.0045,a,.41)
       if(medium)for(let j=0;j<(near?4:2);j++)
         blade(u,v,h*(.14+.18*j),a+j*2.4,.58,h*.22,.018,.47,.33,near?2:1)
       if(medium)for(let j=0;j<petals;j++){
         const t=k+TAU*j/petals,tilt=rise+lean*sin(t-a),span=.56*radius
         leaf(u+sin(t)*span*cos(tilt),h+span*sin(tilt),v+cos(t)*span*cos(tilt),
           radius*(1.85/petals),.0038,span,t,.03+.88*hue,-tilt,84)
       }
       const disc=radius*(medium?.31:1)
       leaf(u,h+radius*.16,v,disc,radius*.21,disc,a,medium?.96:hue,0,84)
       if(density>16)sites.push([x+u*scale,base+(h+.37*radius)*scale,z+v*scale,key+i*431])
     }
   }
   // A plant is indivisible. Leave room for at least one flowering patch
   // if the bank faces a densely rooted foreground on a small budget.
   if(A.length+parts.length+((bank||yucca)&&!nectar.length?104:0)>end)continue
   A.push(...parts)
   if(bank)reeds++
   for(const site of sites)if(nectar.length<54)nectar.push(site)
 }
 stats.reeds=reeds
 // Keep flight lanes at least several metres clear of roofs. Sheltered
 // canals have lower, narrower paths between the bridge spans.
 function lane(x,z,rx,rz,y,marine){
   const seed=lotSeed(s.seed,round(x),round(z),177)
   x-=ox;z-=oz
   if(!wild||g.ground)for(const [h,p] of g.buildings){
     let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity
     for(let i=0;i<p.length;i+=2){minX=min(minX,p[i]);maxX=max(maxX,p[i]);minZ=min(minZ,p[i+1]);maxZ=max(maxZ,p[i+1])}
     if(minX<=x+rx+8&&maxX>=x-rx-8&&minZ<=z+rz+8&&maxZ>=z-rz-8)y=max(y,h+24)
   }
   flocks.push({x,z,rx,rz,y,marine,seed})
 }
 if(field==='estuary'){
   const x=384*round(camX/384)
   for(let j=round(camZ/96)-1;j<=round(camZ/96);j++)lane(x,96*j+48,17,25,9,true)
 }else if(lake||desert){
   const u=128*round(camX/128),v=128*round(camZ/128)
   lane(u,v+49,39,27,desert?22:12,lake)
   lane(u-42,v-46,22,26,29,false)
 }else lane(ox,oz+43,32,27,wild?30:26,shore)
 // Birds fly a fixed orbit. Clear the highest mesh vertex beneath the
 // entire formation so birds never track the ground up and down midflight.
 if(g.ground?.y)for(const f of flocks){
   const reach=max(f.rx,f.rz)+8,{step}=g.ground
   let highest=-Infinity
   for(let i=Math.floor((f.x-reach)/step);i<=Math.ceil((f.x+reach)/step);i++)
     for(let j=Math.floor((f.z-reach)/step);j<=Math.ceil((f.z+reach)/step);j++)
       highest=max(highest,heightAt(g.ground,i*step,j*step))
   f.y+=highest
 }
 stats.plants=A.length-start
 return {nectar,links:pairBlooms(nectar),flocks,wild,desert,warm,patches:gardens}
}

// Local +Z is along the span and local -X points down the flight path.
// Positions and velocities use the same analytic trajectory for shutter
// integration, motion vectors, replay, and changes to the viewfinder FPS.
export function wildlife(s,habitat,scale,budget,begin,part,finish){
 if(!habitat||budget<22)return
 const amount=s.wildlife??(habitat.wild||s.traffic||s.people?1:0)
 if(amount<=0||s.weather>.92)return
 const t=s.time,[cx,cy,cz]=s.target
 const density=(x,y,z,size)=>scale*size/max(.025,hypot(x-cx,y-cy,z-cz))
 const day=s.alt>-.05
 function oval(u,y,v,w,h,l,tone,tilt=0,kind=86){
   part(u,y,v,w,h,l,9,kind,tilt,tone);budget--
 }
 if(day&&s.rain<.92)for(const {x,z,rx,rz,y,seed,marine,corridor,gulls,c=1,d=0} of habitat.flocks){
   const r=rng(seed),omega=(corridor?4.5+1.6*r():6.9+2.8*r())/max(rx,rz)
   const a0=TAU*r()+t*omega
   const n=round((corridor?3+3*r():3+5*r())*amount)
   for(let i=0;i<n;i++){
     if(budget<21)return
     const side=i%2?1:-1,j=(i+1)>>1,k=r(),span=(marine?.61:corridor?.318:.414)*(.93+.14*r())
     const a=a0-(corridor?i*.475:j*.116)+.015*sin(t*.84+k*7)
     const R=rx+(corridor?0:side*j*1.58),Q=rz+(corridor?0:side*j*1.58)
     const u=R*sin(a),v=Q*cos(a)
     const wind=min(2.5,s.wind||0)
     const X=x+c*u+d*v,Z=z+c*v-d*u,baseY=y+1.6*sin(.64*t+k*.32)+side*j*.32+.17*wind*sin(a*2)
     // Flush along the waterfront on a close approach. The avoidance
     // field is reversible even if the shutter is scrubbed backwards.
     const climb=gulls?4.8*max(0,1-((X-cx)**2+(Z-cz)**2)/81)**2:0
     const Y=baseY+climb,px=density(X,Y,Z,2*span)
     if(px<1.6)continue
     const rate=omega+.0126*cos(t*.84+k*7),du=R*rate*cos(a),dv=-Q*rate*sin(a)
     const vx=c*du+d*dv,vz=c*dv-d*du
     // Centripetal acceleration on an ellipse, not a constant circle bank.
     const theta=atan2(vx,vz),bend=atan2(R*Q*rate*rate,9.81*hypot(R*cos(a),Q*sin(a)))
     const beat=(corridor?6.4:marine?3.47:5.37)*TAU*t+k*12
     const glide=max(0,min(1,1.47*sin(t*1.41+k*3)+.39+.21*wind))
     const color=marine?.93:.09
     begin(X,Z,theta+PI/2,vx,vz)
     oval(0,Y,0,.33*span,.111*span,.112*span,color,.01)
     if(px>9){
       oval(-.28*span,Y+.074*span,0,.118*span,.112*span,.106*span,color)
       oval(.317*span,Y+.055*span,0,.19*span,.027*span,.117*span,color*.64)
       if(px>24)oval(-.412*span,Y+.068*span,0,.112*span,.019*span,.035*span,.38)
     }
     for(const j of [-1,1]){
       const angle=.19+glide*.54*sin(beat)-bend*j
       const outer=angle-.31+glide*.29*sin(beat-.8)
       const wing=.52*span
       const h=wing*sin(angle),v=j*wing*cos(angle)
       oval(-.029*span,Y+h*.5,v*.5,.184*span,.056*span,.307*span,color*.87,-j*angle)
       const H=Y+h+.24*span*sin(outer),V=v+j*.24*span*cos(outer)
       oval(.092*span,H,V,.117*span,.031*span,.29*span,color*.39,-j*outer)
       if(px>16){
         for(let f=0;f<3;f++)oval((.069+.06*f)*span,H+.104*span*sin(outer),V+j*.104*span*cos(outer),.044*span,.017*span,(.177-.023*f)*span,.016,-j*outer)
       }
     }
     finish()
   }
 }
 if(s.rain>.64||habitat.desert&&!day||habitat.warm<.09)return
 // Visit nearby flower heads in both directions, resting on the disc
 // between transfers. A quintic eases acceleration to zero at landing.
 let drawn=0
 const nectar=habitat.nectar
 const candidates=nectar.map(([x,y,z],i)=>({i,d:(x-cx)**2+(y-cy)**2+(z-cz)**2}))
   .sort((a,b)=>a.d-b.d)
 for(const {i} of candidates){
   if(budget<22||drawn>=round(7*amount*min(1,habitat.warm*2)))break
   const [x,y,z,key]=nectar[i],dest=nectar[habitat.links?.[i]]||nectar[i]
   const r=rng(key),phase=r()*TAU,k=r()
   const bee=day&&k<.47
   const [X,Y,Z,vx,vz,spread]=insectPose(nectar[i],dest,t,phase,day,min(2.5,s.wind||0))
   const px=density(X,Y,Z,bee?.034:.061)
   if(px<1.55)continue
   const yaw=hypot(vx,vz)>.035?atan2(vx,vz)+PI/2:phase
   begin(X,Z,yaw,vx,vz)
   const pulse=max(0,sin(t*3.74+phase))**4
   const warm=day?.8:.015+.985*pulse
   oval(0,Y,0,bee?.009:.014,.004,.004,.03,0,85)
   oval(.006,Y,0,.006,.0043,.0043,warm,0,85)
   if(px>12&&day){
     oval(-.009,Y+.001,0,.0039,.0036,.0039,.025,0,85)
     if(bee)for(const u of [.004,.008])oval(u,Y,0,.0011,.0046,.0046,.028,0,85)
     for(const j of [-1,1]){
       oval(-.0105,Y+.002,j*.0024,.00175,.0018,.0015,.015,0,85)
       oval(-.014,Y+.0037,j*.0028,.0045,.00035,.00045,.03,0,85)
       oval(-.003,Y-.003,j*.005,.00052,.00054,.005,.04,j*.52,85)
       oval(.003,Y-.003,j*.005,.00052,.00054,.005,.04,j*.52,85)
     }
   }
   const angle=1.16+spread*(.74*sin(t*TAU*(bee?158:9.3)+k*8)-.47)
   const size=bee?.009:.015
   for(let j of [-1,1]){
     const h=size*sin(angle),v=j*size*cos(angle)
     if(bee){
       oval(-.002,Y+h,v,.0031,.0004,.009,.73,-j*angle,85)
       oval(.002,Y+h*.84,v*.84,.0028,.0004,.007,.51,-j*angle,85)
     }else{
       // Firefly light is confined to the abdomen. Its wings stay dark.
       const type=85
       oval(-.004,Y+h,v,.012,.0014,.017,day?.88:.0,-j*angle,type)
       oval(.008,Y+h*.79,v*.86,.009,.001,.014,day?.33:0,-j*angle,type)
       oval(-.006,Y+h*1.69,v*1.69,.008,.0016,.006,day?.04:0,-j*angle,type)
     }
   }
   finish();drawn++
 }
}
export function insectPose(from,to,t,phase,day,wind=0){
 const [x,y,z]=from,[X,Y,Z]=to,dx=X-x,dz=Z-z
 const length=hypot(dx,Y-y,dz)
 const flight=.89+.66*length,leg=flight+1.72
 const time=t+phase,idx=Math.floor(time/leg),elapsed=time-idx*leg
 const sign=day&&idx%2?-1:1
 const u=day?max(0,min(1,(elapsed-.86)/flight)):.5+.5*sin(time)
 const q=u*u*u*(10+u*(-15+u*6)),f=sign>0?q:1-q
 const dq=30*u*u*(1-u)**2*(day?1/flight:.5*cos(time))
 const b=day?16*u*u*(1-u)**2:1
 const db=day?32*u*(1-u)*(1-2*u)/flight:0
 const a=t*2.16+phase,amp=(length<.001?.32:.091)+wind*.068
 return [x+dx*f+b*amp*cos(a),y+(Y-y)*f+.009+b*(.32+.17*length+.09*sin(a*1.6)),
   z+dz*f+b*amp*sin(a),dx*dq*sign+amp*(db*cos(a)-b*2.16*sin(a)),
   dz*dq*sign+amp*(db*sin(a)+b*2.16*cos(a)),b]
}
