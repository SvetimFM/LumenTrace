import {lotSeed} from './architecture.js?v=71b3b94dfedf'
import {inside} from './mapdata.js?v=71b3b94dfedf'
import {rng} from './world.js?v=71b3b94dfedf'

const {PI,cos,sin,max,min,round,hypot,abs,atan2}=Math, TAU=2*PI
// Vegetation is generated on the district worker. It never takes space
// reserved for roads, buildings, terrain or the dynamic object editor.
export function createHabitat(A,box,g,s,view,limit,stats){
 if(g.field==='orbit')return null
 const {ox=0,oz=0,field}=g,desert=field==='canyon',lake=field==='alpine'
 const wild=lake||desert||!!g.wild,shore=!!g.water.length
 const start=A.length,end=min(start+2400,limit)
 const patches=[],nectar=[],flocks=[]
 const px=view.pixels,camX=view.x+ox,camZ=view.z+oz
 const footprint=(x,z,r=0)=>g.buildings.some(([,p,base])=>!base&&
   (inside(x,z,p)||r>0&&(inside(x-r,z,p)||inside(x+r,z,p)||inside(x,z+r,p)||inside(x,z-r,p))))
 const wet=(x,z)=>g.water.some(([,p])=>inside(x,z,p))
 function patch(x,z,planter=false,scale=1){
   const d=hypot(x-camX,z-camZ,view.altitude||0)
   if(d>126||px/d*scale<5)return
   const key=lotSeed(s.seed,round(10*x),round(10*z),45)
   patches.push({x:x-ox,z:z-oz,d,key,planter,scale})
 }
 if(field==='quay'){
   for(let i=round(camX/64)-2;i<=round(camX/64)+2;i++)for(let j=round(camZ/64)-2;j<=round(camZ/64)+2;j++){
     const curb=(i%3?7:11)*.56+1.21
     for(let dir of [-1,1])for(let n=0;n<3;n++)patch(i*64+dir*curb,j*64+11+n*20,true,1.31)
   }
 }else if(field==='estuary'){
   for(let i=round(camX/384)-1;i<=round(camX/384)+1;i++)for(let j=round(camZ/96)-2;j<=round(camZ/96)+2;j++){
     for(let dir of [-1,1])for(const offset of [14,26,38,50,62,74,84]){
       patch(i*384+dir*32.84,j*96+offset,true,offset===74?1.98:1.55)
     }
   }
 }
 if(wild){
   for(let i=round(camX/5)-9;i<=round(camX/5)+9;i++)for(let j=round(camZ/5)-9;j<=round(camZ/5)+9;j++){
     const r=rng(lotSeed(s.seed,i,j,56)),x=(i+.8*r())*5,z=(j+.8*r())*5
     if(hypot(x,z)<1.8||wet(x-ox,z-oz)||r()<(desert?.74:.23))continue
     patch(x,z,false,.45+.56*r())
   }
   // Wildflowers on the near side of the first lake inlet.
   if(lake)for(const [x,z] of [[-1.5,3.6],[2.7,3.2],[3.25,3.7],[3.7,4.2],[4.3,3.7]]){
     if(!wet(x-ox,z-oz))patch(x,z,false,1.63)
   }
 }else if(g.green.length){
   for(let i=round(camX/9)-8;i<=round(camX/9)+8;i++)for(let j=round(camZ/9)-8;j<=round(camZ/9)+8;j++){
     const r=rng(lotSeed(s.seed,i,j,91)),x=(i+r())*9,z=(j+r())*9
     if(!g.green.some(([kind,p])=>kind!=='sand'&&inside(x-ox,z-oz,p))||wet(x-ox,z-oz)||footprint(x-ox,z-oz))continue
     patch(x,z)
   }
 }
 patches.sort((a,b)=>a.d-b.d||a.key-b.key)
 for(const {x,z,d,key,planter,scale} of patches){
   if(A.length+42>end)break
   const density=px*scale/max(.5,d),r=rng(key),base=planter?.57:.009
   const detail=density>35,count=detail?11:5
   if(planter){
     box(A,x,.276,z,7,.47,.276,.56,0,.24,91)
     box(A,x,.531,z,7,.5,.051,.59,0,.21,93)
     box(A,x,.58,z,7,.449,.015,.531,0,.13)
   }
   function leaf(u,y,v,w,h,l,a,tone,tilt=0,type=83){
     box(A,x+scale*u,base+scale*y,z+scale*v,9,scale*w,scale*h,scale*l,a,tone,type)
     const q=A.at(-1);q[14]=sin(tilt);q[15]=cos(tilt)
   }
   const high=planter?.71+.39*r():.28+.35*r()
   // Offset leaf rosettes with an upright core and elongated outer blades.
   leaf(0,high*.47,0,.042,high*.49,.041,0,.11)
   for(let n=0;n<count;n++){
     const a=2.399963*n+key*.01,up=.29+.89*(1-n/count)+r()*.23
     const l=(planter?.28:.19)+.11*r(),out=l*cos(up)
     const rise=desert?.014:high*(.22+.68*(1-n/count))
     leaf(out*sin(a),rise+l*sin(up),out*cos(a),l*(desert?.15:.31),.014,l*1.09,a,.08+.78*r(),-up)
   }
   if(desert&&r()<.59)continue
   const hue=r()
   for(let b=0;b<(detail?3:1);b++){
     const a=2.4*b+1,u=.19*sin(a),v=.19*cos(a),h=high+.12+.21*r()
     leaf(u,h*.5,v,.009,h*.515,.009,0,.48)
     if(detail)for(let j=0;j<5;j++){
       const t=TAU*j/5+b
       leaf(u+.053*sin(t),h+.016,v+.053*cos(t),.038,.017,.055,t,hue,-.32,84)
     }
     leaf(u,h+.03,v,detail?.038:.088,.031,detail?.038:.088,0,detail?1:hue,0,84)
     if(!b&&density>16&&nectar.length<16)nectar.push([x+u*scale,base+(h+.07)*scale,z+v*scale,key])
   }
 }
 // Keep flight lanes at least several metres clear of roofs. Sheltered
 // canals have lower, narrower paths between the bridge spans.
 function lane(x,z,rx,rz,y,marine){
   const seed=lotSeed(s.seed,round(x),round(z),177)
   x-=ox;z-=oz
   if(!wild)for(const [h,p] of g.buildings){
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
 stats.plants=A.length-start
 return {nectar,flocks,wild,desert}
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
 if(day&&s.rain<.92)for(const {x,z,rx,rz,y,seed,marine} of habitat.flocks){
   const r=rng(seed),omega=(6.9+2.8*r())/max(rx,rz)
   const a0=TAU*r()+t*omega
   const n=round((3+5*r())*amount)
   for(let i=0;i<n;i++){
     if(budget<21)return
     const side=i%2?1:-1,j=(i+1)>>1,k=r(),span=(marine?.61:.414)*(.93+.14*r())
     const a=a0-j*.116+.015*sin(t*.84+k*7),R=rx+side*j*1.58,Q=rz+side*j*1.58
     const X=x+R*sin(a),Z=z+Q*cos(a),Y=y+1.6*sin(.64*t+k*.32)+side*j*.32
     const px=density(X,Y,Z,2*span)
     if(px<1.6)continue
     const rate=omega+.0126*cos(t*.84+k*7),vx=R*rate*cos(a),vz=-Q*rate*sin(a)
     const theta=atan2(vx,vz),bend=atan2(vx*vx+vz*vz,9.81*min(R,Q))
     const beat=(marine?3.47:5.37)*TAU*t+k*12
     const glide=max(0,min(1,1.47*sin(t*1.41+k*3)+.39))
     const color=marine?.93:.09
     begin(X,Z,theta+PI/2,vx,vz)
     oval(0,Y,0,.33*span,.111*span,.112*span,color,.01)
     if(px>9){
       oval(-.28*span,Y+.074*span,0,.118*span,.112*span,.106*span,color)
       oval(.317*span,Y+.055*span,0,.19*span,.027*span,.117*span,color*.64)
       if(px>24)oval(-.412*span,Y+.068*span,0,.112*span,.019*span,.035*span,.38)
     }
     for(const j of [-1,1]){
       const angle=.19+glide*.54*sin(beat)+bend*j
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
 if(s.rain>.64||habitat.desert&&!day)return
 // Pollinators hover above individual blooms between visits. Fireflies
 // take their place after sunset in temperate clearings.
 let drawn=0
 for(const [x,y,z,key] of habitat.nectar){
   if(budget<10||drawn>=round(6*amount))break
   const r=rng(key),phase=r()*TAU,k=r()
   const a=phase+t*1.45,b=max(0,sin(.91*t+phase))**2
   const X=x+b*.47*cos(a),Y=y+.012+b*(.38+.14*sin(t*5+k)),Z=z+b*.39*sin(a)
   if(density(X,Y,Z,.061)<1.8)continue
   const db=1.82*max(0,sin(.91*t+phase))*cos(.91*t+phase)
   const vx=.47*(db*cos(a)-b*1.45*sin(a)),vz=.39*(db*sin(a)+b*1.45*cos(a))
   begin(X,Z,-a+PI/2,vx,vz)
   oval(0,Y,0,.014,.004,.004,.03,0,85)
   oval(.006,Y,0,.006,.0043,.0043,day?.7:.5+.49*sin(t*4+phase),0,85)
   const angle=.82+.61*sin(t*TAU*9.3+k*8)*b
   for(let j of [-1,1]){
     const h=.015*sin(angle),v=j*.015*cos(angle)
     oval(-.004,Y+h,v,.012,.0014,.017,day?.88:.098,-j*angle,85)
     oval(.008,Y+h*.79,v*.86,.009,.001,.014,.33,-j*angle,85)
     oval(-.006,Y+h*1.69,v*1.69,.008,.0016,.006,.04,-j*angle,85)
   }
   finish();drawn++
 }
}
