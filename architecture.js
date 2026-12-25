// Independent streams for an entire neighbourhood, an individual parcel and
// its roof. Sampling order and a floating origin must never change a lot.
import {rng} from './world.js?v=e4181a4310c5'
import {inside} from './mapdata.js?v=e4181a4310c5'
const {sin,cos,min,max,hypot,floor,atan2,abs}=Math
export function lotSeed(world,i,j,channel=0){
 // For odd inputs, (-a)^(-b) equals a^b in two's complement. Tag
 // the negative half-plane before avalanching or entire districts repeat
 // across the origin, including any plants and lights sharing the address.
 const south=Math.imul(j>>>31,0x3f8ec311)
 let x=world^south^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^Math.imul(channel,0xc2b2ae3d)
 x=Math.imul(x^x>>>16,0x7feb352d)
 x=Math.imul(x^x>>>15,0x846ca68b)
 return (x^x>>>16)>>>0
}
// The seed of what stands at a place of a walk, whichever map shows it. Cells
// of 5 cm: coordinates have two digits, and none of them lies on a border.
export const placeSeed=(world,{ox=0,oz=0},x,z,channel)=>lotSeed(world,Math.round(20*(x+ox)),Math.round(20*(z+oz)),channel)
// What is worked out once for a map in one world. A map outlives a change of the
// seed, so the seed belongs to what is kept. `kept` only looks.
export function perWorld(make){
 const all=new WeakMap(),kept=(g,world)=>{const own=all.get(g);return own?.world===world?own.value:null}
 return Object.assign((g,world,...rest)=>{
   if(!kept(g,world))all.set(g,{world,value:make(g,world,...rest)})
   return all.get(g).value
 },{kept})
}
// Sample each parcel on the global address grid. District coherence comes
// from a coarser grid; independent setbacks, glazing, color and roof details
// keep adjacent buildings related without duplicating their silhouettes.
function blockPlan(seed,i,j,parcel){
 const family=lotSeed(seed,floor(i/3),floor(j/3),7)
 const id=lotSeed(seed,i,j,37+parcel)
 const useBlock=(id>>>20)%5<3
 const style=useBlock?family%8:id%8
 const shell=rng(lotSeed(id,i,j,11)),material=rng(lotSeed(id,i,j,19))
 return {id,style,shell,material,density:.65+.5*((family>>>16)/65536)}
}
function ellipse(x,z,w,l,n=12,offset=0){
 const p=[]
 for(let i=0;i<n;i++){
   const a=(i+.5)*Math.PI*2/n+offset
   p.push(x+w*cos(a),z+l*sin(a))
 }
 return p
}
function bevel(x,z,w,l,f){
 const d=min(w,l)*f
 return [x-w+d,z-l,x+w-d,z-l,x+w,z-l+d,x+w,z+l-d,x+w-d,z+l,x-w+d,z+l,x-w,z+l-d,x-w,z-l+d]
}
export function quayBlock(g,i,j){
 const {ox,oz,seed}=g,x=64*i+32-ox,z=64*j+32-oz
 const r=rng(lotSeed(seed,i,j,23)),split=r()<.42
 const rect=(x,z,w,l)=>[x-w,z-l,x+w,z-l,x+w,z+l,x-w,z+l]
 if(r()<.083&&i!==0){g.green.push(['wood',rect(x,z,24,24)]);return}
 for(let q=0;q<(split?2:1);q++){
   const {id,style,shell:s,material:m,density}=blockPlan(seed,i,j,q)
   const X=x+(split?(q?12:-12):0),w=split?10.78:23,l=22.7
   const base=3.78*(2+floor(s()*3))
   const floors=4+floor(density*s()**1.43*43),top=base+3.78*floors
   const k=.601+.39*m(),podium=style===3?.15+.2*m():m()<.4?.39+.17*m():k
   const segment=(y,h,p,t=k,roof=false)=>g.buildings.push([h,p,y,t,{id,roof}])
   const depth=16+5*s(),width=w*(.76+.2*s())
   const plan=style===1?ellipse(X,z,w*1.01,l,12):style===4||style===2?bevel(X,z,w,l,.36):rect(X,z,w,l)
   segment(0,base,plan,podium)
   if(style===0||style===3){ // Pyramidal setbacks or a streamlined deco ziggurat
     const tiers=min(style===3?4:3,1+floor(floors/6))
     for(let n=0;n<tiers;n++){
       const y=base+3.78*floor(floors*n/tiers),h=base+3.78*floor(floors*(n+1)/tiers)
       const a=width*(1-.141*n),b=depth*(1-.117*n)
       const p=style===3?bevel(X,z,a,b,.22):rect(X+width*.094*n,z,a,b)
       segment(y,h,p,k,n===tiers-1)
     }
   }else if(style===1){ // Staggered oval drums set on a continuous podium
     const h=base+3.78*floor(.67*floors)
     segment(base,h,ellipse(X,z,width,depth,12))
     segment(h,top,ellipse(X,z,.78*width,.84*depth,12,.24),k,true)
   }else if(style===2){ // Double shear walls and a glazed transfer floor
     const h=base+3.78*floor(.48*floors)
     segment(base,h,bevel(X,z,width,depth,.34))
     segment(h,h+3.78,rect(X,z,width*.73,depth*.72),.41)
     segment(h+3.78,top,bevel(X,z,width*.92,depth,.62),k,true)
   }else if(style===4&&!split){
     const lobby=base+3.78*floor(.64*floors)
     for(const side of [-1,1])segment(base,top+(side===1?7.56:0),
       rect(X+side*width*.63,z,.37*width,depth),side>0?k:.82,true)
     segment(lobby,lobby+3.78,rect(X,z,width*.269,6),.69)
   }else if(style===5){ // Interleaved office and garden terraces
     const nTiers=min(5,Math.ceil(floors/4))
     for(let i=0;i<nTiers;i++){
       const y=base+3.78*floor(floors*i/nTiers),h=base+3.78*floor(floors*(i+1)/nTiers)
       segment(y,h,rect(X,z+(i%2?1:-1)*depth*.19,width,.78*depth),i%2?.79:k,i===nTiers-1)
     }
   }else{
     segment(base,top,style===6?bevel(X,z,width,depth,.55):rect(X,z,width,depth),k,floors<14)
     if(floors>=14)segment(top,top+3.78*(2+floor(s()*3)),rect(X,z,width*.61,depth*.57),.46,true)
   }
 }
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
     if(canal(i))g.roads.push([11,[...point(x-36,z),...point(x+36,z)],0,[5,2,6,4,3,7][lotSeed(seed,i,j,5)%6]])
     const from=x+(canal(i)?36:0),to=x+96-(canal(i+1)?36:0)
     g.roads.push([11,[...point(from,z),...point(to,z)]])
     const r=rng(lotSeed(seed,i,j,3))
     const mid=(from+to)/2
     if(r()<.11){g.green.push(['park',rect(mid,z+48,(to-from)/2-9,37)]);continue}
     const w=(to-from)/2-9
     for(let q=0;q<2;q++){
       const {id,style:kind,material,shell, density}=blockPlan(seed,i,j,q)
       const Z=z+29+38*q
       const tone=kind===1||kind===5?.12+.26*material():.45+.54*material()
       const H=3.78*(4+floor((kind===1?8:kind===2?43:kind===5?5:24)*density*shell()**1.35))
       const stack=(base,h,polygon,t=tone,roof=h>=H)=>g.buildings.push([h,polygon,base,t,{id,roof}])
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
           stack(n?H:7.56,n?H+7.56:H,ring,.81,n===1)
         }
       }else if(kind===3){ // Two towers sharing a sky lobby
         const top=max(22.68,H)
         for(const t of [-1,1])stack(0,top+(t+1)*3.78,rect(mid+t*w*.63,Z,w*.37,16))
         stack(top*.59,top*.59+4.1,rect(mid,Z,.31*w,5.3),.91,false)
       }else if(kind===5){ // Pairs of narrow brick warehouses
         const count=w>27?3:2
         for(let a=0;a<count;a++){
           const center=mid-w+2*w*(a+.5)/count
           stack(0,H+(a%2)*3.78,rect(center,Z,w/count-.94,15.3),tone+.06*a,true)
         }
       }else if(kind===6){
         stack(0,7.56,bevel(mid-ox,Z-oz,w,17,.51),.35,false)
         stack(7.56,H,ellipse(mid-ox,Z-oz,w*.92,16,12),.641+.3*material(),true)
       }else if(kind===7){ // Terraced modern quayside, stepped towards the water
         const dir=canal(i)?1:canal(i+1)?-1:(id%2?1:-1)
         for(let n=0;n<3;n++){
           const y=H*n/3,h=H*(n+1)/3
           stack(y,h,bevel(mid-ox+dir*n*w*.18,Z-oz,w*(1-n*.19),17-n*1.5,.23),tone,n===2)
         }
       }else{ // Ribbed, telescoping cantilevers
         const m=H>44?4:2
         for(let n=0;n<m;n++)stack(n*H/m,(n+1)*H/m,rect(mid+(n%2-.5)*w*.42,Z,.78*w,17-n*.95),n%2?.92:.42)
       }
     }
   }
 }
}
// Every support lives outside the moving lanes. Keep the original road plane
// across the river, including the gap-free bank tie-in used by the route solver.
// up: the heights of both ends, if it leans.
export function bridgeKit(A,box,x,z,l,a,w,kind,distance,limit,key=0,up=null){
 if(distance>340||l<3||A.length+18>=limit)return
 const s=sin(a),c=cos(a),d=w*.56,near=distance<155
 const metal=[90,95,91,90][key%4],r=rng(key)
 const rise=.179+.072*r(),spacing=near?3:6
 const lean=up?Math.atan2(up[1]-up[0],l):0
 function piece(u,v,y,W,L,H,theme=91,tilt=0,t=7){
   if(up){y+=up[0]+(up[1]-up[0])*v/l;if(L>H)tilt-=lean}
   box(A,x+s*v+c*u,y,z+c*v-s*u,t,W,H,L,a,.27,theme)
   if(tilt){const b=A.at(-1);b[14]=sin(tilt);b[15]=cos(tilt)}
 }
 function beam(u,x1,y1,x2,y2,r,m=metal){
   piece(u,(x1+x2)/2,(y1+y2)/2,r,hypot(x2-x1,y2-y1)/2+.028,r,m,-atan2(y2-y1,x2-x1))
 }
 const detailed=kind>=2&&l>=22&&A.length+410<limit
 for(const j of [-1,1]){
   const side=j*(d-.16)
   piece(side,l/2,.34,.18,l/2,.28)
   piece(side,l/2,1.18,.082,l/2,.064,0)
   if(near)for(let v=1;v<l&&A.length<limit-120;v+=spacing)piece(side,v,.89,.054,.054,.31)
   // Real mapped spans receive parapets only. Avoid inferring a bridge family
   // from OSM's bridge flag, which does not encode the superstructure.
   if(!detailed)continue
   piece(j*(d-1.65),l/2,.119,.078,l/2-.14,.063,95)
   piece(j*(d-1.65),l/2,.184,.066,l/2-.14,.009,16,0,16)
   piece(j*(d+.14),l/2,.147,.277,l/2,.186,0)
   piece(side,l/2,.876,.049,l/2,.026,0)
   if(distance<96){
     piece(j*(d+.022),l/2,.416,.029,l/2,.041,metal)
     for(let v=1;v<l;v+=6){
       piece(side,v,.71,.137,.105,.617,0)
       piece(side,v,1.32,.142,.142,.077,2,0,13)
     }
   }
 }
 if(!detailed)return
 const n=near?24:12
 const crown=(v,y,w=.18)=>piece(0,v,y,d+.25,w,.118,metal)
 for(const j of [-1,1]){
   const u=(d+.25)*j
   if(kind===2||kind===7){
     // Parabolic tied arch with straight hangers or crossing network cables.
     const h=t=>.54+4*t*(1-t)*l*rise
     for(let b=1;b<=n;b++){
       const i=b/n,k=(b-1)/n
       beam(u,k*l,h(k),i*l,h(i),.244)
       if(b<n){
         if(kind===2)piece(u,i*l,h(i)*.5,.057,.047,h(i)*.5,91)
         else for(const v of [-1,1])beam(u,i*l,h(i),l*max(.01,min(.99,i+v/10)),.21,.044,91)
       }
       if(j>0&&b%(n/6)===0&&h(i)>6)crown(i*l,h(i))
       if(near&&b%2===0)piece(u,i*l,h(i),.283,.244,.24,0)
     }
   }else if(kind===4){
     // A through truss with portal frames and diagonal top bracing.
     const N=8+2*(key%3),H=l*rise*.47
     for(let i=0;i<N;i++){
       const v=l*i/N,t=l*(i+1)/N
       const Y=i===0?.41:H,F=i===N-1?.41:H
       beam(u,v,Y,t,F,.215)
       if(i>0)piece(u,v,H*.5,.115,.125,H*.5,91)
       if(i>0&&i<N-1)beam(u,v,i%2?.44:H,t,i%2?H:.44,.135)
       if(j>0&&i>0)crown(v,H,.146)
       if(near&&i)piece(u,v,H,.267,.274,.248,0)
     }
   }else if(kind===5){
     // A suspended span: deck loads transfer vertically into the main cables.
     const H=l*(rise+.084)
     const cable=t=>t<.19?.55+(H-.55)*t/.19:t>.81?.55+(H-.55)*(1-t)/.19:
       H*(.32+.68*((t-.5)/.31)**2)
     for(const b of [.19,.81]){
       piece(u,b*l,H*.52,.396,.62,H*.52,metal)
       piece(u,b*l,H*1.04,.253,.311,.132,1,0,13)
       if(j>0)crown(b*l,H*.88,.39)
     }
     for(let i=0;i<n;i++){
       const a=i/n,b=(i+1)/n
       beam(u,a*l,cable(a),b*l,cable(b),.114,91)
       if(i)piece(u,a*l,cable(a)*.5,.046,.051,cable(a)*.5,0)
     }
   }else{
     // Symmetric fan or one off-centre pylon with shorter backstays.
     const H=l*(rise+(kind===6?.124:.047))
     const pylons=kind===6?[key%2?.35:.65]:[.23,.77]
     for(const b of pylons){
       piece(u,b*l,H*.5,.424,.57,H*.5,metal)
       piece(u,b*l,H+.17,.168,.21,.174,1,0,13)
       if(j>0)crown(b*l,H*.87,.39)
       for(const sign of [-1,1]){
         const end=sign>0?(pylons.length>1&&b<.5?.49:.973):(pylons.length>1&&b>.5?.51:.027)
         const count=near?9:5
         for(let i=1;i<=count;i++){
           const k=i/count
           beam(u,b*l,H*(.59+.397*k),(b+(end-b)*k)*l,.37,.052,95)
         }
       }
     }
   }
 }
}
// Fit an inset rectangle to the longest edge. Reject even narrow re-entrant
// notches by clipping every polygon edge against the candidate interior.
export function fitted(p,X,Z,setback=0){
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
 if(setback)l=min(l,setback)
 function fits(){
   for(let i=0;i<poly.length;i++){
     const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length]
     const dx=u-x||1e-10,dy=v-y||1e-10
     const r=(-w-x)/dx,t=(w-x)/dx,m=(-l-y)/dy,n=(l-y)/dy
     if(max(0,min(r,t),min(m,n))<=min(1,max(r,t),max(m,n)))return false
   }
   return true
 }
 for(let i=0;i<=10;i++){
   const factor=i?.84:.978
   w*=factor;l*=factor
   if(min(w,l)<1.6)return
   if(fits())return {w,l,a,c,s}
 }
}
// Project the plan onto its longest edge. The area outside the polygon
// estimates the silhouette error of a one-box substitute, including courtyards.
export function roofPlan(p){
 let longest=0,a=0,area=0
 for(let i=0;i<p.length;i+=2){
   const j=(i+2)%p.length,x=p[j]-p[i],z=p[j+1]-p[i+1],d=x*x+z*z
   if(d>longest){longest=d;a=atan2(-z,x)}
   area+=p[i]*p[j+1]-p[i+1]*p[j]
 }
 const c=cos(a),s=sin(a)
 let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity
 for(let i=0;i<p.length;i+=2){
   const u=p[i]*c-p[i+1]*s,v=p[i]*s+p[i+1]*c
   u0=min(u0,u);u1=max(u1,u);v0=min(v0,v);v1=max(v1,v)
 }
 const u=(u0+u1)/2,v=(v0+v1)/2,w=(u1-u0)/2,l=(v1-v0)/2
 area=abs(area)*.5
 return {x:c*u+s*v,z:c*v-s*u,w,l,a,area,error:max(0,4*w*l-area)}
}
// A courtyard often contains the arithmetic mean of the vertices. A second
// attempt set back from the longest street edge keeps roof equipment out of
// the courtyard. Both candidates undergo the same edge intersection test.
function roofDeck({p,X,Z}){
 const r=fitted(p,X,Z)
 if(r)return {...r,X,Z}
 if(p.length<12)return
 let best=0,edge=0,winding=0
 for(let i=0;i<p.length;i+=2){
   const j=(i+2)%p.length,x=p[j]-p[i],z=p[j+1]-p[i+1],d=x*x+z*z
   if(d>best){edge=i;best=d}
   winding+=p[i]*p[j+1]-p[i+1]*p[j]
 }
 if(best<64)return
 const i=edge,j=(i+2)%p.length,n=(winding>0?1:-1)*min(.22,5/Math.sqrt(best))
 X=.5*(p[i]+p[j])-n*(p[j+1]-p[i+1])
 Z=.5*(p[i+1]+p[j+1])+n*(p[j]-p[i])
 const deck=fitted(p,X,Z,min(5,.22*Math.sqrt(best)))
 if(deck)return {...deck,X,Z}
}
export function roofKit(A,box,lot,k,region,theme,budget,aerial,ppm){
 const {h,city}=lot,r=roofDeck(lot)
 if(!r)return
 const {X,Z,w,l,a,s,c}=r,limit=A.length+budget
 function add(x,z,y,W,L,H,mat=91,type=7){
   if(A.length>=limit)return
   box(A,X+x*c+z*s,h+y+H,Z+z*c-x*s,type,W,H,L,a,k,mat,region)
 }
 // Regional inferred roofs. A pair of solid pitched slabs overlaps under
 // the ridge so light cannot leak through the gable on an oblique ray.
 const pitched=city==='venice'?.93:city==='paris'?.79:city==='london'?.63:city==='tokyo'?.23:city?.09:.42
 // A little mechanical deck on one wing of a courtyard should not get a
 // miniature gable. The slab pair must cover most of the actual roof.
 if(k<pitched&&h<38&&l<14&&w<(city?28:43)&&budget>=2&&
    4*w*l>.65*(lot.plan||roofPlan(lot.p)).area){
   const height=min(3.46,l*(.28+.28*(k*79%1)))
   const slope=atan2(height,l),length=hypot(height,l),thickness=height*cos(slope)+.02
   const material=city==='venice'?(k<.45?93:90):city==='paris'?(k<.17?0:91):k<.21?93:0
   function panel(side,u,v,y,W,L,H,mat){
     const x=X+u*c+side*v*s,z=Z+side*v*c-u*s
     box(A,x,h+y,z,7,W,H,L,a,k,mat,region)
     const f=A.at(-1);f[14]=side*sin(slope);f[15]=cos(slope)
   }
   for(const side of [-1,1])
     panel(side,0,(l-thickness*sin(slope))*.5,(height-thickness*cos(slope))*.5,w,length*.5,thickness*.5,material)
   if(budget>=3)add(-w*.58,.19*l,0,min(.54,w*.15),.34,(height+.61)*.5,city==='venice'?93:91)
   if(budget>=4)add(0,0,height-.056,w,.093,.084,material===90?93:95)
   // Coping and paired chimney pots preserve a readable silhouette on
   // regional roofs without inferring a new floor over a mapped footprint.
   if(A.length+3<=limit&&w>3){
     const span=min(.54,w*.15)
     add(-w*.58,.19*l,height+.61,span+.065,.413,.087,city==='venice'?93:0)
     for(const side of [-1,1])add(-w*.58+side*span*.55,.19*l,height+.784,.106,.106,.177,93)
   }
   if(w>3&&l>2.4&&ppm>2){
     const offset=min(l*.32,1.26)
     for(const side of [-1,1])for(let j=-1;j<=1&&A.length<limit;j++){
       if(side===1&&j===-1)continue
       const v=l*.46,y=height*.54
       panel(side,w*j*.58,v+.06*sin(slope),y+.06*cos(slope),min(w*.14,.65),offset*.48,.066,92)
     }
   }
   return
 }
 const kind=floor(97*k)%6,tall=h>55&&w>5&&l>4
 if(tall&&kind!==1){
   // Service cores sit inside the fitted roof. Setbacks and parapets
   // give the towers distinct silhouettes from a distance.
   const Y=kind===2?7.56:3.78
   add(-w*.21,0,0,w*.5,l*.62,Y/2,theme,1)
   add(-w*.21,0,Y,w*.53,l*.65,.135)
   if(kind===2||kind===5){
     const rise=kind===5?7.56:3.78
     add(-w*.31,.1*l,Y+.27,w*.31,.42*l,rise/2,theme,1)
     add(-w*.31,.1*l,Y+.27+rise,w*.32,.43*l,.16)
     // Blades rise through the parapet along the corners of the core.
     if(A.length+4<=limit)for(const x of [-.615,-.005])for(const z of [-.324,.524])
       add(x*w,z*l,Y+.27,.139,.139,rise*.5+.61,kind===2?95:90)
   }
   if(kind===0){
     add(-.21*w,0,Y+.27,.48,.48,1.56)
     add(-.21*w,0,Y+3.39,.092,.092,6.85)
     add(-.21*w,0,Y+17.09,.104,.104,.143,0,13)
   }
   if(kind===3||kind===4){
     // Louver screen around rooftop plant, or a raised open canopy.
     if(kind===3){
       add(-.21*w,0,Y+.27,.474*w,.589*l,.613,0)
       for(let i=0;i<4;i++)add(-.21*w,0,Y+.27+.34*i,.507*w,.62*l,.092,95)
     }else if(A.length+5<=limit){
       for(const x of [-.681,.261])for(const z of [-.541,.541])
         add(x*w,z*l,Y+.27,.151,.151,1.37,0)
       add(-w*.21,0,Y+3.01,w*.555,l*.68,.225,90)
     }
   }
 }else{
   const W=min(2.81,w*.36),L=min(2.1,l*.46)
   add(-w*.42,-l*.24,0,W,L,.81)
   add(-w*.42,-l*.24,1.62,W+.056,L+.056,.092,94)
   if(kind===4&&w>5&&l>4&&A.length+4<=limit){
     // Twin ventilation stacks, each with a projecting rain cap.
     for(const u of [-.72,-.47]){
       const H=u<-.6?3.32:2.52
       add(u*w,.462*l,0,.34,.42,H/2,93)
       add(u*w,.462*l,H,.434,.529,.077,0)
     }
   }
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
 if(aerial&&min(w,l)>4&&A.length+4<=limit){
   for(let d of [-1,1]){
     add(0,d*(l-.12),0,w,.081,.215)
     add(d*(w-.12),0,0,.081,l,.215)
   }
 }
}

// The longitude index picks an observatory or a working rail. Rock scatter,
// station engineering and the observation deck use independent sequences.
export function terminator(g){
 const {seed,ox,oz}=g
 g.hoops=[];g.installations=[]
 const deck=(x,z,h,w,l,style)=>g.buildings.push([h+3.78,
   [x-w,z-l,x+w,z-l,x+w,z+l,x-w,z+l],h,style])
 for(let i=Math.round(ox/96)-5;i<=Math.round(ox/96)+5;i++)for(let j=Math.round(oz/96)-5;j<=Math.round(oz/96)+5;j++){
   const x=i*96-ox,z=j*96-oz,cell=lotSeed(seed,i,j),r=rng(cell)
   const rail=i%5===0
   if(rail){
     const radius=13+10*r()
     g.hoops.push([x,z+32,radius,cell])
     for(const side of [-1,1]){
       const k=lotSeed(seed,i,j,side===1?31:32),q=rng(k)
       const u=x+side*(32+3*q()),v=z+9+5*q()
       if(q()<.52||side>0){
         const h=3.78*(1+floor(q()*4))
         deck(u,v,h,6.2,7.7,.68+.31*q())
         g.installations.push([u,v,'control',k,h])
       }else g.installations.push([u,v,'antenna',k,10+6*q()])
       g.installations.push([x+side*(24+8*q()),z-23,'array',k+1,3+q()*3])
     }
   }else if(r()<.63){
     const u=x+(r()-.5)*26,v=z+(r()-.5)*32
     const type=lotSeed(seed,floor(i/2),floor(j/2),20)%3
     if(type===0&&r()<.78){
       const h=3.78*(1+floor(r()*3))
       deck(u,v,h,6.2,7.7,.72+.26*r())
       g.installations.push([u,v,'control',cell,h])
     }else if(type===1){
       for(let k=-2;k<=2;k++)g.installations.push([x,z+15*k,'array',cell+k,5])
     }else g.installations.push([u,v,'antenna',cell,14+9*r()])
   }
   const rocks=rng(lotSeed(seed,i,j,88))
   for(let k=0;k<21;k++){
     const X=x+(rocks()-.5)*96,Z=z+(rocks()-.5)*96,R=.17+rocks()**4*4.6
     if(hypot(X,Z)>350||rail&&abs(X-x)<R+8)continue
     g.trees.push([X,Z,R,rocks()])
   }
 }
}
