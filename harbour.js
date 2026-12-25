// Lots are addressed by block and parcel. Lay the same plans out on uneven
// streets, keeping walkways, cross-street endpoints and bank edges in metres.
import {estuary,quayBlock,lotSeed} from './architecture.js?v=e4181a4310c5'
const {abs,round,floor,min,max,hypot,PI,sin,cos,atan2}=Math

// Keep the surveyed axis through the origin. All other street positions
// depend only on their signed index, even after a floating-origin shift.
function axis(seed,pitch,spread,channel,origin){
 const cache=new Map()
 return i=>{
   if(!cache.has(i))cache.set(i,i*pitch-origin+(i?lotSeed(seed,i,0,channel)%(2*spread+1)-spread:0))
   return cache.get(i)
 }
}
function bank(g,i,j,x,z,yaw,length){
 g.wharves.push({x,z,yaw,length,key:lotSeed(g.seed,i,j,yaw>=0?551:552)})
}
function fit(p,x,z,X,Z,sx,sz){
 for(let k=0;k<p.length;k+=2){
   p[k]=X+(p[k]-x)*sx
   p[k+1]=Z+(p[k+1]-z)*sz
 }
}

export function tidalCity(g){
 const {ox,oz,seed}=g,step=96
 estuary(g)
 const X=axis(seed,step,9,541,ox),Z=axis(seed,step,12,542,oz)
 const river=i=>i%4===0
 const width=i=>i===0?32:24+lotSeed(seed,i,0,543)%12
 // The bridge ends two metres before the centre of each bank road.
 const join=i=>river(i)?width(i)+4:0
 const open=(i,j)=>j%2===0||lotSeed(seed,i,j,549)%3===0
 g.wharves=[]
 for(const [,p] of g.water){
   const i=round((p[0]+ox)/step),left=X(i)-width(i),right=X(i)+width(i)
   p[0]=p[6]=left;p[2]=p[4]=right
   for(let j=round(oz/step)-5;j<=round(oz/step)+5;j++){
     const length=Z(j+1)-Z(j),mid=Z(j)+.5*length
     bank(g,i,j,left,mid,0,length)
     bank(g,i,j,right,mid,-PI,length)
   }
 }
 g.roads=g.roads.filter(([,p,,bridge])=>{
   const i=round((p[0]+ox)/step),j=round((p[1]+oz)/step)
   if(p[0]===p[2]){
     p[0]=p[2]=X(i)+(river(i)?Math.sign(p[0]+ox-step*i)*(width(i)+6):0)
     return true
   }
   if(bridge&&!open(i,j))return false
   p[1]=p[3]=Z(j)
   // At a T junction the lane must end on the bank road centre line.
   const edge=k=>join(k)+(river(k)&&!open(k,j)?2:0)
   p[0]=X(i)+(bridge?-join(i):edge(i))
   p[2]=bridge?X(i)+join(i):X(i+1)-edge(i+1)
   return true
 })
 // Preserve the full 9 m frontage setback even on the narrowest blocks.
 // Scale the entire stack around a common centre to retain its overhangs.
 function lot(p){
   const i=floor((p[0]+ox)/step),j=floor((p[1]+oz)/step)
   const a=X(i)+join(i),b=X(i+1)-join(i+1),low=Z(j),high=Z(j+1)
   const source=step-(river(i)||river(i+1)?36:0)
   fit(p,step*i+(river(i)?36:0)+.5*source-ox,step*j+48-oz,
       (a+b)/2,(low+high)/2,(b-a-18)/(source-18),(high-low-18)/(step-18))
 }
 for(const [,p] of g.buildings)lot(p)
 for(const [,p] of g.green)lot(p)
}

