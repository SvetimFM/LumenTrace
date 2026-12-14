// Independent streams for an entire neighbourhood, an individual parcel and
// its roof. Sampling order and a floating origin must never change a lot.
import {rng} from './world.js?v=71b3b94dfedf'
import {inside} from './mapdata.js?v=71b3b94dfedf'
const {sin,cos,min,max,hypot,floor,atan2,abs}=Math
export function lotSeed(world,i,j,channel=0){
 let x=world^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^Math.imul(channel,0xc2b2ae3d)
 x=Math.imul(x^x>>>16,0x7feb352d)
 x=Math.imul(x^x>>>15,0x846ca68b)
 return (x^x>>>16)>>>0
}
// An inlet runs along each fourth block. Only traversable cross streets span
// the water. Bridge segments carry through traffic from shore to shore.
export function estuary(g){
 const {ox,oz,seed}=g,I=Math.round(ox/96),J=Math.round(oz/96)
 const point=(x,z)=>[x-ox,z-oz]
 const rect=(x,z,w,l)=>[...point(x-w,z-l),...point(x+w,z-l),...point(x+w,z+l),...point(x-w,z+l)]
 const canal=i=>(i%4+4)%4===0
 for(let i=I-5;i<=I+5;i++){
   const x=96*i
   if(!canal(i))g.roads.push([10,[...point(x,oz-496),...point(x,oz+496)]])
   else{
     g.water.push(['river',rect(x,oz,32,510)])
     for(const dir of [-1,1])g.roads.push([6,[...point(x+dir*38,oz-496),...point(x+dir*38,oz+496)]])
   }
   for(let j=J-5;j<=J+5;j++){
     const z=j*96
     if(canal(i))g.roads.push([11,[...point(x-36,z),...point(x+36,z)],0,1+lotSeed(seed,i,j,5)%3])
     const from=x+(canal(i)?36:0),to=x+96-(canal(i+1)?36:0)
     g.roads.push([11,[...point(from,z),...point(to,z)]])
     const district=lotSeed(seed,floor(i/2),floor(j/2),1)%5
     const r=rng(lotSeed(seed,i,j,3))
     const mid=(from+to)/2
     if(r()<.11){g.green.push(['park',rect(mid,z+48,(to-from)/2-9,37)]);continue}
     const w=(to-from)/2-9
     for(let q=0;q<2;q++){
       const Z=z+29+38*q,kind=r()<.78?district:floor(r()*5)
       const tone=kind===1?.12+.26*r():.45+.54*r()
       const H=3.78*(4+floor((kind===1?8:kind===2?43:24)*r()**1.35))
       const stack=(base,h,polygon,t=tone)=>g.buildings.push([h,polygon,base,t])
       if(kind===0){ // Off-centre cascading terraces
         for(let n=0;n<3;n++)stack(H*n/3,H*(n+1)/3,rect(mid+n*w*.115,Z,w*(1-.175*n),17-n*2.2))
       }else if(kind===1){ // Articulated masonry with a courtyard
         const a=mid-w,b=mid+w,d=Z-17,e=Z+17
         stack(0,H,[...point(a,d),...point(b,d),...point(b,e),...point(b-9,e),...point(b-9,d+12),...point(a+9,d+12),...point(a+9,e),...point(a,e)])
       }else if(kind===2){ // Clipped corners and a rotated crown
         stack(0,7.56,rect(mid,Z,w,17),.25)
         for(let n=0;n<2;n++){
           const f=1-.22*n,k=n*.24
           const ring=Array.from({length:8},(_,n)=>{
             const a=(n+.5)*Math.PI/4+k
             return point(mid+w*f*cos(a),Z+17*f*sin(a))
           }).flat()
           stack(n?H:7.56,n?H+7.56:H,ring,.81)
         }
       }else if(kind===3){ // Two towers sharing a sky lobby
         const top=max(22.68,H)
         for(const t of [-1,1])stack(0,top+(t+1)*3.78,rect(mid+t*w*.63,Z,w*.37,16))
         stack(top*.59,top*.59+4.1,rect(mid,Z,.31*w,5.3),.91)
       }else{ // Ribbed, telescoping cantilevers
         const m=H>44?4:2
         for(let n=0;n<m;n++)stack(n*H/m,(n+1)*H/m,rect(mid+(n%2-.5)*w*.42,Z,.78*w,17-n*.95),n%2?.92:.42)
       }
     }
   }
 }
}
// Position normal boxes and pitched beams in the tangent frame of a road.
export function bridgeKit(A,box,x,z,l,a,w,kind,distance,limit){
 if(distance>340||l<3||A.length+18>=limit)return
 const s=sin(a),c=cos(a),d=w*.56,near=distance<155
 function piece(u,v,y,W,L,H,theme=91,tilt=0,t=7){
   box(A,x+s*v+c*u,y,z+c*v-s*u,t,W,H,L,a,.27,theme)
   if(tilt){const b=A.at(-1);b[14]=sin(tilt);b[15]=cos(tilt)}
 }
 function beam(u,x1,y1,x2,y2,r){
   piece(u,(x1+x2)/2,(y1+y2)/2,r,hypot(x2-x1,y2-y1)/2+.036,r,90,-atan2(y2-y1,x2-x1))
 }
 for(const j of [-1,1]){
   const side=j*(d-.16)
   piece(side,l/2,.43,.19,l/2,.36)
   piece(side,l/2,1.16,.075,l/2,.066)
   if(near)for(let v=1;v<l&&A.length<limit-120;v+=3)piece(side,v,.86,.052,.052,.31)
 }
 // Do not invent grand arches on tagged real-world bridges.
 if(kind<2||l<22||A.length>limit-140)return
 const n=near?20:10
 for(const j of [-1,1]){
   const u=(d+.12)*j
   if(kind===2){ // Bowstring arch with vertical hangers
     const h=t=>.6+4*t*(1-t)*l*.215
     for(let b=1;b<=n;b++){
       const i=b/n,k=(b-1)/n
       beam(u,k*l,h(k),i*l,h(i),.255)
       if(b<n)piece(u,i*l,h(i)*.5,.059,.052,h(i)*.5)
       if(j>0&&b%4===0&&h(i)>6)piece(0,i*l,h(i),abs(u),.134,.14)
     }
   }else{
     const H=l*.27
     for(let b of [.22,.78]){
       piece(u,b*l,H*.5,.418,.57,H*.5)
       piece(u,b*l,H+.21,.133,.17,.174,0,0,8)
       if(j>0)piece(0,b*l,H*.87,abs(u),.39,.42)
       for(let i=1;i<=n/2;i++){
         const k=i/(n/2)
         beam(u,b*l,H*(.75+.24*k),(b+(i%2?-1:1)*.22*k)*l,.44,.061)
       }
     }
   }
 }
}
// Fit an inset rectangle to the longest edge. Reject even narrow re-entrant
// notches by clipping every polygon edge against the candidate interior.
export function fitted(p,X,Z){
 if(!inside(X,Z,p))return
 let longest=0,a=0
 for(let i=0;i<p.length;i+=2){
   const j=(i+2)%p.length,x=p[j]-p[i],z=p[j+1]-p[i+1],d=x*x+z*z
   if(d>longest){longest=d;a=atan2(-z,x)}
 }
 const c=cos(a),s=sin(a),poly=[]
 let w=0,l=0
 for(let i=0;i<p.length;i+=2){
   const x=p[i]-X,z=p[i+1]-Z,u=x*c-z*s,v=x*s+z*c
   poly.push([u,v]);w=max(w,abs(u));l=max(l,abs(v))
 }
 function fits(){
   for(let i=0;i<poly.length;i++){
     const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length]
     const dx=u-x||1e-10,dy=v-y||1e-10
     const r=(-w-x)/dx,t=(w-x)/dx,m=(-l-y)/dy,n=(l-y)/dy
     if(max(0,min(r,t),min(m,n))<=min(1,max(r,t),max(m,n)))return false
   }
   return true
 }
 for(let i=0;i<10;i++){w*=.84;l*=.84;if(min(w,l)<1.6)return;if(fits())return {w,l,a,c,s}}
}
export function roofKit(A,box,lot,k,region,theme,budget,aerial,ppm){
 const {X,Z,h,p}=lot,r=fitted(p,X,Z)
 if(!r)return
 const {w,l,a,s,c}=r,limit=A.length+budget
 function add(x,z,y,W,L,H,mat=91,type=7){
   if(A.length>=limit)return
   box(A,X+x*c+z*s,h+y+H,Z+z*c-x*s,type,W,H,L,a,k,mat,region)
 }
 const kind=floor(97*k)%5,tall=h>55&&w>5&&l>4
 if(tall&&kind!==1){
   const Y=kind===2?7.56:3.78
   add(-w*.21,0,0,w*.5,l*.62,Y/2,theme,1)
   add(-w*.21,0,Y,w*.53,l*.65,.135)
   if(kind===2){
     add(-w*.31,.1*l,Y+.27,w*.31,.42*l,1.89,theme,1)
     add(-w*.31,.1*l,Y+4.05,w*.32,.43*l,.16)
   }
   if(kind===4||kind===0){
     add(-.21*w,0,Y+.27,.48,.48,1.56)
     add(-.21*w,0,Y+3.39,.092,.092,6.85)
     add(-.21*w,0,Y+17.09,.104,.104,.143,0,8)
   }
 }else{
   add(-w*.42,-l*.24,0,min(2.81,w*.36),min(2.1,l*.46),.81)
   add(-w*.42,-l*.24,1.62,min(2.9,w*.38),min(2.21,l*.49),.092,94)
 }
 if(!aerial&&ppm<10)return
 if(kind===1||kind===3){
   for(let i=-1;i<=1;i++){
     add(.6*w,l*i*.59,.02,.27*w,.234*l,.129)
     add(.6*w,l*i*.59,.278,.256*w,.22*l,.056,92)
   }
 }else{
   add(.68*w,0,0,.22*w,.74*l,.17,93)
   for(let i=-1;i<=1;i++)add(.69*w,l*i*.48,.34,min(1.1,.19*w),min(1.1,l*.196),.41,94)
 }
 if(aerial&&min(w,l)>4){
   for(let d of [-1,1]){
     add(0,d*(l-.12),0,w,.081,.215)
     add(d*(w-.12),0,0,.081,l,.215)
   }
 }
}