export function glassQuay(g){
 const {ox,oz,seed}=g,step=64,I=round(ox/step),J=round(oz/step)
 const X=axis(seed,step,7,544,ox),Z=axis(seed,step,8,545,oz)
 // In each six-block band one row opens onto a shipping basin. Local
 // streets end on the promenade. Only avenues continue over the water.
 const basin=j=>{
   const band=floor(j/6)
   return j===6*band+(band===0?1:1+lotSeed(seed,0,band,546)%4)
 }
 g.wharves=[]
 for(let j=J-8;j<=J+9;j++){
   const a=Z(j),b=Z(j+1),left=X(I-8),right=X(I+9)
   g.roads.push([basin(j)||basin(j-1)?7:j%3?6:10,[left,a,right,a]])
   if(j===J+9||!basin(j))continue
   g.water.push(['river',[left,a+7,right,a+7,right,b-7,left,b-7]])
   for(let i=I-8;i<=I+8;i++){
     const l=X(i+1)-X(i),x=X(i)+.5*l
     bank(g,i,j,x,a+7,-PI/2,l)
     bank(g,i,j,x,b-7,PI/2,l)
   }
 }
 for(let i=I-8;i<=I+9;i++){
   const x=X(i),w=i%3?7:11
   let start=Z(J-8)
   for(let j=J-8;j<=J+8;j++){
     const z=Z(j),end=Z(j+1)
     if(basin(j)){
       const cross=i%3===0&&i>I-8&&i<I+9
       if(z>start||cross)g.roads.push([w,[x,start,x,z+(cross?5:0)]])
       if(cross){
         const kit=[2,end-z>=66?4:3,7][lotSeed(seed,i,j,547)%3]
         g.roads.push([w,[x,z+5,x,end-5],0,kit])
       }
       start=end-(cross?5:0)
     }else if(i<=I+8){
       const m=g.buildings.length,n=g.green.length
       quayBlock(g,i,j)
       const place=p=>fit(p,step*i+32-ox,step*j+32-oz,(x+X(i+1))/2,(z+end)/2,
         (X(i+1)-x-16)/(step-16),(end-z-16)/(step-16))
       for(let k=m;k<g.buildings.length;k++)place(g.buildings[k][1])
       if(g.green.length>n)place(g.green[n][1])
     }
   }
   if(Z(J+9)>start)g.roads.push([w,[x,start,x,Z(J+9)]])
 }
}