// A chain of observation stations on a moon. The horizon and planet live
// in the lighting model, so they also appear in polished surfaces.
export function terminator(g){
 const {seed,ox,oz}=g
 g.hoops=[]
 const rect=(x,z,w,l)=>[x-w,z-l,x+w,z-l,x+w,z+l,x-w,z+l]
 for(let i=Math.round(ox/96)-4;i<=Math.round(ox/96)+4;i++)for(let j=Math.round(oz/96)-4;j<=Math.round(oz/96)+4;j++){
   const r=rng(lotSeed(seed,i,j)),x=i*96-ox,z=j*96-oz
   if(i===0||r()<.32){
     g.hoops.push([x,z+32,13+r()*10])
     for(const k of [-1,1]){
       const p=x+k*(30+r()*8),h=6+r()*25
       g.buildings.push([h,rect(p,z,7,15),0,.91],[h+5,rect(p,z,4,11),h,.75])
     }
   }
   for(let k=0;k<17;k++){
     const X=x+(r()-.5)*96,Z=z+(r()-.5)*96,R=.24+r()**4*6
     if(Math.abs(X+ox)<R+7)continue
     g.trees.push([X,Z,R,r()])
   }
 }
}
export function station(A,box,x,z,r){
 const N=48
 for(let i=0;i<N;i++){
   const t=(i+.5)*Math.PI*2/N,y=cos(t)*r+r*.75,X=x+sin(t)*r
   if(y<-.9)continue
   for(let j=0;j<2;j++){
     box(A,X,y,z,7,j?.49:1.18,j?.19:1.03,Math.PI*r/N+.04,Math.PI*.5,.55,j?90:95)
     A.at(-1)[14]=sin(t);A.at(-1)[15]=cos(t)
   }
   if(i%2===0)box(A,X,y,z-1.23,8,.156,.156,.16,0,.12)
 }
 for(const k of [-1,1]){
   box(A,x+r*k,r*.375,z,7,1.07,r*.375,3,0,.4,91)
   box(A,x+k*4.2,.17,z-32,7,.225,.2,48,0,.3,91)
   for(let n=-4;n<5;n++)box(A,x+k*4.2,.41,z-32+n*10,8,.114,.061,.58,0,.18)
 }
 box(A,x,.013,z-32,7,4.1,.012,48,0,.46,93)
}