// Each frontage has a right-handed frame with +U looking out over the
// channel and V running parallel to it. All fittings are ray intersections,
// so water reflections, shadows and collision use the same placement.
export function quayside(A,box,g,view,limit){
 const start=A.length,cap=min(start+1200,limit)
 const banks=g.wharves.map(b=>{
   const dx=view.x-b.x,dz=view.z-b.z,s=sin(b.yaw),c=cos(b.yaw)
   const d=hypot(dx*c-dz*s,max(0,abs(dx*s+dz*c)-b.length*.5),view.altitude||0)
   return {...b,d,s,c}
 }).filter(b=>b.d<265).sort((a,b)=>a.d-b.d||a.key-b.key)
 for(const {x,z,yaw,length,key,d,s,c} of banks){
   if(A.length+5>cap)break
   // Leave the full width of both approaches open. A berth fits a 12 m
   // launch, its lines, and the two end bollards even in a narrow basin.
   const L=length*.5-7.3,berth=key%4!==0&&L>11
   const fine=d<91&&view.pixels/(1+d)>5&&cap-A.length>266
   const pier=berth?(L-11)*(1-(key>>>8)%3):0
   const timber=97,steel=91,brass=90,ivory=99
   function part(u,y,v,w,h,l,m=0,angle=0,type=7,k=.48){
     box(A,x+u*c+v*s,y,z-u*s+v*c,type,w,h,l,yaw+angle,k,m)
   }
   function spar(u,y,v,U,Y,V,r,m=steel){
     const a=atan2(U-u,V-v),l=hypot(U-u,V-v),len=hypot(l,Y-y)
     part((u+U)/2,(y+Y)/2,(v+V)/2,r,r,len*.5+r*.25,m,a)
     const q=A.at(-1)
     q[14]=(y-Y)/len;q[15]=l/len
   }
   // Concrete cap, timber fender and a lower strip of steel rubbing plate.
   part(-.09,.076,0,.16,.076,L,steel)
   part(.095,.083,0,.05,.068,L,timber)
   if(d>175||cap-A.length<44)continue
   part(.148,.067,0,.008,.017,L,0)
   const n=max(2,round(2*L/3.2))
   for(let i=0;i<=n;i++){
     if(!fine&&i%2&&i<n)continue
     const v=L*(2*i/n-1)
     if(berth&&abs(v-pier)<9.3)continue
     part(-.04,.566,v,.047,.434,.047,0)
     if(fine)part(-.04,1.02,v,.064,.074,.064,brass)
   }
   function rail(a,b){
     if(b-a<.25)return
     part(-.04,1.018,(a+b)/2,.06,.042,(b-a)/2,timber)
     if(fine)for(let j=1;j<=4;j++)part(-.04,.14+j*.165,(a+b)/2,.012,.012,(b-a)/2,steel)
   }
   if(berth){rail(-L,pier-9);rail(pier+9,L)}
   else rail(-L,L)
   for(const side of [-1,1]){
     const v=side*(L-1)
     part(-.12,1.47,v,.07,1.38,.07,0)
     part(-.12,2.91,v,.116,.186,.116,0,0,8,.32)
     part(-.12,3.126,v,.171,.034,.171,0)
   }
   if(!berth||cap-A.length<(fine?220:43))continue
   // A floating landing and tied-up harbour launch. Share a table of
   // longitudinal stations between the deck, strakes and guardrails.
   part(.94,.126,pier,.93,.107,9,timber)
   part(1.895,.142,pier,.041,.08,9,0)
   if(fine){
     part(1.936,.14,pier,.013,.023,9,steel)
     part(.268,.24,pier,.032,.015,9,steel)
     for(let j=-4;j<=4;j++)part(.95,.237,pier+2*j,.83,.007,.009,0)
   }
   for(const side of [-1,1]){
     const v=pier+side*8.88
     part(-.04,.57,pier+9*side,.08,.48,.08,0)
     part(1.65,.45,v,.145,.45,.145,timber)
     part(1.65,.937,v,.154,.047,.154,ivory)
     part(1.65,.442,pier+side*7,.124,.214,.108,0)
     part(1.65,.664,pier+side*7,.223,.044,.132,steel)
   }
   const paint=[98,100,0][(key>>>4)%3],hull=3.94
   const stations=[[-5.9,1.05],[-5.55,1.43],[-4.91,1.65],[1.03,1.65],[3.32,1.37],[4.9,.77],[5.92,.035]]
   // Close each tapered wedge with a triangular deck panel. The lower
   // planks enclose the sides. Water is already at the common datum.
   function panel(u,v,r,w,V){
     A.push([x+u*c+v*s,.791,z-u*s+v*c,2,x+r*c+v*s,z-r*s+v*c,
       x+w*c+V*s,0,z-w*s+V*c,.76,timber,0,0,0,0,0])
     A.at(-1).instance=key
   }
   for(let j=1;j<stations.length;j++){
     const [v,r]=stations[j-1],[V,R]=stations[j],w=min(r,R)
     part(hull,.348,pier+(v+V)/2,w,.39,(V-v)/2,paint)
     if(!fine)continue
     part(hull,.76,pier+(v+V)/2,w,.032,(V-v)/2,timber)
     for(const sign of [-1,1]){
       const a=hull+sign*r,b=hull+sign*R
       if(r>R)panel(hull+sign*R,pier+v,a,b,pier+V)
       if(R>r)panel(hull+sign*r,pier+V,b,a,pier+v)
       // Solid side planking and raised rubbing strakes along the bow.
       part((a+b)/2,.362,pier+(v+V)/2,.076,.418,hypot(V-v,b-a)*.5,paint,atan2(b-a,V-v))
       spar(a,.776,pier+v,b,.776,pier+V,.059,ivory)
       spar(a,.181,pier+v,b,.181,pier+V,.041,0)
       spar(a,1.27,pier+v,b,1.27,pier+V,.025,steel)
       spar(a,.81,pier+v,a,1.26,pier+v,.026,steel)
     }
   }
   part(hull,.738,pier-5.927,1.083,.055,.045,ivory)
   part(hull,.174,pier-5.929,1.082,.042,.043,0)
   const short=key%5<2
   const len=short?1.04:1.75
   part(hull,1.047,pier,1.23,.31,len+.18,ivory)
   if(fine){
     // Four panes. Reflections and the warm cabin lamp use the same
     // dielectric material and light transport as a street-level shop.
     for(const sign of [-1,1]){
       part(hull+sign*1.108,1.757,pier,.013,.409,len,96)
       part(hull,1.757,pier+len*sign,1.108,.409,.013,96)
     }
     part(hull,2.118,pier,.26,.036,.12,2,0,13)
     part(hull,1.518,pier+len-.24,.83,.17,.18,timber)
     part(hull,2.174,pier,1.32,.034,len+.25,0)
   }else part(hull,1.757,pier,1.12,.409,len,92)
   part(hull,2.226,pier,1.31,.081,len+.24,ivory)
   part(hull,2.584,pier,.042,.39,.042,0)
   part(hull,2.992,pier,.088,.079,.088,2,0,13)
   if(!fine)continue
   part(hull,.989,pier+2.46,.96,.218,.54,ivory)
   // Stern platform, padded bench, stowed buoy and boarding ladder.
   part(hull,.316,pier-6.18,.88,.066,.31,timber)
   part(hull,.94,pier-5.34,1.101,.156,.317,timber)
   part(hull,1.13,pier-5.34,1.12,.069,.327,ivory)
   part(hull,1.25,pier-5.7,1.133,.201,.065,timber)
   part(hull,.988,pier-5.939,.99,.134,.04,timber)
   for(const dy of [.373,.568,.763])part(hull+.56,dy,pier-6.055,.212,.021,.025,steel)
   for(let j=0;j<12;j++){
     const x=hull-.459,y=1.35,r=.302,a=j*PI/6,b=a+PI/6
     spar(x+r*cos(a),y+r*sin(a),pier-6,x+r*cos(b),y+r*sin(b),pier-6,.073,j%3?100:ivory)
   }
   for(let j=-5;j<=5;j++)part(hull+j*.211,.793,pier-3.558,.007,.002,1.43,0)
   for(const sign of [-1,1]){
     for(let k=-2;k<=2;k++)part(hull+sign*1.13,1.758,pier+k*.5*len,.046,.416,.046,ivory)
     part(hull,1.756,pier+len*sign,.047,.419,.047,ivory)
     part(hull,1.003,pier+sign*len,1.236,.042,.127,timber)
     spar(1.65,.544,pier+sign*7,hull-1.55,.8,pier+sign*3.1,.029,timber)
     part(hull+1.67*sign,.558,pier-3.41,.047,.28,.131,0)
     part(hull+.56+sign*.213,.69,pier-6.055,.024,.392,.025,steel)
     part(hull+sign*.83,1.28,pier-5.86,.028,.038,.207,steel)
     spar(hull+sign*1.05,1.268,pier-5.9,hull+sign*.83,1.27,pier-5.9,.025,steel)
     for(let j=0;j<=3;j++)part(hull+sign*1.242,1.031,pier+(j/3-.5)*2*len,.027,.084,.176,0)
   }
   if(short){
     part(hull,4.76,pier+1.84,.041,3.98,.041,steel)
     part(hull,2.72,pier-.57,.093,.079,2.46,timber)
     for(const v of [-5.78,5.78])spar(hull,8.66,pier+1.84,hull,.829,pier+v,.014,steel)
   }else{
     part(hull,1.796,pier-2.59,.067,.994,.067,timber)
     part(hull,2.46,pier-2.59,.61,.058,.058,brass)
     part(hull,2.865,pier-2.59,.057,.071,.061,1,0,13)
     for(const sign of [-1,1]){
       spar(hull,2.72,pier-2.59,hull+sign*1.42,.79,pier-3.81,.015,steel)
       part(hull+sign*.51,2.536,pier-2.59,.096,.067,.089,ivory)
     }
   }
 }
 return A.length-start
}
